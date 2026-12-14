import pythonTopics from "./python/topics.js";
import javascriptTopics from "./javascript/topics.js";
import cTopics from "./c/topics.js";
import cppTopics from "./cpp/topics.js";
import javaTopics from "./java/topics.js";
import htmlTopics from "./html/topics.js";
import cssTopics from "./css/topics.js";

export const courses = [
  { id: "python", title: "Python", icon: "Py", description: "Write short programs and see what each line does.", color: "#a998ff" },
  { id: "javascript", title: "JavaScript", icon: "JS", description: "Write code that makes a web page respond to people.", color: "#ffd86b" },
  { id: "c", title: "C", icon: "C", description: "Read input, work with numbers, and learn how programs use memory.", color: "#7be0ff" },
  { id: "cpp", title: "C++", icon: "C++", description: "Start with small programs, then build your own types.", color: "#9fabff" },
  { id: "java", title: "Java", icon: "Java", description: "Organize your code with methods and classes.", color: "#ffad8e" },
  { id: "html", title: "HTML", icon: "< >", description: "Give a web page structure with headings, links, and forms.", color: "#ff9dc2" },
  { id: "css", title: "CSS", icon: "{ }", description: "Style a web page and make it fit different screen sizes.", color: "#83e5c0" },
];

const topicsByCourse = { python: pythonTopics, javascript: javascriptTopics, c: cTopics, cpp: cppTopics, java: javaTopics, html: htmlTopics, css: cssTopics };

export function getCourseTopics(courseId) {
  return topicsByCourse[courseId] ?? [];
}

export function getLessonNeighbors(courseId, lessonId) {
  const topics = getCourseTopics(courseId);
  const index = topics.findIndex(({ id }) => id === lessonId);
  if (index === -1) return { previous: null, next: null };

  return {
    previous: topics[index - 1] ?? null,
    next: topics[index + 1] ?? null,
  };
}
