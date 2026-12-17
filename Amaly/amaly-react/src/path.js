export const quizThresholds = { lesson: 6, chapter: 9 };
export function stepsFor(curriculum) {
  return curriculum.flatMap(chapter => [
    ...chapter.lessons.map(lesson => ({ ...lesson, kind: "lesson", field: "completedLessons" })),
    { id: chapter.id, title: chapter.title, kind: "chapter", field: "completedChapters" }
  ]);
}

export function pathStepStates(tracking = {}, curriculum = []) {
  const lessonsDone = new Set(Array.isArray(tracking.completedLessons) ? tracking.completedLessons : []);
  const chaptersDone = new Set(Array.isArray(tracking.completedChapters) ? tracking.completedChapters : []);
  const states = {};
  let chapterOpen = true;
  for (const chapter of curriculum) {
    if (!chapter.lessons.length) {
      states[chapter.id] = chapterOpen ? "current" : "locked";
      continue;
    }
    const firstIncomplete = chapter.lessons.find(lesson => !lessonsDone.has(lesson.id));
    // Les étapes ordonnent les cours. Seul le premier cours non validé est accessible.
    let unlocked = chapterOpen;
    for (const lesson of chapter.lessons) {
      const done = lessonsDone.has(lesson.id);
      states[lesson.id] = !unlocked ? "locked" : done ? "done" : "current";
      if (!done) unlocked = false;
    }
    states[chapter.id] = !chapterOpen || firstIncomplete ? "locked"
      : chaptersDone.has(chapter.id) ? "done" : "current";
    chapterOpen = states[chapter.id] === "done";
  }
  return states;
}

export function chapterEvaluations(chapters) {
  return chapters.filter(chapter => chapter.hasQuiz && chapter.lessons.length > 0);
}
