/* surete.js — limite du domaine pédagogique et bilan de bore (4.18). */
(function(root){
'use strict';
const REP=root.REP;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
REP.evt = function (s, msg, niveau) {
  if (s.prerol) return;
  s.events.push({ t: s.t, msg, niveau: niveau || 'info' });
  if (s.events.length > 300) s.events.shift();
};

function pasSurete(s,u,dt,K){
    const o=s.out,C=K.C;
    o.nivRef=REP.thermo.niveauProgramme(K,o.Tmoy);
    // Consigne pédagogique du mélange : débit équivalent borné par la vitesse du curseur historique.
    // Eq. 4.18 : mélange homogène, et non ajout direct d'un écart de ppm.
    const delta=u.bore-s.bore;
    if(Math.abs(delta)>1e-8) {
      const Cinj=delta>0?C.bore_IS:0;
      if(Math.abs(Cinj-s.bore)>1e-8) {
        const rate=Math.min(C.v_bore,Math.abs(delta)/dt);
        const minj=rate*s.Mprim/Math.abs(Cinj-s.bore);
        s.bore+=dt*minj*(Cinj-s.bore)/s.Mprim;
      }
    }
    const m_rcv=clamp(C.rcv_gain*(o.nivRef-o.nivPzr),C.rcv_min,C.rcv_max);
    Object.assign(o,{m_is:0,m_rcv,m_fuite:0});
    return {m_is:0,m_rcv,m_fuite:0};

}
function arreterDomaine(s, raison){
 if (!s.horsDomaine) { s.horsDomaine=raison; REP.evt(s, raison, 'alarme'); }
}
REP.surete={pasSurete,arreterDomaine,INCIDENTS:{}};
})(typeof window !== 'undefined' ? window : globalThis);
