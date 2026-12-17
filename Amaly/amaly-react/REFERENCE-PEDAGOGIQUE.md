# Repères pédagogiques — AMALY

Référence consultée : ministère marocain de l’Éducation nationale, Direction des curricula, curriculum du primaire, juillet 2021 (copie du document ministériel hébergée sur un site tiers) :
https://www.profeps.ma/documents/op/op-primaire-2021.pdf

Le document présente les progressions de la 1re à la 6e année : arabe, amazighe, français, mathématiques, éveil scientifique, éducation islamique, artistique et physique. Les sciences sociales apparaissent à partir de la 4e année. Les compétences de vie constituent un domaine transversal. L’année s’organise en deux semestres et six unités.

## Traduction dans la maquette

- Exemple d’affectation : CE2 / 3e année primaire, semestre 1, unités 1 à 3.
- Une grille de matières pour chacune des six années dans src/curriculum.js ; les sciences sociales sont réservées aux années 4 à 6.
- Les cartes sont des emplacements de matières, pas des leçons officielles : aucun titre de leçon, PDF, vidéo ou exercice n’est prérempli.
- Le futur professeur créera plusieurs cours dans chaque matière/unité et attribuera son programme. Les unités du prototype servent à explorer la structure ; elles ne prescrivent pas un découpage uniforme de toutes les disciplines.
- L’offre d’amazighe, l’organisation des domaines transversaux et les progressions détaillées sont à confirmer avec l’établissement et ses enseignants.

## Limites

Ce document de 2021 n’est pas une base de données importable ni une preuve de validation ministérielle. Les éventuelles révisions ultérieures et les manuels retenus doivent être vérifiés avant de publier des programmes. La correspondance CE2 / 3e année est utilisée comme libellé de maquette ; la référence locale retenue est la 3e année primaire.

## Fonctionnement local

Cette étape est uniquement une interface React. L’affectation est définie dans le code ; masquer le choix de niveau n’est pas un contrôle d’autorisation serveur. Les rôles professeur, parent et administrateur, la publication des cours, les téléversements et les quiz IA restent à implémenter ultérieurement.

Fichiers : src/courses.jsx (interface et illustrations), src/curriculum.js (structure et affectation), src/style.css (style), src/App.jsx (navigation), src/components.jsx (profil), src/pages.jsx (raccourci accueil).
