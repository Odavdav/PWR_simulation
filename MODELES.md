# Simulateur REP : notice des modèles et du code

Projet Procom, IMT Atlantique. Ce simulateur pédagogique représente le fonctionnement d'un réacteur à eau pressurisée (REP), du cœur nucléaire jusqu'à la production électrique. Cette notice relie les modèles numériques aux fiches de l'équipe : neutronique du cœur, thermohydraulique du circuit primaire et générateur de vapeur, turbine et cycle secondaire.

Les numéros entre parenthèses renvoient aux équations des fiches lorsqu'ils sont identifiés dans le code ; les références H désignent leurs hypothèses. Les unités sont celles du SI, sauf indication contraire (bar, °C, pcm, ppm).

## 1. Lancer et modifier le simulateur

| Besoin | Comment |
|---|---|
| Lancer le simulateur autonome | Ouvrir `Simulateur_REP1300_v3.html` dans un navigateur. Le fichier contient l'interface, le CSS et les scripts JavaScript ; aucun serveur ni accès Internet n'est nécessaire. |
| Lancer la version modulaire | Ouvrir `simulateur-rep/index.html` après avoir extrait l'intégralité du dossier. Conserver les sous-dossiers `modele/` et `ui/` à leur emplacement. |
| Modifier la physique | Éditer les fichiers JavaScript de `simulateur-rep/modele/`, puis recharger `index.html`. |
| Modifier l'interface ou les missions | Éditer `index.html`, `style.css` ou les fichiers du dossier `ui/`. |
| Produire un fichier HTML autonome | Incorporer le contenu de `style.css` dans une balise `<style>` et remplacer chaque balise `<script src="...">` par une balise `<script>` contenant le fichier correspondant, en conservant l'ordre de chargement. |

Le fichier autonome et la version modulaire contiennent les mêmes scripts et la même feuille de style. Le fichier autonome est indépendant des fichiers externes : une édition de la version modulaire ne se répercute pas automatiquement dans celui-ci. Aucun script de construction ni dossier de tests automatisés n'est fourni dans l'archive.

### Modes de simulation

| Mode | Périmètre |
|---|---|
| **Référence fiches v3 – REP 1300 MWe** | Fonctionnement normal à partir de la pleine puissance. Modèles neutroniques, primaires et secondaires harmonisés avec les fiches v3 et la fiche du lot 3 v2. Configuration par défaut du mode libre. |
| **Historique – REP 900 ou 1300 MWe** | Début, milieu ou fin de cycle ; cours, missions, démarrage à chaud et incidents guidés. Modèles simplifiés non harmonisés avec les fiches v3. |

Le mode de référence est sélectionné dans les options par la combinaison « REP 1300 MWe » et « Référence fiches v3 ». La sélection d'une mission ou d'un démarrage à chaud utilise le modèle historique (milieu de cycle lorsque la référence est sélectionnée). Le mode de référence ne simule pas les accidents : le calcul s'interrompt lorsque son domaine d'application est dépassé.

## 2. Organisation du code

```text
PWR_simulation-main_v3/
├── README.md
├── MODELES.md
├── Simulateur_REP1300_v3.html
└── simulateur-rep/
    ├── index.html
    ├── style.css
    ├── modele/
    │   ├── eau.js
    │   ├── params.js
    │   ├── neutronique.js
    │   ├── thermo.js
    │   ├── surete.js
    │   └── moteur.js
    └── ui/
        ├── widgets.js
        ├── synoptique.js
        ├── guide.js
        ├── cours.js
        ├── contenus.js
        └── app.js
```

La physique est indépendante de l'interface graphique. Les modèles sont regroupés dans l'objet JavaScript `REP` et les composants d'interface lisent l'état calculé par le moteur.

