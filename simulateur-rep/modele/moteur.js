/* ======== moteur.js ======== */
/* =====================================================================
   moteur.js — ASSEMBLAGE DES MODÈLES ET BOUCLE DE CALCUL
   ---------------------------------------------------------------------
   API utilisée par l'interface (aucun code d'affichage ici) :
     const sim = REP.creer({ palier: 900, cycle: 'milieu', etat: 'nominal' })
     sim.s  : état de la centrale        sim.u : commandes de l'opérateur
     sim.K  : constantes calibrées       sim.avancer(duree) : fait avancer la simulation
     sim.action('aar' | 'rearmerAAR' | 'lancerTurbine' | 'coupler' | ...)
     sim.incident('rtgv' | ...)
   Ordre de calcul à chaque pas (fiche thermo 2.6) :
     1 neutronique → 2 hydraulique → 3 combustible → 4 eau → 5 pressuriseur → 6 contre-réactions
   ===================================================================== */
(function (root) {
'use strict';
const REP = root.REP = root.REP || {};
const E = REP.eau, C = REP.COMMUN, N = REP.neutronique, TH = REP.thermo, SU = REP.surete;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

function etatDeBase(K, puissance) {
  const G = K.G, C = K.C || REP.COMMUN, p = puissance;
  const s = {
    t: 0, prerol: true,
    // neutronique
    n: Math.max(p, 1e-9), Cn: N.precurseursEquilibre(Math.max(p, 1e-9), C, K.ref), res: C.res_a.map(a => a * p), qRes: 0,
    xe: N.xenonEquilibre(p, C), iode: p, xR: C.xR0, xS: 0, bore: K.ref.bore0, rhoExt: 0, sur: 0,
    // primaire
    Tc: G.T_e + (K.Tc0 - G.T_e) * p, Ts: G.T_e + (G.T_s - G.T_e) * p, Tps: G.T_e + (K.T_bc0 - G.T_e) * p, Tdesc: G.T_e, Tm: G.T_e + (K.Tm0 - G.T_e) * p,
    bcl: [], crise: false, Vvide: 0, pzrVide: false,
    // secondaire
    tv: p, charge: p, gct: 0, Nturb: p > 0.02 ? 1500 : 0, turbine: p > 0.02 ? 'couplee' : 'arret', declTurb: false, Pe: G.P_e * p, energie: 0, rejets: 0,
    // disponibilités
    reseau: true, elec: true, diesel: true, condenseur: true, are: true, asgDispo: true, signalASG: false,
    // sûreté
    aar: false, aarCause: '', IS: false, isBloquee: false, isolVap: false, soupape: false, soupapeBloquee: false,
    gainesRompues: false, fusion: false, incidents: [], gvAccident: -1,
    events: [], out: { decouvert: 0, nivCuve: 100, wr: 1, REC: C.REC_nom, Tmoy: 0, nivPzr: 0, rho: {} },
  };
  const Ps = G.p2_zero + (G.p2 - G.p2_zero) * p;
  for (let i = 0; i < K.NB; i++) s.bcl.push({
    Tbc: s.Tps, Tgv: G.T_e, Tbu: G.T_e, Tbf: G.T_e, w: 1, m: K.m_b, Qgv: K.Q_gv0 * p, pompeHS: false,
    Tsec: E.Tsat(Ps), Ps, Ms: G.M_gv, Wae: K.m_vap0 * p, Wvap: K.m_vap0 * p, Wcol: 0, Watm: 0, niv: 50, asg: false, gcta: 0,
    vivOuv: true, rtgv: 0, fuite: 0, brecheVap: 0, Mfuite: 0, act: 1,
  });
  {
    s.source=0; s.Tae=229.5; s.PHP=C.F_HP*C.P_meca0*p; s.PBP=(1-C.F_HP)*C.P_meca0*p; s.Pmeca=s.PHP+s.PBP; s.Pnet=Math.max(0,s.Pe-C.P_aux);
    for(const b of s.bcl) {
      b.Tgv=p===1?K.T_gv0:G.T_e; b.Veau=C.V_eau0; b.IN=0;
      b.Ms=b.Veau/E.vf(b.Ps);
      const Mv=(C.V_sec-b.Veau)/E.vg(b.Ps);
      b.Msec=b.Ms+Mv; b.Usec=b.Ms*E.hf(b.Ps)+Mv*E.hg(b.Ps)-b.Ps*1e5*C.V_sec;
    }
  }
  const nivPzr = TH.niveauProgramme(K,s.Tm);
  TH.initPzr(s, K, G.p1, nivPzr);
  s.Mprim = TH.masseBoucles(s, K) + s.Mpz;
  return s;
}

function commandesDefaut(s, K) {
  return {
    R: Math.round(C.pas_max * (1 - s.xR)), autoR: false, S: s.xS < 0.5, bore: s.bore,
    pompes: s.bcl.map(() => true), pzrAuto: true, Pconsigne: K.G.p1, chauf: false, asp: 0, soupapeOuv: false, soupapeIsol: false,
    turb: s.tv, aeAuto: true, ae: 1, asg: 'auto', gctConsigne: K.G.p2_zero,
    viv: s.bcl.map(() => true), alim: s.bcl.map(() => true), inhibe: false,
  };
}

/* ------------------------------------------------------------------ PAS DE CALCUL ------------------------------------------------------------------ */
function pas(s, u, dt, K) {
  if (s.horsDomaine) return;
  const o = s.out, C = K.C;
  // Domaine normal : aucun calcul d'accident, ni basculement de modèle.
  if(s.aar || s.IS || s.soupape || s.declTurb || u.soupapeOuv || !u.S || u.inhibe || u.autoR || !s.elec || !s.are || !s.condenseur || s.turbine!=='couplee' || u.pompes.some(x=>!x) || u.viv.some(x=>!x) || u.alim.some(x=>!x) || s.bcl.some(b=>b.pompeHS)) {
    SU.arreterDomaine(s,'Commande hors du domaine de fonctionnement normal des fiches'); return;
  }
  // Fenêtre conservatrice de manipulation, non assimilable à des limites d'exploitation réelles.
  const entre=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
  if(!entre(u.R,110,115)||!entre(u.bore,990,1010)||!entre(u.turb,.9,1)||!entre(u.Pconsigne,153,157)||!entre(u.asp,0,1)){
    SU.arreterDomaine(s,'La commande dépasse la fenêtre pédagogique autour du nominal');return;
  }
  s.t += dt;
  o.Tref=TH.TmoyReference(K,s.charge);
  s.xR=1-clamp(u.R,0,C.pas_max)/C.pas_max;
  s.xS=0;

  // --- 1. neutronique : (35) puis (1) à (7) ---
  s.source = 0; // source nulle en fonctionnement normal (H4)
  const rho = N.reactivite(s, C, K.ref);
  const sur = N.pasCinetique(s, rho.total, dt, C, K.ref);
  s.sur += (sur - s.sur) * Math.min(1, dt / 2);
  const q = N.pasPuissance(s, dt, C);                         // (36)
  if (!s.prerol) N.pasXenon(s, dt, C);

  // --- automatismes de sûreté, fuites, appoints ---
  o.Tmoy = s.Tm;
  const x = SU.pasSurete(s, u, dt, K);

  // --- 2 à 4. hydraulique, combustible, eau ---
  TH.pasPrimaire(s, u, q, dt, K, x);
  // --- 5. pressuriseur ---
  TH.pasPressuriseur(s, u, dt, K, x);
  TH.crayon(s, K);
  // --- secondaire ---
  TH.pasSecondaire(s, u, dt, K);
  if(!s.prerol && !s.horsDomaine) {
    // Les protections de la fiche sont des limites du domaine pédagogique ici ;
    // la simulation s'arrête plutôt que d'extrapoler une réponse accidentelle.
    if(s.aar || s.IS || s.soupape || s.declTurb || s.bcl.some(b=>!b.vivOuv||b.pompeHS) || !s.elec || !s.are || u.pompes.some(x=>!x) || u.alim.some(x=>!x) || s.P<C.aar_P_bas || s.P>C.aar_P_haut || o.wr<C.aar_debit || s.n>C.aar_flux || s.bcl.some(b=>b.Veau/K.V_eau0<0.6)) {
      SU.arreterDomaine(s,'Sortie du domaine de fonctionnement normal (fiches V3)');
    }

  }

  if(![s.n,q,s.Tc,s.Tm,s.P,s.Pe,s.Pnet,...s.bcl.flatMap(b=>[b.Ps,b.Veau,b.Qgv,b.Msec,b.Usec])].every(Number.isFinite)) SU.arreterDomaine(s,'État numérique non fini : calcul interrompu.');
  o.Tmoy=s.Tm; o.Tref=TH.TmoyReference(K,s.charge);
  o.rho = rho; o.q = q;
  o.Tbc = Math.max(...s.bcl.map(b => b.Tbc));
  o.Tbf = s.Tdesc;
  o.periode = Math.abs(s.sur) > 0.01 ? 26.06 / s.sur : Infinity;       // période (s) = 60/(ln10·TD)
  o.doublement = s.sur > 0.01 ? 18.06 / s.sur : Infinity;              // temps de doublement (s)
}

/* ------------------------------------------------------------------ CRÉATION ------------------------------------------------------------------ */
const ETATS = { nominal: {nom:'Pleine puissance (100 %)'} };
function creer(opt={}) {
  opt=Object.assign({palier:1300,cycle:'reference',etat:'nominal'},opt);
  if (+opt.palier!==1300 || opt.cycle!=='reference' || opt.etat!=='nominal') throw new RangeError('Seul le fonctionnement normal du REP 1300 de référence est couvert par ce simulateur.');
  const K=TH.calibrer(1300,'reference'), C=K.C;
  const s=etatDeBase(K,1), u=commandesDefaut(s,K);
  u.R=C.pas_max*(1-s.xR);u.gctConsigne=K.G.p2_zero;
  pas(s,u,0.1,K);
  s.t=0;s.prerol=false;s.events=[];s.energie=0;s.rejets=0;s.sur=0;
  return {s,u,K,opt,
    avancer(duree,dtMax=0.1){
      if(!Number.isFinite(duree)||duree<0||!Number.isFinite(dtMax)||dtMax<=0) throw new RangeError('Durée ou pas invalide.');
      if(!duree||s.horsDomaine)return;
      const n=Math.max(1,Math.ceil(duree/Math.min(dtMax,0.1))),dt=duree/n;
      for(let i=0;i<n&&!s.horsDomaine;i++)pas(s,u,dt,K);
    },
    action(){return 'Cette action hors fonctionnement normal n’est pas simulée.';},
    incident(){return false;}
  };
}
REP.creer = creer; REP.pas = pas; REP.ETATS = ETATS;
})(typeof window !== 'undefined' ? window : globalThis);
