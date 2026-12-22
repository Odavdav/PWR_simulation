/* ======== ui/cours.js ======== */
/* =====================================================================
   ui/cours.js — MISSION 0 : le cours pour débutants (lycéens)
   ---------------------------------------------------------------------
   Deux parties, toutes en temps figé :
     1. « Comprendre » : fission, réaction en chaîne, trois circuits, sûreté,
        expliqués par des comparaisons (bouilloire, dominos, cocotte-minute...).
     2. « Les commandes, une par une » : chaque cadran, curseur, bouton et onglet
        est mis en évidence et expliqué (à quoi il sert, par analogie, quand l'utiliser).
   Aucun calcul de centrale ici. Format d'une étape : voir ui/guide.js.
   Ce fichier est chargé avant contenus.js, qui en fait la mission m0.
   ===================================================================== */
(function (root) {
'use strict';
const f0 = x => Math.round(x);
const onglet = o => { if (root.document) { const b = document.querySelector('#onglets [data-o="' + o + '"]'); if (b) b.click(); } };
const complet = () => !(root.App && root.App.opt && root.App.opt.simple);   // faux en affichage simplifié (les groupes de commandes sont encore vides)
const tousGV = sim => sim.s.bcl.map((b, i) => '#syn-gv' + i).join(', ');

/* ---------------- petits schémas (SVG en ligne, lisibles sur fond sombre) ---------------- */
const svg = (h, corps) => `<svg viewBox="0 0 340 ${h}" style="width:100%;height:auto;display:block;margin:8px 0 4px" font-family="system-ui,sans-serif" font-size="10.5">${corps}</svg>`;
const T = (x, y, t, c = '#cfd9e3', a = 'middle', s = '') => `<text x="${x}" y="${y}" fill="${c}" text-anchor="${a}" ${s}>${t}</text>`;
const fleche = (x1, y1, x2, y2, c = '#8aa0b4') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="1.6" marker-end="url(#fl)"/>`;
const defs = `<defs><marker id="fl" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L8 4 L0 8 z" fill="#8aa0b4"/></marker></defs>`;

const SCHEMA_FISSION = svg(120, defs +
  `<circle cx="18" cy="48" r="5" fill="#8fd3ff"/>` + T(18, 66, 'neutron', '#8fd3ff') + fleche(26, 48, 64, 48) +
  `<circle cx="98" cy="48" r="27" fill="#b9792a" stroke="#f0b960" stroke-width="2"/>` + T(98, 52, 'U-235', '#fff', 'middle', 'font-weight="bold"') +
  T(98, 92, 'noyau d\'uranium', '#e8c791') +
  fleche(134, 48, 172, 48) + T(153, 40, 'fission', '#ffd08a') +
  `<circle cx="206" cy="30" r="15" fill="#a8452f"/><circle cx="206" cy="68" r="15" fill="#a8452f"/>` +
  `<circle cx="252" cy="14" r="5" fill="#8fd3ff"/><circle cx="262" cy="48" r="5" fill="#8fd3ff"/><circle cx="252" cy="84" r="5" fill="#8fd3ff"/>` +
  fleche(224, 26, 244, 17) + fleche(224, 48, 254, 48) + fleche(224, 72, 244, 82) +
  `<path d="M286 30 q6 -10 0 -20 q12 8 10 20 q8 -6 4 -16 q16 14 4 36 q-10 8 -18 0 q-6 -8 0 -20z" fill="#ff7a3c"/>` + T(298, 66, 'chaleur', '#ff9d6b') +
  T(170, 114, 'résultat : 2 morceaux + 2 ou 3 neutrons + de la chaleur', '#cfd9e3'));

const SCHEMA_DOMINOS = (() => {
  const ang = [84, 66, 44, 22, 0, 0, 0, 0, 0];
  let d = '';
  ang.forEach((a, k) => { const x = 20 + k * 34; d += `<rect x="${x}" y="40" width="10" height="46" rx="2" fill="${a > 0 ? '#c98a2b' : '#8fd3ff'}" transform="rotate(${a} ${x + 10} 86)"/>`; });
  return svg(124, `<line x1="8" y1="87" x2="332" y2="87" stroke="#4a5a6a" stroke-width="2"/>` + d +
    T(170, 20, 'chaque domino en fait tomber <tspan font-weight="bold" fill="#fff">exactement un</tspan> autre', '#cfd9e3') +
    T(170, 110, 'réaction en chaîne stable = puissance constante', '#8fd3ff'));
})();

const SCHEMA_CIRCUITS = svg(146, defs +
  `<rect x="4" y="34" width="62" height="52" rx="8" fill="#6d2323" stroke="#ff6b5a" stroke-width="1.5"/>` + T(35, 56, 'Cœur', '#fff', 'middle', 'font-weight="bold"') + T(35, 70, 'du réacteur', '#ffb3a8') +
  `<rect x="96" y="34" width="62" height="52" rx="8" fill="#5a3a12" stroke="#ffb020" stroke-width="1.5"/>` + T(127, 56, 'Générateur', '#fff', 'middle', 'font-weight="bold" font-size="9.5"') + T(127, 70, 'de vapeur', '#ffd08a') +
  `<rect x="188" y="34" width="62" height="52" rx="8" fill="#5a3a12" stroke="#ffb020" stroke-width="1.5"/>` + T(219, 56, 'Turbine +', '#fff', 'middle', 'font-weight="bold"') + T(219, 70, 'alternateur', '#ffd08a') +
  `<rect x="280" y="34" width="58" height="52" rx="8" fill="#123a5a" stroke="#4aa8ff" stroke-width="1.5"/>` + T(309, 56, 'Condenseur', '#fff', 'middle', 'font-weight="bold" font-size="9"') + T(309, 70, 'refroidi', '#9fd0ff') +
  fleche(66, 48, 96, 48, '#ff6b5a') + fleche(96, 74, 66, 74, '#ff6b5a') +
  fleche(158, 60, 188, 60, '#ffb020') + fleche(250, 60, 280, 60, '#ffb020') +
  T(35, 22, '① PRIMAIRE', '#ff8a7a', 'middle', 'font-weight="bold"') +   T(190, 22, '② SECONDAIRE', '#ffc860', 'middle', 'font-weight="bold"') + T(338, 22, '③ RIVIÈRE', '#7cc0ff', 'end', 'font-weight="bold"') +
  T(35, 100, '= la flamme', '#ffb3a8') + T(127, 100, '= la bouilloire', '#ffd08a') + T(219, 100, '= une éolienne', '#ffd08a') + T(309, 100, '= le frigo', '#9fd0ff') +
  T(170, 124, 'trois circuits séparés : la chaleur passe, pas l\'eau', '#cfd9e3') +
  T(170, 140, 'rouge : eau du réacteur · orange : vapeur · bleu : rivière', '#8aa0b4', 'middle', 'font-size="9.5"'));

const SCHEMA_BARRIERES = svg(138,
  `<rect x="4" y="6" width="196" height="126" rx="16" fill="#27323d" stroke="#8a97a6" stroke-width="2"/>` +
  `<rect x="26" y="24" width="152" height="90" rx="14" fill="#223a4d" stroke="#6fb0e0" stroke-width="2"/>` +
  `<rect x="52" y="42" width="100" height="54" rx="10" fill="#4a3a1c" stroke="#e0b060" stroke-width="2"/>` +
  `<circle cx="102" cy="69" r="13" fill="#c98a2b"/>` +
  T(102, 73, 'U', '#fff', 'middle', 'font-weight="bold"') +
  T(208, 22, '③ l\'enceinte en béton', '#c4cdd6', 'start') + T(208, 35, 'avec une peau d\'étanchéité', '#8aa0b4', 'start', 'font-size="9.5"') +
  T(208, 66, '② la cuve et le circuit', '#9fd0ff', 'start') + T(208, 79, 'primaire en acier épais', '#8aa0b4', 'start', 'font-size="9.5"') +
  T(208, 106, '① la gaine du crayon', '#f0c878', 'start') + T(208, 119, 'et la pastille elle-même', '#8aa0b4', 'start', 'font-size="9.5"'));

const sect = t => `<div style="font-size:10.5px;letter-spacing:1px;text-transform:uppercase;color:#7be0b5;margin-bottom:3px">${t}</div>`;
const astuce = t => `<div style="margin-top:7px;border-left:3px solid #4aa8ff;padding:3px 8px;background:#10243a;color:#cfe6ff;font-size:12.5px">💡 ${t}</div>`;
const quand = t => `<div style="margin-top:7px;border-left:3px solid #ffb020;padding:3px 8px;background:#2b2108;color:#ffe2a1;font-size:12.5px">🕹 <b>Quand l'utiliser :</b> ${t}</div>`;

/* ===================================================================== */
const COURS = [
  /* ------------------------------ PARTIE 1 : COMPRENDRE ------------------------------ */
  { titre: 'Bienvenue ! Un petit cours avant de jouer',
    texte: sim => `<p>Ce simulateur pédagogique représente une centrale simplifiée de type <b>REP</b> (réacteur à eau sous pression), à partir des équations de l’équipe.</p>
      <p>Avant de toucher à quoi que ce soit, on va comprendre <b>comment ça marche</b>, avec des comparaisons du quotidien. Aucune connaissance préalable n'est nécessaire.</p>
      <p>Le temps est <b>figé</b> : prenez celui de lire. Le bouton « Suivant » avance, la flèche ◀ revient en arrière, et vous pouvez quitter à tout moment.</p>
      ${sect('Au programme')}<ul><li>Partie 1 : la physique, en 14 étapes</li><li>Partie 2 : les résultats et le domaine de validité</li></ul>` },

  { cible: '#synoptique', titre: '1 · Une centrale, c\'est une grosse bouilloire',
    texte: `<p>Une bouilloire chauffe de l'eau jusqu'à la vapeur. Une centrale fait <b>exactement pareil</b>, en beaucoup plus grand : on chauffe de l'eau, elle devient de la vapeur, et la vapeur fait tourner une <b>turbine</b> (comme le vent fait tourner une éolienne). La turbine entraîne un <b>alternateur</b>, qui fabrique l'électricité (comme la dynamo d'un vélo).</p>
      <p>Ce qui change d'une centrale à l'autre, c'est <b>ce qui chauffe l'eau</b> : du charbon, du gaz... ou, ici, des <b>atomes d'uranium</b> qui se cassent.</p>
      ${astuce('Tout le schéma que vous avez sous les yeux, c\'est une bouilloire géante avec une éolienne au bout.')}` },

  { titre: '2 · La fission : casser un atome pour faire de la chaleur',
    texte: `<p>Tout est fait d'<b>atomes</b>. Au centre de chaque atome, un <b>noyau</b>. Le noyau d'<b>uranium 235</b> est gros et fragile : quand un petit projectile, un <b>neutron</b>, le heurte, il <b>se casse en deux</b>. C'est la <b>fission</b>.</p>
      ${SCHEMA_FISSION}
      <p>Cette cassure libère une énergie énorme sous forme de <b>chaleur</b>, et éjecte <b>2 ou 3 nouveaux neutrons</b>.</p>
      ${astuce('Comme une boule de billard qui fait exploser un triangle de boules : un seul choc, beaucoup de mouvement. Une pastille d\'uranium plus petite qu\'un doigt libère autant d\'énergie qu\'environ <b>une tonne de charbon</b>.')}` },

  { titre: '3 · La réaction en chaîne : l\'effet domino',
    texte: `<p>Les neutrons libérés peuvent casser d'autres noyaux, qui libèrent d'autres neutrons, etc. C'est la <b>réaction en chaîne</b>.</p>
      ${SCHEMA_DOMINOS}
      <ul><li><b>Plus d'un</b> domino renversé à chaque fois : la réaction s'emballe (comme un feu qui gagne du terrain).</li><li><b>Moins d'un</b> : elle s'éteint.</li><li><b>Exactement un</b> : elle est stable. La puissance reste constante. C'est l'état de fonctionnement normal.</li></ul>
      <p>Piloter un réacteur, c'est <b>rester pile sur ce « exactement un »</b>.</p>` },

  { titre: '4 · Pourquoi on arrive à piloter : le petit retard',
    texte: `<p>Une réaction en chaîne qui s'emballe en un clin d'œil serait impossible à conduire. Heureusement, <b>moins de 1 % des neutrons</b> arrivent avec un <b>retard</b> de quelques secondes (ils sortent de morceaux de noyaux encore instables).</p>
      <p>Ce petit retard ralentit tout le système : au lieu de réagir en millièmes de seconde, le réacteur réagit en <b>secondes</b>. Assez lentement pour que les automatismes, et vous, puissent corriger.</p>
      ${astuce('C\'est comme conduire une voiture dont l\'accélérateur répond avec un léger délai : on a le temps de corriger avant de partir en vrille.')}` },

  { cible: '#syn-cuve', titre: '5 · L\'eau fait deux métiers',
    texte: sim => `<p>Dans la cuve, ${sim.K.G.N_ass} <b>assemblages</b> de combustible : des faisceaux de crayons en métal, remplis de pastilles d'uranium. L'eau circule autour.</p>
      <p>L'eau fait <b>deux métiers</b> à la fois :</p>
      <ul><li><b>Elle emporte la chaleur</b> vers la turbine (elle entre à ${f0(sim.K.G.T_e)} °C et ressort à ${f0(sim.K.G.T_s)} °C).</li><li><b>Elle ralentit les neutrons.</b> Ils sortent très rapides, trop pour casser facilement un noyau : en rebondissant sur les molécules d'eau, ils ralentissent et deviennent efficaces. C'est le <b>modérateur</b>.</li></ul>
      ${astuce('Une balle de ping-pong lancée à toute vitesse traverse un nuage de billes sans rien casser ; ralentie, elle se laisse attraper. L\'eau est ce « tapis qui freine ».')}` },

  { cible: '#syn-cuve', titre: '6 · Les contre-réactions thermiques',
    texte: `<p>Quand l'eau <b>chauffe</b>, elle se dilate et devient <b>moins dense</b> : elle ralentit moins bien les neutrons. Dans le modèle de référence, la réaction en chaîne est <b>freinée</b>. Quand l'eau <b>refroidit</b>, c'est l'inverse.</p>
      <p>Résultat : si le réacteur produit trop de chaleur, <b>il se freine lui-même</b>, sans qu'aucune machine n'intervienne. C'est une loi de la physique, pas un automatisme.</p>
      ${astuce('Comme un feu de cheminée qui s\'étoufferait de lui-même s\'il devenait trop vif. Vous verrez cet effet à l\'œuvre dans la mission 1 : on ne règle que la turbine, et le réacteur suit.')}` },

  { cible: '#syn-cuve', titre: '7 · Les grappes : le frein et l\'accélérateur',
    texte: `<p>Pour piloter, on glisse dans le cœur des <b>grappes de commande</b> : des barres en métal qui <b>absorbent les neutrons</b>, comme une éponge qui boit l'eau.</p>
      <ul><li>On <b>descend</b> les grappes : moins de neutrons, la réaction <b>ralentit</b>.</li><li>On les <b>remonte</b> : plus de neutrons, elle <b>accélère</b>.</li><li>En urgence, on les <b>laisse toutes tomber</b> d'un coup : la réaction s'arrête en quelques secondes. C'est l'<b>arrêt automatique du réacteur (AAR)</b>.</li></ul>
      ${astuce('Les grappes, c\'est le frein à main et la pédale d\'accélérateur du réacteur.')}` },

  { cible: '#sl-bore', garde: true, titre: '8 · Le bore : des éponges dissoutes dans l\'eau',
    texte: `<p>Il existe une autre façon d'absorber des neutrons : dissoudre du <b>bore</b> (sous forme d'acide borique) dans l'eau. Plus il y en a, plus la réaction est freinée.</p>
      <p>Les grappes sont rapides, mais le bore est <b>lent</b>. On l'utilise pour les changements qui durent des heures : l'usure du combustible, ou le <b>xénon</b>, un gaz produit par la fission qui absorbe aussi des neutrons.</p>
      ${astuce('Le sucre dans le café : on en ajoute ou on en retire doucement, et il agit partout dans la tasse. Les grappes, elles, sont comme une cuillère qu\'on plonge ou qu\'on retire vite.')}` },

  { cible: '#syn-cuve', titre: '9 · Même arrêté, le cœur reste chaud',
    texte: `<p>Quand la réaction en chaîne est stoppée, la chaleur ne disparaît pas d'un coup. Les morceaux d'atomes créés par les fissions sont instables et continuent de se désintégrer en chauffant : c'est la <b>puissance résiduelle</b>.</p>
      <p>La fiche V3 représente cette mémoire thermique par 23 groupes. L’arrêt complet n’est pas calculé par cette version.</p>
      <p>Pour un réacteur de ce type, cela représente encore plusieurs dizaines de mégawatts qu'il faut <b>toujours évacuer</b>, sinon le combustible surchauffe.</p>
      ${astuce('Une plaque de cuisson éteinte reste brûlante un long moment. Ici, c\'est la même chose, en beaucoup plus intense : on arrête la réaction, mais on ne peut pas arrêter de refroidir.')}` },

  { cible: '#synoptique', titre: '10 · Trois circuits séparés en fonctionnement normal',
    texte: `${SCHEMA_CIRCUITS}
      <p><b>① Le primaire</b> : l'eau du réacteur. Elle passe dans le cœur, devient radioactive, chauffe, puis va réchauffer le circuit suivant. Elle tourne en boucle fermée.</p>
      <p><b>② Le secondaire</b> : une autre eau, jamais en contact avec la première. Elle se transforme en vapeur, fait tourner la turbine, puis redevient liquide.</p>
      <p><b>③ Le refroidissement</b> : l'eau d'une rivière ou de la mer (ou d'une tour de refroidissement) qui condense la vapeur.</p>` },

  { cible: '#syn-pzr', titre: '11 · Pourquoi l\'eau ne bout pas : la cocotte-minute',
    texte: `<p>À la pression normale, l'eau bout à 100 °C. Mais dans une <b>cocotte-minute</b>, la pression est plus forte et l'eau reste liquide bien au-dessus de 100 °C.</p>
      <p>Dans le primaire, l'eau est à plus de <b>300 °C</b> : pour qu'elle reste liquide, on la maintient à <b>155 bar</b>, environ 155 fois la pression de l'air. Le <b>pressuriseur</b> est le réservoir qui règle cette pression, avec une bulle de vapeur au-dessus de l'eau, comme un coussin.</p>
      ${astuce('Si la pression baisse trop, l\'eau se met à bouillir dans le cœur. Beaucoup de bulles de vapeur isolent mal : le combustible refroidit moins bien. C\'est ce que la « marge à la saturation » vous permet de surveiller.')}` },

  { cible: tousGV, titre: '12 · Le générateur de vapeur : l\'échangeur',
    texte: sim => `<p>C'est ici que les deux circuits se rencontrent <b>sans se toucher</b>. L'eau chaude du primaire circule dans des milliers de petits tubes en U ; autour de ces tubes, l'eau du secondaire chauffe et bout.</p>
      <p>La chaleur traverse la paroi des tubes, mais <b>l'eau radioactive reste à l'intérieur</b>. Il y a ${sim.K.NB} générateurs de vapeur sur cette centrale, un par boucle.</p>
      ${astuce('C\'est comme un radiateur de chauffage central : l\'eau chaude reste dans le tuyau et chauffe la pièce à travers le métal. Que se passe-t-il si un tube se perce ? Cette situation est expliquée, mais pas simulée ici.')}` },

  { cible: '#syn-turbine, #syn-alt, #syn-cond', titre: '13 · Turbine, alternateur, condenseur',
    texte: sim => `<p>La vapeur arrive sur la <b>turbine</b> et la fait tourner à <b>1500 tours par minute</b>, comme l'eau d'une rivière fait tourner un moulin. L'<b>alternateur</b> branché dessus produit <b>${f0(sim.K.G.P_e / 1e6)} MW</b> de puissance électrique brute.</p>
      <p>À la sortie, la vapeur passe dans le <b>condenseur</b> où elle est refroidie et redevient de l'eau, qui repart vers les générateurs de vapeur.</p>
      <p>Il ne devient de l'électricité qu'<b>environ un tiers</b> de la chaleur produite. Les deux autres tiers sont rejetés dans la rivière ou dans l'air : c'est une limite de la physique de tous les moteurs thermiques, pas une perte évitable.</p>` },

  { cible: '#verriere', titre: '14 · Plusieurs barrières entre le combustible et vous',
    texte: `${SCHEMA_BARRIERES}
      <p>La radioactivité est enfermée derrière <b>trois barrières</b>, comme des poupées russes : si l'une cède, les autres tiennent. Des systèmes de secours surveillent en permanence et s'affichent sur la <b>verrière</b> d'alarmes, en bas.</p>` },

  { titre: 'Ce qu\'il faut retenir de la partie 1',
    texte: `<ul>
      <li>Une centrale est une <b>bouilloire géante</b> : l'uranium chauffe l'eau, la vapeur fait tourner une turbine.</li>
      <li>La chaleur vient de la <b>fission</b> : un neutron casse un noyau, qui libère de la chaleur et d'autres neutrons.</li>
      <li>On garde la <b>réaction en chaîne stable</b> avec les <b>grappes</b> (rapides) et le <b>bore</b> (lent).</li>
      <li>L'eau <b>ralentit les neutrons</b> : si elle chauffe, la réaction se freine toute seule.</li>
      <li>Même arrêté, le cœur reste chaud : il faut <b>toujours le refroidir</b>.</li>
      <li>Trois circuits, <b>trois barrières</b>, des automatismes de secours.</li></ul>
      <p>Place à la partie 2 : l'écran de la salle de commande, <b>les résultats et le domaine de validité</b>.</p>` },

  { titre:'Découvrir les résultats', cible:'#cad-n, #cad-q, #cad-pe, #cad-net', garde:true, texte:`<p>Le flux neutronique est normalisé. La puissance thermique totale additionne le dépôt des fissions et les 23 groupes de chaleur différée. L’électricité brute est produite par l’alternateur ; la puissance nette retire les auxiliaires.</p>` },
 { titre:'Les courbes', cible:'#bas', garde:true, texte:`<p>Les courbes montrent la réponse du cœur, de l’eau et du secondaire au cours du temps. Le bilan de réactivité détaille les contributions de chaque phénomène.</p>` },
 { titre:'Domaine du modèle', texte:`<p>Les quatre fiches de l’équipe décrivent le modèle de référence. Ici, toutes les missions utilisent ce même moteur. Les manipulations sont limitées près du régime nominal ; les transitoires de démarrage, d’arrêt et d’accident restent documentaires.</p>` },
 { titre:'À vous de jouer', texte:`<p>Trois missions permettent d’observer le couplage thermique, la réactivité et les effets lents. Le menu Aide donne un glossaire et vous pouvez reprendre le cours à tout moment.</p>` },
];
root.Cours={ETAPES:COURS};
})(typeof window !== 'undefined' ? window : globalThis);