| Fichier | Rôle |
|---|---|
| `modele/eau.js` | Tables des propriétés de l'eau : saturation, enthalpie et masse volumique du liquide, interpolation, inversion enthalpie-température, chaleur massique et enthalpie alimentaire. |
| `modele/params.js` | Données des paliers (`REP.PALIERS`), paramètres historiques (`REP.COMMUN`), cycles (`REP.CYCLES`) et paramètres de référence (`REP.REFERENCE`). |
| `modele/neutronique.js` | Cinétique ponctuelle, efficacité des grappes, contre-réactions, iode, xénon et puissance résiduelle. |
| `modele/thermo.js` | Calage nominal, circuit primaire, combustible, pompes, pressuriseur, générateurs de vapeur (GV), alimentation en eau et turbine. Contient les branches de référence et historiques. |
| `modele/surete.js` | Automatismes historiques, incidents, bilan de bore et contrôle de l'inventaire primaire en mode référence. |
| `modele/moteur.js` | Initialisation, intégration temporelle, couplage des modèles, gestion du domaine d'application et commandes. |
| `ui/widgets.js` | Cadrans, curseurs et courbes. |
| `ui/synoptique.js` | Synoptique animé à trois ou quatre boucles. |
| `ui/guide.js` | Guidage pédagogique : mise en évidence, bulles, flèches et gestion du temps figé. |
| `ui/cours.js` | Cours introductif (mission 0). Chargé avant `contenus.js`. |
| `ui/contenus.js` | Visite guidée, missions 1 à 6, incidents guidés, principes et glossaire. |
| `ui/app.js` | Interface, boucle temps réel, commandes, alarmes, options et progression pédagogique. |

`REP.creer({palier, cycle, etat})` renvoie un objet `sim` contenant `sim.s` (état), `sim.u` (commandes), `sim.K` (paramètres et grandeurs calibrées), `sim.avancer(duree, dtMax)`, `sim.action(nom, arg)` et `sim.incident(id)`.

À chaque pas, le moteur traite les commandes et les grappes, calcule la réactivité et la cinétique neutronique, la puissance et le xénon, puis les échanges de masse, la thermohydraulique primaire, le pressuriseur, le profil du crayon et le secondaire. Les contre-réactions utilisent les températures calculées au pas précédent. L'interface choisit un pas maximal de 0,05 s jusqu'à ×5, de 0,1 s jusqu'à ×60 et de 0,2 s au-delà ; en mode référence le moteur limite toujours le pas à 0,1 s.

## 3. Neutronique (`modele/neutronique.js`)

| Modèle | Référence | Formulation |
|---|---|---|
| Cinétique ponctuelle à six groupes retardés | (1) à (7) | Euler implicite avec sous-pas en surcriticité prompte ; population neutronique normalisée à 1 au nominal. |
| Efficacité intégrale des grappes | (B3) | `f(x) = x − sin(2πx)/(2π)`, où x est la fraction insérée. |
| Réactivité des grappes | (B4) | `ρR = −WR·[f(xR) − f(xR0)]` ; contribution du groupe S par rapport à son état extrait. |
| Bilan de réactivité | (35) | Grappes R et S, Doppler, modérateur, bore, xénon et éventuel terme externe. |
| Puissance thermique totale | (36) | `P/Pnom = n·(1 − Σaj) + Σrj`, avec `drj/dt = (aj·n − rj)/τj`. |
| Iode 135 et xénon 135 | Modèle normalisé | Production d'iode et de xénon, décroissance radioactive et absorption neutronique du xénon. |

La puissance de fission instantanée et la chaleur résiduelle sont pondérées de manière à retrouver exactement la puissance thermique nominale lorsque le flux et les groupes résiduels sont à l'équilibre. La puissance résiduelle dépend de l'historique du flux neutronique.

### Paramètres neutroniques

