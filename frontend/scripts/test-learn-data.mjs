import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import { courses, getCourseTopics, getLessonNeighbors } from "../src/data/learn/index.js";

const dataRoot = new URL("../src/data/learn/", import.meta.url);
const programmingCourses = new Set(["python", "javascript", "c", "cpp", "java"]);
const validTypes = new Set(["mcq", "output", "truefalse"]);
const courseIds = new Set(courses.map(({ id }) => id));
const hasText = (value) => typeof value === "string" && value.trim().length > 0;

function checkQuiz(quiz, courseId, lessonName) {
  assert.ok(Array.isArray(quiz), `${lessonName} must have a quiz`);
  assert.equal(quiz.length, 5, `${lessonName} must have exactly five questions`);

  for (const [index, item] of quiz.entries()) {
    const context = `${lessonName}, question ${index + 1}`;
    assert.ok(item && validTypes.has(item.type), `${context} has an invalid type`);
    assert.ok(hasText(item.question), `${context} is missing its question text`);
    assert.ok(hasText(item.why), `${context} is missing its explanation`);

    if (item.type === "truefalse") {
      assert.equal(typeof item.answer, "boolean", `${context} must have a Boolean answer`);
    } else {
      assert.ok(Array.isArray(item.options), `${context} must have an options array`);
      assert.equal(item.options.length, 4, `${context} must have four options`);
      assert.ok(item.options.every(hasText), `${context} has a blank option`);
      assert.ok(Number.isInteger(item.answer) && item.answer >= 0 && item.answer < 4, `${context} has an invalid answer index`);
    }

    if (item.type === "output") {
      assert.ok(hasText(item.code), `${context} is missing its code`);
    }
  }

  if (programmingCourses.has(courseId)) {
    assert.ok(quiz.some(({ type }) => type === "output"), `${lessonName} needs an output question`);
  }
}

let checkedLessons = 0;
let checkedCourses = 0;
const directories = await readdir(dataRoot, { withFileTypes: true });
const dataCourses = new Set(directories.filter((entry) => entry.isDirectory()).map((entry) => entry.name));
for (const courseId of dataCourses) {
  assert.ok(courseIds.has(courseId), `Course directory "${courseId}" is missing from the catalog`);
}

for (const { id: courseId, title } of courses) {
  const topics = getCourseTopics(courseId);
  if (!dataCourses.has(courseId)) {
    assert.equal(topics.length, 0, `${title} has topics but no data directory`);
    continue;
  }

  const folder = new URL(`${courseId}/`, dataRoot);
  const { default: orderedTopics } = await import(new URL("topics.js", folder));
  assert.ok(Array.isArray(orderedTopics), `${title} needs an ordered topics array`);
  assert.deepEqual(topics, orderedTopics, `${title} is out of sync with its topics.js`);

  const files = (await readdir(folder)).filter((name) => name.endsWith(".js") && name !== "topics.js");
  const ids = Array.from(orderedTopics, (topic, index) => {
    assert.ok(topic && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(topic.id ?? ""), `${title} has an invalid topic at position ${index + 1}`);
    assert.ok(hasText(topic.title) && hasText(topic.section), `${title}/${topic.id} needs a title and section`);
    return topic.id;
  });
  assert.equal(new Set(ids).size, ids.length, `${title} has duplicate topic IDs`);
  assert.deepEqual(files.sort(), ids.map((id) => `${id}.js`).sort(), `${title} topics and lesson files must match`);

  for (const [index, id] of ids.entries()) {
    const lessonName = `${courseId}/${id}`;
    const { default: lesson } = await import(new URL(`${id}.js`, folder));
    assert.equal(lesson?.id, id, `${lessonName} must export a lesson with the matching ID`);
    assert.equal(lesson?.title, orderedTopics[index].title, `${lessonName} title must match its topic`);
    const { previous, next } = getLessonNeighbors(courseId, id);
    assert.equal(previous?.id, ids[index - 1], `${lessonName} Previous skips a topic`);
    assert.equal(next?.id, ids[index + 1], `${lessonName} Next skips a topic`);
    checkQuiz(lesson.quiz, courseId, lessonName);
    checkedLessons += 1;
  }
  if (ids.length > 0) checkedCourses += 1;
  console.log(`${title}: ${ids.length} lessons checked. Quiz data and lesson order passed.`);
}

assert.ok(checkedLessons > 0, "No lessons were checked");
const courseLabel = checkedCourses === 1 ? "course" : "courses";
console.log(`All lesson data checks passed (${checkedLessons} lessons across ${checkedCourses} ${courseLabel}).`);
