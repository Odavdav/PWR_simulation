/* ======== params.js ======== */
/* =====================================================================
   params.js — DONNÉES DE RÉFÉRENCE DU SIMULATEUR
   ---------------------------------------------------------------------
   Toutes les valeurs modifiables par l'équipe sont ici. Les numéros
   (H..), (8), (25)... renvoient aux hypothèses et équations des fiches
   « Neutronique du cœur » et « Thermohydraulique du circuit primaire ».
   Les valeurs « à vérifier » sont celles surlignées en jaune dans les fiches.

   REP.PALIERS  : données du seul palier 1300 MWe
   REP.COMMUN   : alias vers le seul jeu de paramètres de référence
   REP.CYCLES   : état de référence des fiches V3
   Unités SI sauf mention contraire (bar, °C, pcm, ppm).
   ===================================================================== */
(function (root) {
'use strict';
const REP = root.REP = root.REP || {};

REP.PALIERS = {
  /* ---------------- REP 1300 MWe, 4 boucles (P4/P'4) : fiche thermo 1300 ---------------- */
  1300: {
    nom: 'REP 1300 MWe (4 boucles)',
    NB: 4,
    P_th: 3817e6, P_e: 1300e6, P_pompe: 6.0e6,
    p1: 155, T_e: 292.8, T_s: 328.4, f_by: 0.045, f_comb: 0.974,
    N_ass: 193, N_cr: 264, H: 4.27,
    D_ext: 9.50e-3, e_g: 0.57e-3, D_p: 8.19e-3, pas: 12.6e-3, pas_ass: 0.215, N_tg: 25, D_tg: 12.24e-3,
    k_UO2: 3.0, k_Zr: 16.0, h_gap: 6000, rho_UO2: 10400, cp_UO2: 300, cp_Zr: 330, rho_Zr: 6550,
    F_Q: 2.3,
    mu: 8.431e-5, k_eau: 0.5464, Pr: 0.8894, beta_dil: 3.294e-3,
    V_plenum_sup: 57.0, V_descente: 133.0,
    tuy: { bc: [0.7366, 6.2], bu: [0.7874, 9.0], bf: [0.6985, 6.5] },
    V_volute: 1.5, V_boite_eau: 4.0,
    N_tub: 5342, D_tub: 19.05e-3, e_tub: 1.09e-3, A_gv: 6940,
    p2: 64.5, p2_zero: 77,
    h_ae: 988.8e3,
    M_gv: 55000, M_gv_plage: 46000, M_gv_plein: 96000, M_gv_decouv: 25000, C_gv_metal: 7e7,
    N_rpm: 1485, H_pompe: 97.0, eta_p: 0.80, J_pompe: 3900,
    V_pzr: 59.5, niv_pzr_100: 60, niv_pzr_0: 25, D_pzr: 2.50,
    Q_chauf: 2.16e6, m_asp: 42,
    dZ_nc: 11.0,
  },
};

const BASE = {
  // ---------- Cinétique ponctuelle, 6 groupes (fiche neutronique 1.2, éq. (1) à (7)) ----------
  beta_i:   [0.000215, 0.001424, 0.001274, 0.002568, 0.000748, 0.000273],   // Keepin, U-235
  lambda_i: [0.0124,   0.0305,   0.111,    0.301,    1.14,     3.01],       // 1/s

  // ---------- Barres (fiche neutronique 1.3, éq. (B1) à (B5)) ----------
  pas_max: 225,              // course des grappes en pas
  W_R: 2500,                 // pcm efficacité intégrale du groupe de régulation R (commande)
  W_S: 4000,                 // pcm efficacité des barres d'arrêt S
  v_R: 72 / 60,              // pas/s : vitesse max du groupe R (H11 levée)
  v_S: 4,                    // pas/s
  t_chute: 2.0,              // s   chute des grappes à l'AAR

  // ---------- Contre-réactions (éq. (35)) ----------
  v_bore: 10 / 60,           // ppm/s vitesse max de borication / dilution (RCV)
  bore_IS: 2500,             // ppm eau borée de l'injection de sécurité

  // ---------- Xénon 135 / iode 135 : paramètres de référence ci-dessous ----------

  // ---------- Puissance résiduelle : les 23 groupes sont définis ci-dessous ----------

  // ---------- Thermique ----------
  T_fusion: 2840,            // °C fusion UO2
  T_gaine_max: 1204,         // °C critère de tenue de la gaine
  H0_sur_H: 1.25,            // hauteur de pompe à débit nul / nominale (14)
  REC_nom: 2.1,              // rapport d'échauffement critique à 100 % (indicateur simplifié)

  // ---------- Pressuriseur ----------
  gamma_vap: 1.3,            // exposant du modèle 1 (31)
  tau_pzr: 4,                // s  retour à l'équilibre liquide-vapeur (modèle 2)
  tau_melange_pzr: 120,      // s  mélange de l'eau entrée par la ligne d'expansion
  gain_chauf: 1.0e6,         // W/bar
  pertes_pzr: 0.15e6,        // W
  gain_asp: 12,              // kg/s par bar au-dessus du seuil
  seuil_asp: 1.0,            // bar au-dessus de la consigne
  P_soup_ouv: 166, P_soup_ferm: 160, m_soup: 45,   // soupape : bar, bar, kg/s de vapeur à 166 bar
  rcv_gain: 2.0, rcv_min: -6, rcv_max: 8,          // RCV : kg/s par % d'écart de niveau

  // ---------- Secondaire ----------
  ae_gain: 0.02,             // régulation ARE : fraction du débit nominal par % d'écart de niveau
  ae_max: 1.25, ae_tau: 3,
  asg_debit: 35,             // kg/s par GV
  asg_marche: 30, asg_arret: 50,     // % niveau GV
  h_asg: 126e3,              // J/kg eau ASG à 30 °C
  turb_vitesse: 0.005,       // /s vitesse max de variation de charge (30 %/min)
  turb_vide: 0.03,           // débit vapeur à vide (turbine à 1500 tr/min non couplée)
  ilotage: 0.05,             // charge d'îlotage (auxiliaires de la tranche)
  palier_ilotage: 0.30,      // -    puissance réacteur visée pendant l'îlotage (fraction de Pn)
  Pe_tau: 3,
  gct_gain: 0.25, gct_cap: 0.85, gct_cap_arret: 0.25,     // contournement au condenseur : /bar, fraction du débit nominal
  gcta_marge: 6, gcta_bande: 2, gcta_cap: 0.035,       // décharge à l'atmosphère, par GV : s'ouvre à p2_zero + 6 bar (76 bar sur le 900)
  soup_gv_marge: 13, soup_gv_bande: 3, soup_gv_cap: 0.4, // soupapes de sûreté GV, par GV : p2_zero + 13 bar (83 bar sur le 900)
  K_coll: 0.06,              // équilibrage des GV par le collecteur vapeur (fraction du débit nominal total par bar)

  // ---------- Sauvegarde et protections ----------
  IS_seuil: 121, IS_refoul: 178, IS_debit: 45, IS_T: 20,
  fuite_rtgv: 30,            // kg/s  un tube rompu, à ΔP nominal
  aar_flux: 1.09, aar_P_bas: 131, aar_P_haut: 165, aar_debit: 0.88, aar_niv_gv: 25, aar_REC: 1.15,
  aar_T_chaude: 12,          // °C au-dessus de la T branche chaude nominale
  // ---------- Pilotage automatique ----------
  reg_kp: 40, reg_kv: 0.4,   // régulation de Tmoy par le groupe R : poids de l'écart de puissance (°C par unité de Pn), gain de vitesse (pas/s par °C)
  bande_Tmoy: 0.8,           // °C bande morte de la régulation de température moyenne (groupe R)
};

// Mode de référence 1300 : fiches v3 / lot 3 v2, 24/11/2026.
// A et mu : ANL/NSE-22/15 Rev.1, tableaux 4.6 et 4.7, colonne U-235.
const A23 = [0.000528, 0.6859, 0.4075, 0.2194, 0.0577, 0.02253, 0.003339, 0.0009367, 0.000809, 0.0001957, 3.261e-05, 7.583e-06, 2.519e-06, 4.984e-07, 1.852e-07, 2.659e-08, 2.236e-09, 8.958e-12, 8.597e-11, 2.107e-14, 7.122e-16, 8.113e-17, 9.468e-17];
const mu23 = [2.722, 1.026, 0.3142, 0.1179, 0.03437, 0.01176, 0.003607, 0.001396, 0.0006261, 0.0001892, 5.507e-05, 2.097e-05, 9.994e-06, 2.54e-06, 6.633e-07, 1.228e-07, 2.716e-08, 3.296e-09, 7.423e-10, 2.468e-10, 1.56e-13, 2.257e-14, 2.05e-14];
REP.REFERENCE = { ...BASE, Lambda: 31e-6, source: 0, xR0: 0.5,
  alpha_D: -2.441, alpha_B: -7.051, gamma_I: 0.060, gamma_X: 0.003,
  lambda_I: Math.LN2 / (6.57*3600), lambda_X: Math.LN2 / (9.10*3600), sigphi_X: 7.8e-5, rho_Xe: -2500,
  res_a: A23.map((a,j)=>a/(200*mu23[j])), res_tau: mu23.map(mu=>1/mu),
  turb_vitesse: 0.05/60, Pe_tau: 3, turb_vide: 0.029/1.029,
  F_HP: 0.353, eta_alt: 0.988, P_meca0: 1398.8e6, P_aux: 52e6,
  V_sec: 220, V_eau0: 73.5, K_N: 900, T_I: 300, tau_ae: 120, T_y: 30,
};
REP.CYCLES = {reference: {nom:'Référence fiches v3 (1300)', bore0:1000, alpha_M:-30, f_beta:1}};
REP.COMMUN = REP.REFERENCE; // alias de lecture pour le synoptique, pas un deuxième modèle

})(typeof window !== 'undefined' ? window : globalThis);