| Paramètre | Référence 1300 | Historique, milieu de cycle |
|---|---:|---:|
| Temps de génération Λ | 31 µs | 20 µs |
| Fraction effective de neutrons retardés β | 650,2 pcm | 598,184 pcm |
| Doppler | −2,441 pcm/°C | −2,5 pcm/°C |
| Modérateur | −30 pcm/°C | −35 pcm/°C |
| Bore | −7,051 pcm/ppm | −10 pcm/ppm |
| Bore de référence | 1 000 ppm | 700 ppm |
| Antiréactivité du xénon à l'équilibre | −2 500 pcm | −2 800 pcm |
| Nombre de groupes de puissance résiduelle | 23 | 8 |

En mode référence, les 23 groupes de chaleur résiduelle utilisent les coefficients A et μ identifiés dans `params.js` comme provenant du rapport ANL/NSE-22/15 Rev.1 (tableaux 4.6 et 4.7, colonne U-235). Le code applique `aj = Aj/(200·μj)` et `τj = 1/μj`. La source neutronique est nulle en fonctionnement normal. La position manuelle du groupe R est imposée directement ; son déplacement automatique reste limité. En mode historique, la position réelle suit la consigne à vitesse limitée et une source neutronique permet les scénarios de démarrage.

Le bore est représenté en mode référence par un mélange homogène (équation 4.18 indiquée dans `surete.js`), avec un débit équivalent construit à partir de la vitesse maximale de variation de concentration du curseur. Ce modèle ne constitue pas un bilan détaillé du circuit de contrôle volumétrique et chimique.

## 4. Thermohydraulique (`modele/thermo.js`)

### 4.1. Propriétés de l'eau et calage nominal

`eau.js` fournit des tables interpolées issues de l'IAPWS-IF97 : saturation de 1 à 220 bar et liquide à 155 bar entre 20 et 344 °C. Les fonctions `hL(T)`, `TL(h)` et `cp(T)` permettent respectivement de calculer l'enthalpie, d'inverser la relation enthalpie-température et d'estimer la chaleur massique locale. `hAE(T)` approxime l'enthalpie alimentaire par un recalage de la table liquide à 229,5 °C sur 988,8 kJ/kg. Les interpolations sont bornées aux extrémités des tables ; ce n'est pas une bibliothèque IAPWS complète.

| Grandeur nominale | Historique 900 | Historique 1300 | Référence 1300 |
|---|---:|---:|---:|
| Nombre de boucles | 3 | 4 | 4 |
| Puissance thermique du cœur (MWth) | 2 785 | 3 817 | 3 817 |
| Température entrée cœur (°C) | 286 | 292,8 | 292,8 |
| Température sortie cœur (°C) | 323 | 328,4 | 328,4 |
| Pression primaire (bar) | 155 | 155 | 155 |
| Pression vapeur (bar) | 58 | 64,5 | 64,5 |
| Puissance électrique affichée (MWe) | 900 | 1 300 | 1 382,0 (brute) |

Le débit nominal du cœur est obtenu par bilan d'enthalpie (8), puis le débit total tient compte du contournement du cœur. Le calage détermine également la géométrie, les masses, les capacités thermiques, les pertes de charge et la conductance des GV. La température de branche chaude tient compte du mélange avec le débit de contournement : elle ne doit pas être confondue avec la température de sortie du cœur.

### 4.2. Circuit primaire et combustible

| Modèle | Équations des fiches | Mode référence |
|---|---|---|
| Débit nominal du cœur | (8) | Bilan `ṁc = Pth/[h(Ts) − h(Te)]`. |
| Géométrie, hydraulique et pompes | (13) à (19) | Pression motrice, pertes de charge quadratiques, inertie des pompes et contribution de flottabilité. |
| Profil radial du crayon | (20) à (24) | Film convectif (Dittus-Boelter), conduction dans la gaine, jeu et pastille. |
| Nœud combustible | (25), (27) | Bilan thermique avec inertie UO₂/gaine et résistance dépendant du débit. Intégration implicite du combustible. |
| Nœud eau du cœur | (26) | État moyen Tm, capacité 82 MJ/K ; `Ts = 2·Tm − Te`. Bilan fondé sur la différence d'enthalpie entre sortie et entrée. |
| Nœuds de transport | (28) | Bilans d'enthalpie des plénums et des branches, avec masses nominales et chaleur massique locale. |
| Échange primaire-secondaire | (29) | Modèle efficacité–NTU à secondaire saturé, avec conductance dépendant du débit primaire. |

