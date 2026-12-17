// Structure de référence, pas un catalogue de leçons validé.
// Voir REFERENCE-PEDAGOGIQUE.md. Les contenus seront publiés par le professeur.
export const assignment = ({
  role: "Élève", level: "CE2 · 3e année primaire", grade: 3, semester: 1,
  schoolYear: "2026–2027"
});

export const subjects = [
  { id: "math", name: "Mathématiques", symbol: "½", color: "#ffdf79", accent: "#b59ae6", art: "math" },
  { id: "arabic", name: "Arabe", symbol: "ض", color: "#c8ebda", accent: "#ffcf93", art: "book" },
  { id: "french", name: "Français", symbol: "Aa", color: "#e4d7fa", accent: "#ffdf79", art: "book" },
  { id: "science", name: "Éveil scientifique", symbol: "✧", color: "#cde8f2", accent: "#a9d9b5", art: "plant" },
  { id: "amazigh", name: "Amazighe", symbol: "ⵣ", color: "#ffe2c7", accent: "#c8ebda", art: "book" },
  { id: "islamic", name: "Éducation islamique", symbol: "☆", color: "#d7e8c3", accent: "#ffdf79", art: "lantern" },
  { id: "arts", name: "Éducation artistique", symbol: "✳", color: "#f4d4df", accent: "#b59ae6", art: "palette" },
  { id: "sport", name: "Éducation physique", symbol: "↗", color: "#ffdf79", accent: "#c8ebda", art: "ball" },
  { id: "life", name: "Compétences de vie", symbol: "♡", color: "#e4d7fa", accent: "#f4bba5", art: "heart" },
  { id: "social", name: "Histoire, géographie et éducation civique", symbol: "◎", color: "#c8ebda", accent: "#ffdf79", art: "book" }
];

// Les compétences de vie sont un domaine transversal ; sa mise en œuvre,
// comme l'offre de langues, doit être confirmée par l'établissement.
export const primaryGrades = [1, 2, 3, 4, 5, 6].map(year => ({
  year, label: `${year}${year === 1 ? "re" : "e"} année primaire`,
  subjectIds: subjects.filter(subject => subject.id !== "social" || year >= 4).map(subject => subject.id)
}));
export const studentSubjects = subjects.filter(subject => primaryGrades.find(grade => grade.year === assignment.grade).subjectIds.includes(subject.id));

// Aucun cours ni fichier n'est créé : les cartes sont des emplacements de maquette.
export const publishedCourses = [];

const defaults = [...studentSubjects];
export function setSchool(data){
 assignment.level=data?.level||"CE2 · 3e année primaire";
 studentSubjects.splice(0,studentSubjects.length,...(data?.subjects||defaults));
}
