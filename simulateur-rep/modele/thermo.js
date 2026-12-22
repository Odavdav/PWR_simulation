/* ======== thermo.js ======== */
/* =====================================================================
   thermo.js — LOT 2 : THERMOHYDRAULIQUE (primaire, pressuriseur, GV, secondaire)
   ---------------------------------------------------------------------
   Fiche « Thermohydraulique du circuit primaire » (H12 à H19, éq. (8) à (36)).
   V4 : bilans en enthalpie, modèle ε-NTU, inventaires diphasiques à équilibre.
   Quatre boucles explicites ; domaines des fiches, fonctionnement normal.
   Les fonctions historiques ne sont plus exécutables.
   ===================================================================== */
(function (root) {
'use strict';
const REP = root.REP = root.REP || {};
const E = REP.eau, C = REP.REFERENCE;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const g = 9.81;

/* ------------------------------------------------------------------
   CALIBRAGE : constantes dérivées du régime nominal (script calculs.py)
   ------------------------------------------------------------------ */
function calibrer(palier, cycle) {
  if (+palier !== 1300 || cycle !== 'reference') throw new RangeError('Seul le REP 1300 de référence est couvert.');
  const reference = true;
  const C = REP.REFERENCE;
  const G = {...REP.PALIERS[1300], P_e: C.P_meca0*C.eta_alt, p2_zero:82, C_gv_metal:0, m_asp:25};
  const CY = REP.CYCLES.reference;
  const K = { G, C, reference, palier, cycle: cycle || 'milieu', NB: G.NB };
  // --- (8) débit à partir du bilan d'énergie ---
  const h_e = E.hL(G.T_e), h_s = E.hL(G.T_s);
  K.m_coeur = G.P_th / (h_s - h_e);
  K.m_tot = K.m_coeur / (1 - G.f_by);
  K.m_b = K.m_tot / G.NB;
  K.cp = (h_s - h_e) / (G.T_s - G.T_e);                 // c_p moyen équivalent
  K.Tm0 = (G.T_e + G.T_s) / 2;
  K.rho_e = E.rho(G.T_e); K.rho_s = E.rho(G.T_s); K.rho_m = E.rho(K.Tm0);
  K.T_bc0 = G.T_e + (1 - G.f_by) * (G.T_s - G.T_e);     // branche chaude après mélange du bypass
  K.Tsat1 = E.Tsat(G.p1);
  // --- Géométrie du cœur ---
  K.N_rod = G.N_ass * G.N_cr;
  K.S_ech = Math.PI * G.D_ext * G.H * K.N_rod;
  const A_cell = G.pas ** 2 - Math.PI * G.D_ext ** 2 / 4;
  K.A_pass = G.N_ass * G.pas_ass ** 2 - K.N_rod * Math.PI * G.D_ext ** 2 / 4 - G.N_ass * G.N_tg * Math.PI * G.D_tg ** 2 / 4;
  K.Dh = 4 * A_cell / (Math.PI * G.D_ext);
  K.v_coeur = K.m_coeur / (K.rho_m * K.A_pass);
  K.q_lin = G.f_comb * G.P_th / (K.N_rod * G.H);        // W/m, puissance linéique moyenne
  K.D_int = G.D_ext - 2 * G.e_g;
  K.M_UO2 = K.N_rod * Math.PI * G.D_p ** 2 / 4 * G.H * G.rho_UO2;
  K.M_Zr = K.N_rod * Math.PI / 4 * (G.D_ext ** 2 - K.D_int ** 2) * G.H * G.rho_Zr;
  K.V_coeur = K.A_pass * G.H;
  // --- (21) Dittus-Boelter ---
  K.Re = K.rho_m * K.v_coeur * K.Dh / G.mu;
  K.Nu = 0.023 * K.Re ** 0.8 * G.Pr ** 0.4;
  K.h_conv = K.Nu * G.k_eau / K.Dh;
  // --- (20) à (24) profil radial du crayon moyen à 100 % ---
  K.dT = profilRadial(K, K.q_lin, 1);
  K.Tc0 = K.Tm0 + K.dT.film + K.dT.gaine + K.dT.jeu + K.dT.pastille / 2;      // T moyenne combustible
  K.R_th = (K.Tc0 - K.Tm0) / (G.f_comb * G.P_th);                             // (27)
  K.part_conv = K.dT.film / (K.Tc0 - K.Tm0);
  K.C_comb = K.M_UO2 * G.cp_UO2 + K.M_Zr * G.cp_Zr;                           // (25)
  K.tau_comb = K.R_th * K.C_comb;
  // --- Pompe (14) à (17), pertes de charge (13) ---
  K.Q_b = K.m_b / K.rho_e;
  K.omega0 = G.N_rpm * 2 * Math.PI / 60;
  K.P_arbre = K.rho_e * g * G.H_pompe * K.Q_b / G.eta_p;
  if(reference) G.P_pompe = K.P_arbre;
  K.C0 = K.P_arbre / K.omega0;
  K.tau_p = G.J_pompe * K.omega0 / K.C0;                                      // (17)
  K.dP_boucle = K.rho_e * g * G.H_pompe;
  K.Rm = K.dP_boucle / K.m_b ** 2;                                            // Pa/(kg/s)², par boucle
  // --- Volumes et capacités thermiques des nœuds ---
  const sec = D => Math.PI * D * D / 4;
  K.V_bc = sec(G.tuy.bc[0]) * G.tuy.bc[1];
  K.V_bu = sec(G.tuy.bu[0]) * G.tuy.bu[1] + G.V_volute;
  K.V_bf = sec(G.tuy.bf[0]) * G.tuy.bf[1];
  K.V_tub = G.N_tub * sec(G.D_tub - 2 * G.e_tub) * G.A_gv / (G.N_tub * Math.PI * G.D_tub);
  K.V_gv = K.V_tub + 2 * G.V_boite_eau;
  K.V_prim = K.V_coeur + G.V_plenum_sup + G.V_descente + G.NB * (K.V_bc + K.V_gv + K.V_bu + K.V_bf);
  K.Cn = {            // J/K
    coeur: K.V_coeur * K.rho_m * K.cp, ps: G.V_plenum_sup * K.rho_s * K.cp, desc: G.V_descente * K.rho_e * K.cp,
    bc: K.V_bc * K.rho_s * K.cp, gv: K.V_gv * K.rho_m * K.cp, bu: K.V_bu * K.rho_e * K.cp, bf: K.V_bf * K.rho_e * K.cp,
  };
  K.V_haut = G.V_plenum_sup + G.NB * (K.V_bc + 0.5 * K.V_gv);     // volume situé au-dessus du cœur
  // --- Générateur de vapeur (29) ---
  K.Q_gv0 = (G.P_th + G.NB * G.P_pompe) / G.NB;
  K.Tsat2 = E.Tsat(G.p2);
  K.T_gv0 = G.T_e - G.P_pompe / (K.m_b * K.cp);                   // sortie GV (avant la pompe)
  K.UA = K.Q_gv0 / ((K.T_bc0 + K.T_gv0) / 2 - K.Tsat2);
  K.m_vap0 = K.Q_gv0 / (E.hg(G.p2) - G.h_ae);                     // kg/s par GV
  K.W_vap = G.NB * K.m_vap0;                                      // débit vapeur total nominal
  K.k_turb = K.W_vap / G.p2;
  // --- Pressuriseur ---
  K.A_pzr = sec(G.D_pzr);
  K.Tmoy0 = (K.T_bc0 + G.T_e) / 2;                                // T moyenne des boucles à 100 %
  // --- Neutronique : référence critique à 100 % ---
  K.ref = {
    Tc0: K.Tc0, Tm0: K.Tm0, bore0: CY.bore0, alpha_M: CY.alpha_M,
    beta_i: C.beta_i.map(b => b * CY.f_beta),
  };
  K.ref.beta = K.ref.beta_i.reduce((a, b) => a + b, 0);
  if(reference) {
    K.T_bc0=E.TL((1-G.f_by)*h_s+G.f_by*h_e);
    K.T_gv0=E.TL(h_e-G.P_pompe/K.m_b);
    K.Tmoy0=K.Tm0;
    K.Mnodes={};
    const vols={coeur:K.V_coeur,ps:G.V_plenum_sup,desc:G.V_descente,bc:K.V_bc,gv:K.V_gv,bu:K.V_bu,bf:K.V_bf};
    const temps={coeur:K.Tm0,ps:K.T_bc0,desc:G.T_e,bc:K.T_bc0,gv:(K.T_bc0+K.T_gv0)/2,bu:G.T_e,bf:G.T_e};
    for(const k in vols) K.Mnodes[k]=vols[k]*E.rho(temps[k]);
    K.Cn.coeur=82e6;
    K.Rp=0.25*K.Rm;
    K.dPnc0=g*G.dZ_nc*(E.rho(G.T_e)-E.rho(K.T_bc0));
    // Calage du débit exact au nominal, incluant la contribution de flottabilité.
    K.Rtot=(K.rho_e*g*G.H_pompe*C.H0_sur_H+K.dPnc0)/(K.m_b*K.m_b);
    const cpbar=(E.hL(K.T_bc0)-E.hL(K.T_gv0))/(K.T_bc0-K.T_gv0);
    K.UA=-K.m_b*cpbar*Math.log1p(-K.Q_gv0/(K.m_b*cpbar*(K.T_bc0-K.Tsat2)));
    K.V_eau0=C.V_eau0;
  }
  return K;
}

/* (20) à (24) : écarts de température dans un crayon de puissance linéique q (W/m), débit relatif wr */
function profilRadial(K, q, wr) {
  const G = K.G, h = K.h_conv * Math.max(wr, 0.02) ** 0.8;
  return {
    film: q / (Math.PI * G.D_ext * h),                                  // (20)
    gaine: q * Math.log(G.D_ext / K.D_int) / (2 * Math.PI * G.k_Zr),    // (22)
    jeu: q / (Math.PI * G.D_p * G.h_gap),                               // (23)
    pastille: q / (4 * Math.PI * G.k_UO2),                              // (24)
  };
}

/* Niveau programmé du pressuriseur en fonction de la température moyenne */
function niveauProgramme(K, Tmoy) {
  const G = K.G, x = clamp((Tmoy - G.T_e) / (K.Tmoy0 - G.T_e), 0, 1);
  return G.niv_pzr_0 + (G.niv_pzr_100 - G.niv_pzr_0) * x;
}
/* Température moyenne de référence en fonction de la charge turbine (0..1) */
function TmoyReference(K, charge) {
  return 297+13.6*clamp(charge,0,1);
}

/* Masse d'eau liquide contenue dans les boucles et la cuve si elles sont pleines */
function masseBoucles(s, K) {
  const G = K.G;
  let M = K.V_coeur * E.rho((s.Tdesc + s.Ts) / 2) + G.V_plenum_sup * E.rho(s.Tps) + G.V_descente * E.rho(s.Tdesc);
  for (const b of s.bcl) M += K.V_bc * E.rho(b.Tbc) + K.V_gv * E.rho((b.Tbc + b.Tgv) / 2) + K.V_bu * E.rho(b.Tbu) + K.V_bf * E.rho(b.Tbf);
  return M;
}

/* ------------------------------------------------------------------
   HYDRAULIQUE : pompes (16)(17), débit (15), circulation naturelle (18)(19)
   ------------------------------------------------------------------ */
function crayon(s, K) {
  const o = s.out, G = K.G;
  const qf = Math.max(0, o.Qfc / (G.f_comb * G.P_th));        // flux thermique relatif
  const wrc = o.mc / K.m_coeur;
  const moy = profilRadial(K, K.q_lin * qf, wrc), chaud = profilRadial(K, K.q_lin * qf * G.F_Q, wrc);
  const Tsat = E.Tsat(s.P);
  const Teau_chaud = Math.min(Tsat, o.Tm + 0.73 * (s.Ts - o.Tm));     // eau au niveau du point chaud (≈ T_s − 5 °C)
  // Profil pédagogique uniquement : aucune qualification de crise d’ébullition.
  const Tg_chaud = Teau_chaud + chaud.film;
  o.profil = {
    eau: o.Tm, gaine_ext: o.Tm + moy.film, gaine_int: o.Tm + moy.film + moy.gaine,
    surf: o.Tm + moy.film + moy.gaine + moy.jeu, centre: o.Tm + moy.film + moy.gaine + moy.jeu + moy.pastille,
  };
  // crayon chaud : même forme de profil, mise à l'échelle avec l'écart réel combustible-eau (inertie comprise)
  const d = K.dT, rc = (d.film + d.gaine + d.jeu + d.pastille) / (d.film + d.gaine + d.jeu + d.pastille / 2);
  o.Tcentre = Teau_chaud + (s.Tc - o.Tm) * G.F_Q * rc;
  o.Tgaine = Tg_chaud;
}

/* ------------------------------------------------------------------
   PRESSURISEUR : modèle 2 (32) à (34), équilibre liquide-vapeur
   États : s.Mpz (kg), s.Upz (J, énergie interne), s.dPne (bar, écart transitoire du modèle 1 (31))
   ------------------------------------------------------------------ */
function etatPzr(M, U, V, P0) {
  // cherche P tel que M·u(P, v) = U, avec v = V/M et u = h − P·v (méthode de la sécante)
  const v = V / M;
  const f = P => {
    const vf = E.vf(P), vg = E.vg(P), hf = E.hf(P), hg = E.hg(P);
    const xt = (v - vf) / (vg - vf);
    return hf + xt * (hg - hf) - P * 1e5 * v - U / M;
  };
  // encadrement autour de la pression précédente, puis fausse position / dichotomie (toujours convergent)
  let a = clamp(P0 - 6, 1, 219), b = clamp(P0 + 6, 1, 219), fa = f(a), fb = f(b);
  if (fa > 0 || fb < 0) { a = 1; b = 219; fa = f(a); fb = f(b); }
  if (fa >= 0) b = a; else if (fb <= 0) a = b;
  else for (let k = 0; k < 40 && b - a > 1e-4; k++) {
    let c = k % 2 ? (a + b) / 2 : a - fa * (b - a) / (fb - fa);
    const fc = f(c);
    if (fc > 0) { b = c; fb = fc; } else { a = c; fa = fc; }
  }
  b = (a + b) / 2;
  const vf = E.vf(b), vg = E.vg(b);
  const xt = (v - vf) / (vg - vf);
  return { P: b, x: xt, Vliq: clamp((1 - xt) * M * vf, 0, V) };
}
function initPzr(s, K, P, niveau) {
  const V = K.G.V_pzr, Vl = V * niveau / 100;
  const Ml = Vl / E.vf(P), Mv = (V - Vl) / E.vg(P);
  s.Mpz = Ml + Mv;
  s.Upz = Ml * E.hf(P) + Mv * E.hg(P) - P * 1e5 * V;
  s.P = P; s.dPne = 0; s.Vliq = Vl; s.defE = 0; s.Vvide = 0;
}

// Bilans d'inventaire et d'énergie interne à volume fixe, sans terme polytropique ajouté.
// La différence de masse liquide des nœuds représente l'expansion (30),
// via rho(T) tabulée plutôt que sa dérivée. Domaine : primaire plein, pressuriseur diphasique.
function pasPressuriseur(s,u,dt,K,x) {
  const G=K.G,C=K.C,o=s.out,V=G.V_pzr;
  const hl=E.hf(s.P),hchaud=E.hL(s.bcl[0].Tbc),hfroid=E.hL(s.bcl[0].Tbf);
  let Qch=u.pzrAuto?clamp(C.gain_chauf*(u.Pconsigne-s.P),0,G.Q_chauf):(u.chauf?G.Q_chauf:0);
  let masp=u.pzrAuto?clamp(C.gain_asp*(s.P-u.Pconsigne-C.seuil_asp),0,G.m_asp):clamp(u.asp,0,1)*G.m_asp;
  if(!s.elec&&!s.diesel)Qch=0;
  // Aspersion interne au primaire : le bilan global ne doit pas compter deux fois sa masse.
  s.Mprim+=dt*x.m_rcv;
  const Mnew=s.Mprim-masseBoucles(s,K);
  const dmExp=Mnew-s.Mpz-dt*masp;
  const Unew=s.Upz+dmExp*(dmExp>=0?hchaud:hl)+dt*(masp*hfroid+Qch);
  if(Mnew>0){
    const r=etatPzr(Mnew,Unew,V,s.P);
    if(r.x>=0&&r.x<=1){s.Mpz=Mnew;s.Upz=Unew;s.P=r.P;s.Vliq=r.Vliq;}
    else s.horsDomaine='Pressuriseur hors équilibre diphasique';
  } else s.horsDomaine='Inventaire du pressuriseur hors domaine';
  s.dPne=0;s.Vvide=0;
  Object.assign(o,{decouvert:0,nivCuve:100,nivPzr:100*s.Vliq/V,Qch,masp,msoup:0,Tsat1:E.Tsat(s.P),marge:E.Tsat(s.P)-s.Ts,ebullition:false});
  if(o.marge<=0) s.horsDomaine='Limite monophasique H10 dépassée';
}

// Référence des fiches : bilans en enthalpie et modèle ε-NTU, domaine monophasique.
function pasPrimaire(s,u,q,dt,K,x) {
  const G=K.G,C=K.C,o=s.out;
  // Extension à quatre boucles : hypothèse de branches indépendantes.
  let mtot=0;
  for(let i=0;i<K.NB;i++) {
    const b=s.bcl[i], marche=u.pompes[i]&&s.elec&&!b.pompeHS;
    b.w=marche ? Math.min(1,b.w+dt*(1-b.w*b.w)/K.tau_p) : b.w/(1+dt*b.w/K.tau_p);
    const dp=g*G.dZ_nc*(E.rho(b.Tbf)-E.rho(b.Tbc));
    b.m=Math.sqrt(Math.max(0,K.rho_e*g*G.H_pompe*C.H0_sur_H*b.w*b.w+dp)/K.Rtot);
    mtot+=b.m;
  }
  const mc=mtot*(1-G.f_by), wr=mc/K.m_coeur, P=q*G.P_th;
  const Tm=s.Tm, Te=s.Tdesc, Ts=2*Tm-Te;
  const R=K.R_th*(1-K.part_conv+K.part_conv*Math.max(wr,0.02)**(-0.8));
  const a=dt/(K.C_comb*R);
  const Tc=(s.Tc+dt*G.f_comb*P/K.C_comb+a*Tm)/(1+a), Qfc=(Tc-Tm)/R;
  const h=E.hL, cp=E.cp;
  const dT=(node,T,heat)=>dt*heat/(K.Mnodes[node]*Math.max(3000,cp(T)));
  const Tm1=Tm+dt*(Qfc+(1-G.f_comb)*P-mc*(h(Ts)-h(Te)))/K.Cn.coeur;
  const Tps=s.Tps;
  const Tps1=Tps+dT('ps',Tps,mtot*((1-G.f_by)*h(Ts)+G.f_by*h(Te)-h(Tps)));
  let retour=0;
  for(const b of s.bcl) {
    const {Tbc,Tgv,Tbu,Tbf,m}=b;
    const cpbar=Math.abs(Tbc-Tgv)>1e-5?(h(Tbc)-h(Tgv))/(Tbc-Tgv):cp(Tbc);
    const UA=K.UA/(0.16*Math.max(m/K.m_b,1e-8)**(-0.8)+0.84);
    const Cdot=m*Math.max(3000,cpbar);
    const Q=Cdot>0?Cdot*(Tbc-b.Tsec)*(-Math.expm1(-UA/Cdot)):0;
    b.Qgv=Q;
    b.Tbc=Tbc+dT('bc',Tbc,m*(h(Tps)-h(Tbc)));
    b.Tgv=Tgv+dT('gv',Tgv,m*(h(Tbc)-h(Tgv))-Q);
    b.Tbu=Tbu+dT('bu',Tbu,m*(h(Tgv)-h(Tbu))+G.P_pompe*b.w**3);
    b.Tbf=Tbf+dT('bf',Tbf,m*(h(Tbu)-h(Tbf)));
    retour+=m*(h(Tbf)-h(Te));
  }
  s.Tdesc=Te+dT('desc',Te,retour); s.Tm=Tm1; s.Ts=2*Tm1-s.Tdesc; s.Tc=Tc; s.Tps=Tps1;
  Object.assign(o,{mtot,mc,wr:mtot/K.m_tot,Tm:Tm1,Qfc,P});
}
// GV : M et U (énergie interne) sont intégrés ; inversion saturation analogue à (42)-(43).
// Cette formulation concerne le domaine diphasique en équilibre de H16.
function pasSecondaire(s,u,dt,K) {
  const G=K.G,C=K.C,o=s.out;
  const ouverts=s.bcl.filter((b,i)=>u.viv[i]);
  const n=ouverts.length, Ph=n?ouverts.reduce((v,b)=>v+b.Ps,0)/n:1;
  const T='couplee';
  s.charge=clamp(u.turb,0,1);
  s.tv=clamp(s.tv+dt*clamp((s.charge-s.Pe/G.P_e)/C.T_y,-C.turb_vitesse,C.turb_vitesse),0,1.08);
  const W_turb=n?s.tv*K.k_turb*Ph:0;
  // GCT et autres auxiliaires : commandes existantes conservées, non qualifiées.
  const gct=s.condenseur&&n?clamp((s.Tm-TmoyReference(K,s.charge)-1.5)/5,0,1):0;
  s.gct=gct;
  const W_gct=gct*0.60*K.k_turb*Ph;
  const phi=W_turb/K.W_vap;
  const Taeeq=Math.max(20,E.Tsat(29.3*Math.max(phi,0.001))-E.Tsat(29.3)+229.5);
  s.Tae+=(Taeeq-s.Tae)*(-Math.expm1(-dt/C.tau_ae));
  // Calage au nominal de la table interpolée.
  const hae=E.hAE(s.Tae);
  let W_ae_tot=0,W_atm=0,W_asg_tot=0;
  for(let i=0;i<K.NB;i++) {
    const b=s.bcl[i], Ps=b.Ps;
    b.vivOuv=u.viv[i];
    const N=b.Veau/K.V_eau0, niv=50*N;
    const W_col=b.vivOuv?(W_turb+W_gct)/Math.max(n,1):0;
    // Décharges non calculées : toute sortie du domaine arrête la simulation.
    const W_a=0,W_s=0,W_br=0;
    const W_out=W_col+W_a+W_s+W_br;
    let cmd=0;
    if(s.are&&u.alim[i]) {
      if(u.aeAuto) {
        b.IN=clamp(b.IN+dt*C.K_N/C.T_I*(1-N),-K.m_vap0,K.m_vap0);
        cmd=clamp(W_out+C.K_N*(1-N)+b.IN,0,C.ae_max*K.m_vap0);
      } else cmd=clamp(u.ae,0,C.ae_max)*K.m_vap0;
    }
    b.Wae=cmd;
    const W_asg=0, W_f=0;
    const Mnew=b.Msec+dt*(cmd-W_out);
    const Unew=b.Usec+dt*(b.Qgv+cmd*hae-W_out*E.hg(Ps));
    if(Mnew>0) {
      const r=etatPzr(Mnew,Unew,C.V_sec,Ps);
      b.Msec=Mnew;b.Usec=Unew;b.Ps=r.P;b.Tsec=E.Tsat(r.P);b.Veau=r.Vliq;
      b.Ms=b.Veau/E.vf(r.P);b.niv=50*b.Veau/K.V_eau0;
      b.horsDomaine=!(r.x>=0&&r.x<=1);
    } else b.horsDomaine=true;
    if(b.horsDomaine) s.horsDomaine='GV hors domaine diphasique H16';
    b.Wvap=W_out;b.Wcol=W_col;b.Watm=0;b.asg=false;b.soupGV=false;
    W_ae_tot+=b.Wae;
  }
  const PT=Math.max(0,C.P_meca0*(1.029*phi-0.029));
  s.PHP=C.F_HP*PT;s.PBP+=((1-C.F_HP)*PT-s.PBP)*(-Math.expm1(-dt/3));
  s.Pmeca=s.PHP+s.PBP;
  s.Pe=C.eta_alt*s.Pmeca;
  s.Pnet=Math.max(0,s.Pe-C.P_aux);
  s.energie+=s.Pe*dt/3.6e9;
  Object.assign(o,{Ph,nViv:n,W_turb,W_gct,W_atm,W_ae:W_ae_tot,W_asg:W_asg_tot,Qcond:Math.max(0,s.bcl.reduce((v,b)=>v+b.Qgv,0)-s.Pe),Tae:s.Tae,PeNet:s.Pnet});
}

REP.thermo = { calibrer, profilRadial, niveauProgramme, TmoyReference, masseBoucles, pasPrimaire, crayon, initPzr, etatPzr, pasPressuriseur, pasSecondaire };
})(typeof window !== 'undefined' ? window : globalThis);
