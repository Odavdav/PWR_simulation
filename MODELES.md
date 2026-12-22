# Notice physique — modèle unique (V4 du simulateur)

Les fiches de référence sont la neutronique V3, la thermohydraulique REP 1300 V3, le modèle couplé V3 et le lot GV/turbine V2. La V4 est une refactorisation du simulateur ; les fiches restent inchangées.

| Fichier | Correspondance / rôle |
|---|---|
| `modele/params.js` | Jeu des paramètres du REP 1300, 6 groupes retardés, 23 groupes résiduels, paramètres de la turbine. `COMMUN` est un alias de `REFERENCE`, non un deuxième modèle. |
| `modele/eau.js` | Interpolation des propriétés de l'eau liquide à 155 bar et des propriétés de saturation ; enthalpie de l'eau alimentaire approchée et recalée au nominal. |
| `modele/neutronique.js` | Cinétique (1–7), loi des barres (B3–B4), réactivité (35), xénon/iode, dépôt thermique et 23 groupes (36). Euler implicite pour les précurseurs et la population neutronique. |
| `modele/thermo.js` | Hydraulique quasi statique, bilans du combustible et des nœuds en enthalpie (4.1–4.13), pressuriseur par inventaires et équilibre de saturation (4.14–4.17), échange ε-NTU, bilan secondaire (37–46), admission/contournement et modèle HP/BP, alternateur (47–54). |
| `modele/surete.js` | Mélange homogène du bore (4.18), appoint RCV simplifié, arrêt du calcul hors domaine. Aucun calcul de conduite accidentelle. |
| `modele/moteur.js` | Assemblage séquentiel des modules, pas ≤ 0,1 s. Initialisation au nominal ; aucune sélection d'un autre modèle. |
| `ui/` | Affichage et progression pédagogique, aucun moteur physique concurrent. |

## Adaptations et limites
- Les coefficients de réactivité sont des approximations au voisinage du nominal. Les fenêtres des curseurs ont été limitées par choix pédagogique, pour éviter de présenter des extrapolations comme des résultats fiables. Elles ne sont pas des limites d'exploitation d'une vraie tranche.
- Les quatre boucles sont calculées séparément. La géométrie, le débit et les propriétés de l'eau sont calibrés/interpolés ; la légère différence de débit nominal avec les fiches est conservée (environ 0,1 %).
- Le bilan thermique comporte une intégration semi-implicite du combustible, pas exactement la formulation numérique explicite proposée dans les fiches. Le pas est borné. Les équations et paramètres de la référence V3 en fonctionnement normal ont été conservés autant que possible.
- Le programme de température est informatif ; aucun automate de pilotage des grappes non décrit par les fiches n'est utilisé. La turbine utilise le mode régulateur de charge et la loi de Willans. Le GCT-condenseur est représenté en fonctionnement normal ; les décharges atmosphériques et soupapes ne sont pas calculées.
- Le profil radial est pédagogique ; l'ancien indicateur empirique de crise d'ébullition a été retiré du calcul de référence. Ni la sûreté d'un crayon ni les marges industrielles ne sont déduites de ce profil.
- Démarrage sous source, arrêt complet, accidents, protections/systèmes de sauvegarde et autres états hors fonctionnement normal : non simulés et non qualifiés. Les contenus les décrivent sans scénarios calculés.
- Les vérifications disponibles couvrent le nominal pendant 300 s, les paramètres, les objectifs des missions V4 et le refus des modes non couverts. Les tests Python de toutes les fiches, la qualification des transitoires et la vérification visuelle restent à réaliser.