La fonction `pasPrimaireRef` calcule séparément les quatre boucles. Le cœur échange avec le fluide ; les plénums assurent le mélange des débits et les pompes apportent leur contribution thermique. En mode référence, les bilans des nœuds d'eau utilisent une intégration explicite, contrairement au transport amont implicite du modèle historique.

La fonction `crayon` restitue le profil radial moyen et un indicateur de point chaud (facteur `F_Q = 2,3`). Le rapport d'échauffement critique (REC) reste un indicateur pédagogique simplifié, non une corrélation validée de flux critique.

### 4.3. Pressuriseur

Le mode référence (`pasPressuriseurRef`) applique les bilans d'inventaire et d'énergie interne à volume fixe, avec inversion de l'équilibre liquide-vapeur. La variation de masse dans les nœuds primaires, calculée avec la masse volumique tabulée, représente la dilatation du fluide et le débit d'expansion (30). Le bilan tient compte des échanges avec le contrôle volumétrique, de l'aspersion et des chaufferettes.

Les bilans de masse et d'énergie (32)–(34) déterminent la pression et le volume liquide du pressuriseur. L'inversion numérique recherche la pression compatible avec le volume massique et l'énergie interne du mélange saturé. L'aspersion est interne au primaire et n'est pas comptée comme un apport de masse externe. Aucun terme polytropique transitoire supplémentaire n'est appliqué dans ce mode.

Le domaine retenu est celui d'un primaire monophasique liquide et d'un pressuriseur diphasique à l'équilibre. Le modèle historique conserve une formulation approchée des situations de vidange, de vapeur dans le primaire et de compression transitoire de la bulle.

### 4.4. Générateurs de vapeur, turbine et cycle secondaire (lot 3)

Le modèle de référence combine l'échange thermique primaire-secondaire avec un bilan diphasique de chaque GV, l'alimentation en eau et la conversion de l'énergie de la vapeur en puissance électrique.

| Sous-modèle | Formulation retenue |
|---|---|
| Échange thermique GV | Méthode efficacité–NTU : `Q = ṁ·cp·(Tin − Tsat)·[1 − exp(−UA/(ṁ·cp))]`, où cp est évalué à partir de l'enthalpie. UA est calibré au nominal et varie avec le débit primaire. |
| Inventaire secondaire | Intégration de la masse totale `Msec` et de l'énergie interne `Usec`, à volume fixe de 220 m³ par GV. |
| Équilibre secondaire | Inversion des propriétés de saturation, analogue aux équations (42)–(43) citées dans `thermo.js` ; calcul de la pression, de la température et du volume liquide. |
| Niveau GV | Volume liquide nominal de 73,5 m³ ; niveau affiché de 50 % au nominal. |
| Eau alimentaire (ARE) | Régulateur proportionnel-intégral sur le volume liquide relatif, avec anticipation du débit vapeur sortant et saturation de la commande. |
| Température alimentaire | Évolution vers une température d'équilibre dépendant du débit vapeur, avec une constante de temps de 120 s. Valeur nominale : 229,5 °C. |
| Admission turbine | Débit de vapeur proportionnel à l'ouverture des vannes et à la pression du collecteur. Régulation de charge avec vitesse d'évolution limitée de l'ouverture. |
| Puissance mécanique | Loi affine en débit vapeur relatif, avec contribution HP (35,3 %) et BP (64,7 %), cette dernière comportant une inertie de 3 s. |
| Alternateur et auxiliaires | Rendement alternateur de 98,8 % ; puissance nette calculée par déduction de 52 MW d'auxiliaires. |
| Condenseur et GCT | Représentation simplifiée de la chaleur rejetée et du contournement turbine ; auxiliaires non qualifiés hors fonctionnement normal. |

