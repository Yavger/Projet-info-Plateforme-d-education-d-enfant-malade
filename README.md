# Amaly · Projet info

**Plateforme éducative pour les enfants malades**

Amaly permet aux élèves de poursuivre leur scolarité à leur rythme pendant leurs soins. Cette démonstration locale réunit quatre espaces reliés entre eux pour découvrir le parcours d’un élève, de la publication d’un cours à la consultation du bulletin.

## Documents du projet

- [Présentation d’Amaly](./Documents/Projet%20Info%20AMALY.pptx) · PowerPoint, 32 diapositives
- [Rapport du projet informatique](./Documents/0001.pdf) · PDF, 20 pages
- [Procès-verbal de réception définitive](./Documents/CamScanner%2017-12-2026%2022.29.pdf) · PDF, 1 page

## Lancer la démonstration sous Windows

1. Installez [Node.js 26 LTS](https://nodejs.org/fr/download) si nécessaire.
2. [Téléchargez le ZIP du projet](https://github.com/Yavger/Projet-info-Plateforme-d-education-d-enfant-malade/archive/refs/heads/main.zip), puis choisissez **Extraire tout**.
3. Ouvrez le dossier [Amaly](./Amaly/) et double-cliquez sur **Lancer-AMALY.cmd**. Gardez la fenêtre ouverte pendant la visite.
4. Choisissez un rôle dans [IDENTIFIANTS.txt](./Amaly/IDENTIFIANTS.txt), puis connectez-vous dans le navigateur.

Les cours, les quiz, les évaluations et la bibliothèque fonctionnent hors ligne dès que Node.js est installé. Aucune commande npm n’est nécessaire pour la visite.

| Guide | Contenu |
| --- | --- |
| [Parcours de démonstration](./Amaly/README.md) | Visiter les espaces professeur, élève, parent et administrateur |
| [Prérequis](./Amaly/REQUIREMENTS.txt) | Installer Node.js et résoudre les problèmes de lancement |
| [Intelligence artificielle](./Amaly/NOTICE-IA.txt) | Configurer les clés OpenRouter facultatives sur votre PC |

**Démonstration locale uniquement.** Les identifiants de test sont publics. Employez des données fictives et ne publiez jamais le dossier `amaly-local-data` créé sur votre ordinateur.
