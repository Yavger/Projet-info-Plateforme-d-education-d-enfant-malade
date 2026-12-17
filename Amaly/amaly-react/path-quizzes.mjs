const quizzes = {
  observer: [
    ["Que fais-tu en premier ?", ["Tu choisis un exemple à observer.", "Tu inventes une conclusion.", "Tu recopies un titre."], 0],
    ["Quelle phrase décrit une observation ?", ["Ce dessin est sûrement très ancien.", "Je vois trois cercles bleus.", "Ce dessin est le plus beau."], 1],
    ["Combien de phrases le support te demande-t-il pour décrire ton exemple ?", ["Une.", "Trois.", "Deux."], 2],
    ["Quels détails choisir pour décrire un dessin ?", ["Le nombre de formes et leurs couleurs.", "Ton goûter préféré et l’heure.", "Le prénom du voisin et le jour."], 0],
    ["Que peux-tu faire si un détail t’échappe ?", ["Le deviner.", "Regarder de nouveau l’exemple.", "Changer le détail."], 1]
  ],
  expliquer: [
    ["Que veut dire « expliquer avec tes mots » ?", ["Copier chaque mot.", "Dire ce que tu as compris avec des mots que tu connais.", "Donner seulement le titre."], 1],
    ["Comment l’exercice te propose-t-il de commencer ta phrase ?", ["« Je préfère… »", "« À demain… »", "« J’ai compris que… »"], 2],
    ["Que peux-tu ajouter pour rendre ton idée plus claire ?", ["Un exemple lié à ton idée.", "Une phrase sans rapport.", "Un mot compliqué choisi au hasard."], 0],
    ["Comment expliquer « une figure a trois côtés » simplement ?", ["La figure est jolie.", "Je peux compter trois bords autour de cette forme.", "La figure a trois couleurs."], 1],
    ["Que faire après avoir rédigé ton explication ?", ["Changer tous les mots pour les rendre plus longs.", "Effacer les détails qui aident à comprendre.", "Relire pour vérifier que l’idée est claire."], 2]
  ],
  decouvrir: [
    ["Par quoi commences-tu pour découvrir un exemple ?", ["Par le décrire à partir de ce que tu observes.", "Par écrire sa conclusion.", "Par recopier un autre exemple."], 0],
    ["Quelle phrase dit ce qui est visible sur une image ?", ["Cette maison est la plus belle.", "Les habitants sont sûrement en vacances.", "Il y a deux fenêtres sur la façade."], 2],
    ["Après avoir observé ton exemple, comment présentes-tu ton idée ?", ["En recopiant tout le support.", "En l’expliquant avec tes mots.", "En donnant un autre sujet."], 1],
    ["Quelle phrase explique simplement pourquoi cette forme est un triangle ?", ["Elle a trois côtés.", "Je préfère sa couleur.", "Elle est placée au milieu."], 0],
    ["Qu’est-ce qui peut aider quelqu’un à comprendre ton explication ?", ["Un titre sans phrase.", "Un détail précis de ton exemple.", "Un mot qui ne parle pas du sujet."], 1]
  ],
  appliquer: [
    ["Quel exemple choisis-tu pour t’entraîner ?", ["Le même exemple, recopié.", "Un nouvel exemple dans la même matière.", "Un exemple sans rapport."], 1],
    ["Que fais-tu avec ce nouvel exemple ?", ["Tu changes de sujet.", "Tu notes seulement le titre.", "Tu y appliques une idée déjà apprise."], 2],
    ["Tu as compté les côtés d’un triangle. Quelle méthode peux-tu reprendre avec un carré ?", ["Compter ses côtés.", "Dire qu’il a aussi trois côtés.", "Compter ses couleurs."], 0],
    ["Quelle question aide à comparer deux exemples ?", ["Lequel est arrivé en premier ?", "Qu’est-ce qui est pareil et qu’est-ce qui change ?", "Quel exemple a le titre le plus long ?"], 1],
    ["Comment vérifier que ta méthode fonctionne dans le nouvel exemple ?", ["En recopiant l’ancien résultat.", "En comparant seulement les titres.", "En essayant la méthode et en vérifiant le résultat."], 2]
  ],
  pratiquer: [
    ["Pourquoi travailler sur un exemple différent ?", ["Pour voir si tu peux réutiliser ce que tu as appris.", "Pour apprendre uniquement son nom.", "Pour éviter de faire l’exercice."], 0],
    ["Deux dessins ont des formes différentes. Que peux-tu faire dans les deux dessins ?", ["Dire que toutes les formes sont identiques.", "Repérer et décrire les formes.", "Réutiliser les couleurs du premier sans regarder."], 1],
    ["Quelle phrase compare vraiment deux exemples ?", ["J’ai ouvert le deuxième exemple.", "Mon premier exemple est ici.", "Les deux formes ont des côtés droits et leur nombre de côtés change."], 2],
    ["Tu as utilisé une règle pour mesurer un trait. Que peux-tu réutiliser avec un trait plus long ?", ["La méthode de mesure.", "La longueur du premier trait.", "Le dessin du premier trait."], 0],
    ["Que dois-tu pouvoir dire à la fin de l’exercice ?", ["Le numéro de la page seulement.", "Quelle idée tu as réutilisée et comment.", "Ce que tu feras demain."], 1]
  ]
};

export function exampleQuiz(stepId) {
  return quizzes[stepId].map(([question, options, answer]) => ({ question, options, answer }));
}

export function quizScore(questions, answers) {
  if (!Array.isArray(answers) || answers.length !== questions.length ||
      !questions.every(({ options }, index) => Number.isInteger(answers[index]) &&
        answers[index] >= 0 && answers[index] < options.length)) return null;
  // Le calcul en centièmes évite les erreurs d’arrondi au seuil de validation.
  let earned = 0, total = 0;
  questions.forEach(({ answer, points = 1 }, index) => {
    const units = Math.round(points * 100);
    total += units;
    if (answers[index] === answer) earned += units;
  });
  return total ? 20 * earned / total : null;
}