La puissance mécanique nominale utilisée par le modèle est de 1 398,8 MW. Elle conduit à une puissance électrique brute de 1 382,0 MWe et à une puissance nette de 1 330,0 MWe. Le cadran de puissance électrique affiche la valeur brute ; la valeur nette est disponible dans l'état interne (`s.Pnet`, `s.out.PeNet`). La chaleur rejetée au condenseur est une estimation globale, et non le résultat d'un modèle thermodynamique détaillé de tous les étages du cycle de Rankine.

## 5. Hypothèses et approximations des modèles

| Aspect | Référence | Historique |
|---|---|---|
| Boucles | Quatre boucles séparées ; représentation nodale et masses de référence. | Trois ou quatre boucles séparées. |
| Eau du cœur | Température moyenne intégrée, sortie reconstruite. | Température de sortie intégrée. |
| Propriétés du primaire | Bilans en enthalpie, cp local, tables à 155 bar. | cp moyen équivalent au nominal. |
| GV primaire | Efficacité–NTU. | Échange UA fondé sur la température primaire moyenne. |
| Pressuriseur | Équilibre diphasique, bilans de masse et d'énergie ; pas de correction polytropique. | Équilibre diphasique complété d'une correction transitoire relaxée. |
| GV secondaire | Inventaires liquide-vapeur à volume fixe. | Masse d'eau saturée et capacité thermique équivalente, incluant l'inertie du métal. |
| Turbine | Modèle HP/BP, alternateur et auxiliaires. | Puissance électrique liée au débit vapeur avec réponse du premier ordre. |
| Domaine | Fonctionnement normal seulement. | Scénarios pédagogiques et phénomènes accidentels simplifiés. |

Les modèles partagent la cinétique ponctuelle et le profil radial simplifié du combustible. Ils ne représentent ni la distribution spatiale complète de la puissance neutronique, ni les écoulements tridimensionnels, ni l'ensemble des phénomènes diphasiques hors équilibre. Certaines lois de commande et valeurs de calage sont des choix numériques ou pédagogiques et non des données qualifiées de centrale.

## 6. Protections et domaine d'application (`modele/surete.js`, `modele/moteur.js`)

Les automatismes de sauvegarde et les incidents appartiennent au modèle historique. Le mode référence conserve le contrôle simplifié de l'inventaire et de la concentration en bore, mais ne calcule pas les réponses accidentelles avec les modèles historiques de sauvegarde. Les décharges vapeur, l'alimentation de secours et les fuites ne sont pas intégrées dans ses bilans secondaires.

En mode référence, une sortie du domaine de fonctionnement normal ou de l'équilibre thermodynamique est signalée par `s.horsDomaine`. Le moteur cesse alors de faire évoluer l'état et l'interface met la simulation en pause. Les incidents prédéfinis ne sont pas déclenchables dans ce mode.

Les seuils du modèle historique sont regroupés principalement dans `REP.COMMUN` et utilisés par `surete.js` et `thermo.js`. Il s'agit de critères pédagogiques, et non de seuils de conduite à appliquer sur une installation réelle.

## 7. Contenu pédagogique (`ui/cours.js`, `ui/contenus.js`)

- **Mission 0 – Comprendre une centrale** : cours introductif d'environ 15 minutes, sans prérequis, en temps figé. Il présente la fission, la réaction en chaîne, les neutrons retardés, les contre-réactions, les grappes, le bore, la chaleur résiduelle, les circuits, le pressuriseur, les GV, la turbine et les barrières de confinement. Une seconde partie présente les commandes et les instruments.
- **Visite guidée** : découverte de l'écran avec mise en évidence des zones de l'interface.
- **Six missions** : prise en main, grappes, bore et xénon, démarrage, arrêt et chaleur résiduelle, étude pédagogique d'une rupture de tube de GV. Les commandes se débloquent progressivement.
- **Huit incidents historiques** : rupture de tube de GV, rupture de tuyauterie vapeur, soupape du pressuriseur bloquée ouverte, perte du réseau, îlotage, perte des pompes primaires, perte de l'eau alimentaire et dilution du bore.

