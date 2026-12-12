const storageKey = (userId) => `codetoon-learn-${userId}`;

export const PASS_SCORE = 3;

export function loadLearnProgress(userId) {
  try {
    const progress = JSON.parse(localStorage.getItem(storageKey(userId)));
    const previouslyCompleted = Object.entries(progress?.completed ?? {})
      .filter(([, completed]) => completed === true)
      .map(([id]) => [id, { completed: true, bestScore: 0, attempts: 0, lastScore: 0 }]);

    return {
      lessons: { ...Object.fromEntries(previouslyCompleted), ...progress?.lessons },
      lastOpened: progress?.lastOpened ?? null,
    };
  } catch {
    return { lessons: {}, lastOpened: null };
  }
}

export function recordQuizScore(progress, lessonKey, score) {
  const previous = progress.lessons[lessonKey];
  return {
    ...progress,
    lessons: {
      ...progress.lessons,
      [lessonKey]: {
        completed: previous?.completed === true || score >= PASS_SCORE,
        bestScore: Math.max(previous?.bestScore ?? 0, score),
        attempts: (previous?.attempts ?? 0) + 1,
        lastScore: score,
      },
    },
  };
}

export function markLessonComplete(progress, lessonKey) {
  const lesson = progress.lessons[lessonKey] ?? { bestScore: 0, attempts: 0, lastScore: 0 };
  return {
    ...progress,
    lessons: { ...progress.lessons, [lessonKey]: { ...lesson, completed: true } },
  };
}

export function saveLearnProgress(userId, progress) {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify(progress));
  } catch {
    // The lesson remains usable when local storage is unavailable.
  }
}
