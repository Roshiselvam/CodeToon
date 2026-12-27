import { loadLearnProgress, saveLearnProgress, markLessonComplete, recordQuizScore } from "./learnProgress.js";
import { mergeProgress, pullProgress, pushLastOpened, pushLessons } from "./learnProgressCloud.js";

let reportedUnavailable = false;

function nextTime(previous) {
  return new Date(Math.max(Date.now(), (Date.parse(previous) || 0) + 1)).toISOString();
}

function sameTime(a, b) {
  return a === b || Date.parse(a) === Date.parse(b);
}

function sameLesson(a, b) {
  return b && a.completed === b.completed && a.bestScore === b.bestScore &&
    a.attempts === b.attempts && a.lastScore === b.lastScore && sameTime(a.updated_at, b.updated_at);
}

// One store per signed-in session. Its debounce survives navigation away from a lesson.
export function createLearnSync(userId, client) {
  let snapshot = { progress: loadLearnProgress(userId), status: "pending" };
  let generation = 0;
  let timer;
  let running;
  const listeners = new Set();

  function publish(progress, status) {
    if (progress !== snapshot.progress) saveLearnProgress(userId, progress);
    snapshot = { progress, status };
    for (const listener of listeners) listener();
  }

  function unavailable() {
    publish(snapshot.progress, "local");
    if (!reportedUnavailable) {
      reportedUnavailable = true;
      console.info("Learning progress is saved on this device only.");
    }
  }

  async function reconcile(version) {
    try {
      const cloud = await pullProgress(userId, client);
      if (version !== generation) return;
      const merged = mergeProgress(snapshot.progress, cloud);
      publish(merged, snapshot.status === "local" ? "local" : "pending");
      if (timer) return; // A recent edit still has time left on its debounce.
      const changes = Object.fromEntries(Object.entries(merged.lessons)
        .filter(([key, lesson]) => !sameLesson(lesson, cloud.lessons[key])));
      const opened = merged.lastOpened;
      const remote = cloud.lastOpened;
      const changedOpened = opened && (!remote || opened.courseId !== remote.courseId ||
        opened.lessonId !== remote.lessonId || !sameTime(opened.updated_at, remote.updated_at));
      const [lessons, lastOpened] = await Promise.all([
        pushLessons(userId, changes, client),
        changedOpened ? pushLastOpened(userId, opened.courseId + "/" + opened.lessonId, opened.updated_at, client) : null,
      ]);
      if (version !== generation) return;
      // The server may have merged a concurrent write under its row lock.
      publish(mergeProgress(snapshot.progress, { lessons, lastOpened }), timer ? "pending" : "synced");
    } catch {
      if (version === generation) unavailable();
    }
  }

  function refresh() {
    if (!running) {
      const version = generation;
      running = reconcile(version).finally(() => {
        if (version === generation) running = undefined;
      });
    }
    return running;
  }

  function edit(progress) {
    publish(progress, navigator.onLine === false || snapshot.status === "local" ? "local" : "pending");
    clearTimeout(timer);
    const version = generation;
    timer = setTimeout(async () => {
      // Recheck after an earlier pull or push finishes.
      await running;
      if (version !== generation || timer !== scheduled) return;
      timer = undefined;
      await refresh();
    }, 800);
    const scheduled = timer;
  }

  function changeLesson(key, update) {
    const progress = update(snapshot.progress);
    progress.lessons[key].updated_at = nextTime(snapshot.progress.lessons[key]?.updated_at);
    edit(progress);
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    refresh,
    start() {
      refresh();
      window.addEventListener("online", refresh);
      window.addEventListener("offline", unavailable);
      function storageChanged(event) {
        if (event.key !== "codetoon-learn-" + userId) return;
        const merged = mergeProgress(snapshot.progress, loadLearnProgress(userId));
        if (JSON.stringify(merged) !== JSON.stringify(snapshot.progress)) publish(merged, "pending");
        refresh();
      }
      window.addEventListener("storage", storageChanged);
      return () => {
        generation++;
        clearTimeout(timer);
        timer = running = undefined;
        window.removeEventListener("online", refresh);
        window.removeEventListener("offline", unavailable);
        window.removeEventListener("storage", storageChanged);
      };
    },
    score(key, score) {
      changeLesson(key, progress => recordQuizScore(progress, key, score));
    },
    complete(key) {
      changeLesson(key, progress => markLessonComplete(progress, key));
    },
    open(courseId, lessonId) {
      const updated_at = nextTime(snapshot.progress.lastOpened?.updated_at);
      edit({ ...snapshot.progress, lastOpened: { courseId, lessonId, updated_at } });
    },
  };
}
