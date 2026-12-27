import assert from "node:assert/strict";
import { mergeProgress, pullProgress, pushLessons, pushLastOpened } from "../src/lib/learnProgressCloud.js";
import { createLearnSync } from "../src/lib/learnProgressSync.js";
import { loadLearnProgress } from "../src/lib/learnProgress.js";

const early = "2026-01-01T00:00:00.000Z";
const late = "2026-01-02T00:00:00.000Z";
const key = "python/introduction";
const second = "java/introduction";
const oldLesson = { completed: true, bestScore: 5, attempts: 4, lastScore: 5, updated_at: early };
const newLesson = { completed: false, bestScore: 2, attempts: 2, lastScore: 1, updated_at: late };
const firstOpened = { courseId: "python", lessonId: "introduction", updated_at: early };
const nextOpened = { courseId: "java", lessonId: "introduction", updated_at: late };
const local = { lessons: { [key]: oldLesson }, lastOpened: firstOpened };
const remote = { lessons: { [key]: newLesson, [second]: newLesson }, lastOpened: nextOpened };
const merged = mergeProgress(local, remote);
assert.deepEqual(merged.lessons[key], { ...oldLesson, lastScore: 1, updated_at: late });
assert.deepEqual(merged.lessons[second], newLesson);
assert.deepEqual(merged.lastOpened, nextOpened);
assert.deepEqual(mergeProgress(remote, local), merged);
assert.equal(oldLesson.lastScore, 5);
const legacy = {
  lessons: { [key]: { ...oldLesson, updated_at: undefined } },
  lastOpened: { courseId: "python", lessonId: "introduction" },
};
assert.equal(mergeProgress(legacy, remote).lessons[key].lastScore, 5);
assert.equal(mergeProgress(legacy, remote).lastOpened.courseId, "python");

function fakeDatabase() {
  const tables = { learning_progress: [], learning_last_opened: [] };
  const writes = [];
  const db = {
    writes,
    from(table) {
      if (db.offline) throw new TypeError("Failed to fetch");
      const result = data => ({ data, error: db.error });
      return {
        select() {
          return { eq(column, id) {
            assert.equal(column, "user_id");
            const rows = tables[table].filter(row => row.user_id === id);
            return { ...result(rows), maybeSingle: () => result(rows[0] ?? null) };
          } };
        },
        upsert(input, { onConflict }) {
          const rows = Array.isArray(input) ? input : [input];
          if (!db.error) {
            writes.push({ table, rows });
            for (const row of rows) {
              const index = tables[table].findIndex(existing =>
                onConflict.split(",").every(column => existing[column] === row[column]));
              if (index < 0) tables[table].push(row);
              else tables[table][index] = row;
            }
          }
          return { select: () => ({ ...result(rows), single: () => result(rows[0]) }) };
        },
      };
    },
  };
  return db;
}

const db = fakeDatabase();
assert.deepEqual(await pullProgress("u", db), { lessons: {}, lastOpened: null });
await pushLessons("u", local.lessons, db);
await pushLastOpened("u", key, early, db);
assert.deepEqual(await pullProgress("u", db), local);
assert.deepEqual(await pullProgress("other", db), { lessons: {}, lastOpened: null });

const cache = new Map();
globalThis.localStorage = {
  getItem: k => cache.get(k) ?? null,
  setItem: (k, v) => cache.set(k, v),
};
globalThis.window = new EventTarget();
const store = createLearnSync("u", db);
const stop = store.start();
await store.refresh();
assert.equal(store.getSnapshot().status, "synced");
store.score(key, 2);
store.score(key, 3);
store.open("java", "introduction");
assert.equal(loadLearnProgress("u").lessons[key].attempts, 6);
assert.equal(loadLearnProgress("u").lastOpened.courseId, "java");
assert.equal(db.writes.length, 2);
await new Promise(resolve => setTimeout(resolve, 850));
const saved = await pullProgress("u", db);
assert.equal(saved.lessons[key].bestScore, 5);
assert.equal(saved.lessons[key].attempts, 6);
assert.equal(saved.lessons[key].lastScore, 3);
assert.equal(saved.lastOpened.courseId, "java");
assert.equal(db.writes.length, 4);
assert.deepEqual(db.writes[2].rows.map(row => row.lesson_key), [key]);
await store.refresh();
assert.equal(db.writes.length, 4, "identical rows are not pushed again");

const messages = [];
const originalInfo = console.info;
console.info = message => messages.push(message);
try {
  for (const code of ["42P01", "PGRST205"]) {
    db.error = { code };
    await assert.rejects(pullProgress("u", db), error => error.code === code);
    await assert.rejects(pushLessons("u", local.lessons, db), error => error.code === code);
    await store.refresh();
    assert.equal(store.getSnapshot().status, "local");
  }
  db.error = null;
  db.offline = true;
  store.complete(second);
  await store.refresh();
  assert.equal(store.getSnapshot().status, "local");
  assert.equal(loadLearnProgress("u").lessons[second].completed, true);
  await assert.rejects(pushLastOpened("u", second, late, db), /Failed to fetch/);
  await new Promise(resolve => setTimeout(resolve, 850));
  db.offline = false;
  await store.refresh();
  assert.equal(store.getSnapshot().status, "synced");
  assert.equal((await pullProgress("u", db)).lessons[second].completed, true);
  assert.deepEqual(db.writes.at(-1).rows.map(row => row.lesson_key), [second]);
  assert.equal(messages.length, 1);
} finally {
  console.info = originalInfo;
  stop();
}
console.log("Learning sync tests passed: merge, legacy cache, scoped reads, debounced writes, missing tables and offline recovery.");
