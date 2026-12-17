# AMALY · Démonstration pour les encadrants

AMALY aide les élèves à poursuivre leur scolarité pendant leurs soins. Cette édition locale permet de suivre le même parcours depuis quatre espaces, du cours publié par le professeur jusqu’au bulletin consulté par le parent.

**Pour commencer, ouvrez [IDENTIFIANTS.txt](./IDENTIFIANTS.txt) et double-cliquez sur `Lancer-AMALY.cmd`.** L’interface est déjà compilée. Les cours et les évaluations fonctionnent sans connexion Internet, sans clé IA et sans commande npm.

## Première ouverture sous Windows

1. Si nécessaire, installez [Node.js 26 LTS pour Windows](https://nodejs.org/fr/download) avec les options par défaut. Consultez [REQUIREMENTS.txt](./REQUIREMENTS.txt) en cas de doute.
2. Faites un clic droit sur le ZIP et choisissez **Extraire tout**. Placez le dossier complet dans Documents. Si vous avez téléchargé le dépôt entier, ouvrez **Amaly**.
3. Double-cliquez sur **Lancer-AMALY.cmd** et gardez la fenêtre ouverte. Le navigateur s’ouvre automatiquement. Si besoin, recopiez l’adresse affichée dans la fenêtre.
4. Saisissez les deux valeurs du rôle choisi dans **IDENTIFIANTS.txt**. Les comptes sont prêts dès la première ouverture.

Pour changer de rôle, utilisez le bouton de déconnexion en haut à droite. Pour arrêter AMALY, fermez la fenêtre du lanceur. Relancez le même fichier pour retrouver vos essais.

## Parcours de visite

| Rôle | Où aller | Ce que vous pouvez vérifier |
| --- | --- | --- |
| Professeur | **Cours** puis **Évaluations** | Choisissez CE7 et Mathématiques. Parcourez les chapitres Fractions et Géométrie, les supports et les QCM déjà publiés. |
| Élève | **Mes cours → Mathématiques → Fractions** | Ouvrez le premier cours, consultez le PDF puis passez le quiz. Chaque quiz réussi débloque la suite. |
| Parent | **Progrès** puis **Notes et bulletin** | Filtrez les progrès par matière et par semaine. Consultez le bulletin du même élève. |
| Administrateur | **Comptes**, **Niveaux**, **Matières** et **Bulletins** | Vérifiez les rattachements, les seuils et le suivi individuel. |

**Pour voir une note apparaître**, validez les trois quiz de cours du chapitre Fractions, puis son évaluation finale. Les quiz de cours débloquent la suite sans entrer dans la moyenne. Le bulletin est donc vide au départ. En cas d’échec, les règles de reprise et les délais de la plateforme restent actifs. Pour une visite rapide, le professeur peut consulter les évaluations sans terminer le parcours élève.

## Contenu fourni

- CE7, CE6, CE5 et CE8. Le compte élève et les cours de démonstration sont en **CE7**.
- Mathématiques et français, avec 3 chapitres, 6 cours, 6 quiz de cours et 2 évaluations de mathématiques. Les 8 QCM totalisent 56 questions.
- 6 supports PDF, une vidéo sur les triangles et 18 livres à découvrir dans **Bibliothèque**.
- Trois fonctions IA configurables. Suivez [NOTICE-IA.txt](./NOTICE-IA.txt) pour les activer avec OpenRouter.

## Essais et confidentialité

Chaque copie crée son propre dossier `amaly-local-data` au premier démarrage. Il conserve les essais et les clés éventuelles sur ce PC. Utilisez des données fictives. Les accès de démonstration sont partagés et réservés à un usage local.

Pour repartir de zéro, fermez AMALY et extrayez le ZIP initial dans un **nouveau dossier vide**. Pour transmettre la démo, envoyez le ZIP d’origine, sans les données de vos essais.

## Pour les développeurs

Les sources React et le serveur Node.js sont dans `amaly-react`. Le serveur local distribue uniquement l’interface compilée de `site` et les routes de l’application. Les contenus initiaux sont dans `contenu`. L’initialisation vérifie les supports et ne remplace pas les essais existants.

Pour modifier l’interface, exécutez `npm ci`, puis `npm run dev` dans `amaly-react`. Après modification, exécutez `npm run build` pour actualiser les fichiers utilisés par le lanceur. Pour lancer la suite de tests, utilisez `node --test *.test.mjs`.
