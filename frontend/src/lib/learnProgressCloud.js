const lessonColumns = "lesson_key,completed,best_score,attempts,last_score,updated_at";
const openedColumns = "lesson_key,updated_at";

function newest(local, cloud) {
  if (!local || !cloud) return local ?? cloud;
  const localTime = Date.parse(local.updated_at);
  const cloudTime = Date.parse(cloud.updated_at);
  return cloudTime > localTime ? cloud : local;
}

export function mergeProgress(local, cloud) {
  const lessons = { ...local.lessons };
  for (const [key, remote] of Object.entries(cloud.lessons)) {
    const cached = lessons[key];
    const latest = newest(cached, remote);
    lessons[key] = {
      completed: Boolean(cached?.completed || remote.completed),
      bestScore: Math.max(cached?.bestScore ?? 0, remote.bestScore),
      attempts: Math.max(cached?.attempts ?? 0, remote.attempts),
      lastScore: latest.lastScore,
      updated_at: latest.updated_at ?? remote.updated_at ?? cached?.updated_at,
    };
  }
  const opened = newest(local.lastOpened, cloud.lastOpened);
  const lastOpened = opened && { ...opened, updated_at: opened.updated_at ?? cloud.lastOpened?.updated_at };
  return { lessons, lastOpened: lastOpened ?? null };
}

function fromLessons(rows) {
  return Object.fromEntries(rows.map(row => [row.lesson_key, {
    completed: row.completed, bestScore: row.best_score, attempts: row.attempts,
    lastScore: row.last_score, updated_at: row.updated_at,
  }]));
}

function fromOpened(row) {
  if (!row) return null;
  const [courseId, lessonId] = row.lesson_key.split("/");
  return { courseId, lessonId, updated_at: row.updated_at };
}

async function database(client) {
  if (globalThis.navigator?.onLine === false) throw new Error("offline");
  return client ?? (await import("./supabase.js")).supabase;
}

function data(result) {
  if (result.error) throw result.error;
  return result.data;
}

export async function pullProgress(userId, client) {
  const db = await database(client);
  const [lessons, opened] = await Promise.all([
    db.from("learning_progress").select(lessonColumns).eq("user_id", userId),
    db.from("learning_last_opened").select(openedColumns).eq("user_id", userId).maybeSingle(),
  ]);
  return { lessons: fromLessons(data(lessons)), lastOpened: fromOpened(data(opened)) };
}

export async function pushLessons(userId, changedLessons, client) {
  const rows = Object.entries(changedLessons).map(([key, lesson]) => ({
    user_id: userId, lesson_key: key, completed: lesson.completed,
    best_score: lesson.bestScore, attempts: lesson.attempts, last_score: lesson.lastScore,
    updated_at: lesson.updated_at ?? new Date().toISOString(),
  }));
  if (!rows.length) return {};
  const db = await database(client);
  return fromLessons(data(await db.from("learning_progress")
    .upsert(rows, { onConflict: "user_id,lesson_key" }).select(lessonColumns)));
}

export async function pushLastOpened(userId, key, updatedAt = new Date().toISOString(), client) {
  const db = await database(client);
  return fromOpened(data(await db.from("learning_last_opened").upsert({
    user_id: userId, lesson_key: key, updated_at: updatedAt,
  }, { onConflict: "user_id" }).select(openedColumns).single()));
}
