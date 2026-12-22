# Simulateur REP 1300 — V4, moteur commun

Projet Procom, IMT Atlantique. Version issue du code V3 fourni et des quatre fiches d'équations. **Outil pédagogique de simulation en fonctionnement normal, pas un simulateur de conduite ni une étude de sûreté.**

## Utilisation
- Ouvrir `Simulateur_REP1300_V4.html` dans un navigateur moderne, sans installation ni serveur.
- Pour modifier le code : ouvrir le dossier `simulateur-rep` et éditer les fichiers JavaScript/CSS/HTML. Ouvrir `simulateur-rep/index.html` pour la version multi-fichiers.
- Pour reconstruire le HTML autonome : lancer `node build.js` (Node.js, aucune dépendance externe).
- Pour exécuter les vérifications numériques : `node tests/verification.js`. Résultats de l'exécution effectuée : `RESULTATS_TESTS.txt`.

## Changements
- Un seul moteur physique : REP 1300, cycle de référence des fiches V3 ; aucun basculement historique depuis les missions, aucune option 900 MWe ou autre cycle.
- Conservés : synoptique, cours de découverte, courbes, bilan de réactivité, diagramme pression-température, profil du crayon, interface simplifiée et mode libre.
- Cadrans distincts pour le flux neutronique normalisé, la puissance thermique totale, la puissance électrique brute et nette.
- Trois missions recalées sur les résultats calculés : charge, réactivité, bore/xénon. Les objectifs ont été vérifiés avec le moteur JavaScript, pas avec un navigateur.
- Les commandes et les cas qui nécessitent un modèle non validé ont été désactivés ; démarrage, arrêt complet et accidents restent des thèmes documentaires. Le modèle arrête le calcul hors domaine au lieu d'extrapoler ou de basculer vers l'ancien moteur.

Le navigateur local n'a pas pu démarrer lors des essais : l'apparence et les interactions complètes restent à vérifier sur un vrai navigateur. Les fichiers JavaScript ont passé les contrôles de syntaxe et les tests numériques inclus. Les scripts Python associés aux fiches ne sont pas inclus dans les archives d'origine ; les cas de validation dynamiques exhaustifs des fiches ne sont pas reproduits ici. Les tests de la V4 ne constituent pas une validation industrielle.

Voir MODELES.md pour la correspondance avec les fiches et les hypothèses restantes.