Les cours et missions utilisent le modèle historique. Le mode libre de référence reste distinct de ce parcours pédagogique.

**Affichage simplifié.** Accessible depuis l'accueil, la barre supérieure ou les options. Il conserve les cadrans essentiels et les commandes utiles à la mission, masque les courbes et saute les explications portant sur des éléments cachés, sauf lorsqu'une étape impose leur conservation. Les fonctions `App.simplifier`, `App.cache` et `App.reveler`, le moteur `Guide` et les règles CSS `body.simple` gèrent ce comportement. Ce choix d'affichage n'affecte pas les équations physiques.

Les étapes de guidage sont décrites par des objets contenant notamment `cible`, `titre`, `texte`, `attend`, `afaire` et `fais`. Une explication fige généralement le temps ; une étape d'action attend la satisfaction d'une condition. Les définitions des missions et des incidents guidés sont regroupées dans `contenus.js`.

## 8. Vérifications et limites

### Vérifications numériques

Les six modules physiques ont été chargés directement sous Node.js. L'initialisation nominale et le maintien à pleine puissance pendant 60 secondes simulées, sans modification des commandes, ont été contrôlés pour les trois configurations suivantes (valeurs arrondies en fin d'essai) :

| Configuration | Puissance thermique relative | Entrée / sortie cœur (°C) | Pression primaire (bar) | Pression vapeur (bar) | Puissance électrique (MWe) |
|---|---:|---:|---:|---:|---:|
| Référence 1300 | 100 % | 292,8 / 328,4 | 155 | 64,5 | 1 382,0 |
| Historique 1300, milieu de cycle | 100 % | 292,8 / 328,4 | 155 | 64,5 | 1 300 |
| Historique 900, milieu de cycle | 100 % | 286 / 323 | 155 | 58 | 900 |

Le mode référence conserve également un volume d'eau secondaire de 73,5 m³ par GV et une puissance électrique nette de 1 330,0 MWe lors de cet essai. Les douze scripts JavaScript et la feuille de style incorporés dans le fichier autonome correspondent à ceux de la version modulaire.

Ces contrôles établissent la cohérence du point nominal testé ; ils ne constituent pas une validation des transitoires, des scénarios guidés ou de la stabilité numérique pour toutes les conditions. La navigation dans le navigateur et l'intégralité des missions et incidents n'ont pas fait l'objet d'un essai complet dans cette vérification.

### Limites d'utilisation

- Le simulateur est un **outil pédagogique**, et non un simulateur de conduite ou un code de sûreté qualifié. Aucune validation indépendante contre une centrale réelle ou un code de calcul de référence n'est établie par les fichiers fournis.
- Le modèle de référence s'applique exclusivement au domaine de fonctionnement normal retenu par le code. Les missions accidentelles historiques ne sont pas validées par les fiches v3.
- Les propriétés de l'eau primaire sont interpolées à pression fixe, y compris lorsque la pression calculée varie. Les tables ne couvrent pas tous les états thermodynamiques.
- Les bilans du pressuriseur et des GV reposent sur l'équilibre liquide-vapeur. Les états hors domaine ne peuvent pas être interprétés comme des prédictions physiques fiables.
- La modélisation de la turbine et du cycle secondaire ne comprend pas les transformations détaillées de chaque étage, les soutirages et tous les équipements du poste d'eau.
- Le REC, le profil de point chaud et les auxiliaires restent des représentations simplifiées. Il n'existe pas de calcul spatial complet de la puissance ou de la crise d'ébullition.
- Les références d'équations et de données sont celles identifiées dans les commentaires du code. Leur concordance ligne par ligne avec les fiches originales nécessite de disposer de ces documents.
