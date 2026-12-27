import React, { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import LessonPreview from "./LessonPreview.jsx";
import LessonQuiz from "./LessonQuiz.jsx";
import Sidebar from "./Sidebar.jsx";
import { courses, getCourseTopics, getLessonNeighbors } from "../data/learn/index.js";
import { PASS_SCORE } from "../lib/learnProgress.js";
import "../css/learn.css";

const LOCK_NEXT_UNTIL_PASS = false;
const RUNNABLE_LANGUAGES = new Set(["python", "javascript", "c", "cpp", "java"]);

const lessonLoaders = import.meta.glob(
  ["../data/learn/*/*.js", "!../data/learn/*/topics.js"],
  { import: "default" }
);

function CourseCard({ course, topics, records, onOpen }) {
  const total = topics.length;
  const count = topics.filter(({ id }) => records[`${course.id}/${id}`]?.completed).length;
  const titleId = `learn-course-${course.id}`;

  return (
    <article
      className="learn-course-card"
      aria-labelledby={titleId}
      style={{ "--course-color": course.color }}
    >
      <span className="learn-course-icon" aria-hidden="true">{course.icon}</span>
      <h2 id={titleId}>{course.title}</h2>
      <p>{course.description}</p>
      <div className="learn-course-progress">
        <span>{total} {total === 1 ? "lesson" : "lessons"}</span>
        <span>{total > 0 ? `${count} of ${total} complete` : "Coming soon"}</span>
      </div>
      <progress value={count} max={total || 1} aria-label={`${course.title} progress`} />
      {total > 0 && (
        <button type="button" className="learn-button" onClick={onOpen}>
          Open {course.title}
        </button>
      )}
    </article>
  );
}

function TopicMenu({ course, topics, selectedId, records, onSelect }) {
  const currentGroup = useRef(null);

  useEffect(() => {
    if (currentGroup.current) currentGroup.current.open = true;
  }, [selectedId]);

  const sections = new Map();
  for (const topic of topics) {
    if (!sections.has(topic.section)) sections.set(topic.section, []);
    sections.get(topic.section).push(topic);
  }

  return (
    <nav className="learn-topic-menu" aria-label={`${course.title} topics`}>
      <h2>Topics</h2>
      {[...sections].map(([section, items]) => (
        <details key={section} ref={items.some(({ id }) => id === selectedId) ? currentGroup : null} open>
          <summary>{section}</summary>
          <ul>
            {items.map((topic) => (
              <li key={topic.id}>
                <button
                  type="button"
                  aria-current={selectedId === topic.id ? "page" : undefined}
                  onClick={() => onSelect(topic.id)}
                >
                  {topic.title}
                  {records[`${course.id}/${topic.id}`]?.completed && (
                    <span aria-label="Completed">✓</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </nav>
  );
}

function MobileTopics({ course, topics, selectedId, records, onSelect }) {
  const drawer = useRef(null);
  const id = useId();

  useEffect(() => {
    const mobile = window.matchMedia("(max-width: 740px)");
    const closeOnDesktop = (event) => {
      if (!event.matches) drawer.current?.close();
    };
    mobile.addEventListener("change", closeOnDesktop);
    return () => mobile.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <div className="learn-mobile-topics">
      <button type="button" className="learn-button" aria-haspopup="dialog" aria-controls={id} onClick={() => drawer.current.showModal()}>
        Topics
      </button>
      <dialog
        ref={drawer}
        id={id}
        className="learn-topics-drawer"
        aria-label={`${course.title} topic menu`}
        onClick={(event) => {
          if (event.target === event.currentTarget) drawer.current.close();
        }}
      >
        <div className="learn-drawer-content">
          <button type="button" className="learn-button" onClick={() => drawer.current.close()}>
            Close topics
          </button>
          <TopicMenu
            course={course}
            topics={topics}
            selectedId={selectedId}
            records={records}
            onSelect={(lessonId) => {
              drawer.current.close();
              onSelect(lessonId);
            }}
          />
        </div>
      </dialog>
    </div>
  );
}

function LessonSearch({ course, topics, onSelect }) {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const matches = term ? topics.filter(({ title }) => title.toLowerCase().includes(term)) : [];

  function choose(topic) {
    setQuery("");
    onSelect(topic.id);
  }

  return (
    <form className="learn-search" role="search" onSubmit={(event) => {
      event.preventDefault();
      if (matches.length > 0) choose(matches[0]);
    }}>
      <input
        type="search"
        aria-label={`Search ${course.title} lessons`}
        placeholder={`Search ${course.title} lessons`}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {term && (
        <div className="learn-search-results">
          <p role="status">{matches.length ? `${matches.length} ${matches.length === 1 ? "lesson" : "lessons"} found` : "No matching lessons."}</p>
          <ul>
            {matches.map((topic) => (
              <li key={topic.id}>
                <button type="button" onClick={() => choose(topic)}>{topic.title}</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </form>
  );
}

function HighlightedCode({ code, language }) {
  if (language !== "python") return code;

  const tokens = code.split(/("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\b(?:print|\d+)\b)/g);
  return tokens.map((token, index) => {
    if (index % 2 === 0) return token;
    const kind = token === "print" ? "call" : /^\d/.test(token) ? "number" : "string";
    return <span className={`learn-token-${kind}`} key={index}>{token}</span>;
  });
}

function CodeExample({ section, onOpenEditor, onExplainCode }) {
  const [copyStatus, setCopyStatus] = useState("");
  const { language, code, previewHtml } = section;

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(section.code);
      setCopyStatus("Copied");
    } catch {
      setCopyStatus("Copy unavailable. You can select the code to copy it.");
    }
  }

  return (
    <section className="learn-example">
      <div className="learn-code">
        <div className="learn-code-header">
          <h3>Example</h3>
          <button type="button" className="learn-button" onClick={copyCode}>Copy</button>
        </div>
        <pre><code><HighlightedCode code={section.code} language={section.language} /></code></pre>
      </div>
      <div className="learn-copy-status" role="status">{copyStatus}</div>
      <div className="learn-output">
        <h3>Output</h3>
        <pre>{section.output}</pre>
      </div>
      {RUNNABLE_LANGUAGES.has(language) && (
        <div className="learn-example-actions">
          <button type="button" className="learn-primary" onClick={() => onOpenEditor(language, code)}>
            Try it in Editor
          </button>
          <button type="button" className="learn-button" onClick={() => onExplainCode(language, code)}>
            Explain with AI
          </button>
        </div>
      )}
      {(language === "html" || language === "css") && (
        <LessonPreview language={language} code={code} previewHtml={previewHtml} />
      )}
      <h3>Line by line</h3>
      <ul className="learn-line-notes">
        {section.explain.map((line) => <li key={line}>{line}</li>)}
      </ul>
    </section>
  );
}

function LessonSection({ section, exampleActions }) {
  switch (section.type) {
    case "text":
      return <section><h2>{section.heading}</h2><p>{section.body}</p></section>;
    case "code":
      return <CodeExample section={section} {...exampleActions} />;
    case "note":
      return <aside className="learn-note"><h2>Tip</h2><p>{section.body}</p></aside>;
    case "mistake":
      return (
        <section className="learn-mistake">
          <h2>Common mistake</h2>
          <div className="learn-snippets">
            <div><h3>Mistake</h3><pre><code>{section.wrong}</code></pre></div>
            <div><h3>Correction</h3><pre><code>{section.right}</code></pre></div>
          </div>
          <p>{section.why}</p>
        </section>
      );
    default:
      return null;
  }
}

function LessonArticle({ courseId, topic, exampleActions, quizProps, children }) {
  const [lesson, setLesson] = useState(null);
  const [failed, setFailed] = useState(false);
  const heading = useRef(null);

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reducedMotion ? "instant" : "smooth" });

    let active = true;
    async function load() {
      try {
        const lesson = await lessonLoaders[`../data/learn/${courseId}/${topic.id}.js`]();
        if (active) setLesson(lesson);
      } catch {
        if (active) setFailed(true);
      }
    }
    load();
    return () => { active = false; };
  }, [courseId, topic.id]);

  return (
    <article className="learn-article">
      <header>
        <h1 ref={heading} tabIndex={-1}>{lesson?.title ?? topic.title}</h1>
        {lesson && <p>{lesson.summary}</p>}
      </header>
      {failed && <p role="alert">This lesson could not load. You can return to the course list and try again.</p>}
      {!lesson && !failed && <p role="status">Loading lesson…</p>}
      {lesson && (
        <>
          {lesson.sections.map((section, index) => (
            <LessonSection key={index} section={section} exampleActions={exampleActions} />
          ))}
          <section className="learn-key-points">
            <h2>Key points</h2>
            <ul>
              {lesson.keyPoints.map((point) => <li key={point}>{point}</li>)}
            </ul>
          </section>
          <LessonQuiz quiz={lesson.quiz} {...quizProps} />
          {children}
        </>
      )}
    </article>
  );
}

function CourseCompletion({ course, topics, records, nextLocked, onBack, onOpenLesson }) {
  const courseRecords = topics.map(({ id }) => records[`${course.id}/${id}`]);
  const completed = courseRecords.filter((record) => record?.completed).length;
  const attempted = courseRecords.filter((record) => record?.attempts > 0);
  const average = attempted.length
    ? (attempted.reduce((sum, record) => sum + record.bestScore, 0) / attempted.length).toFixed(1)
    : null;
  const nextCourse = courses[courses.indexOf(course) + 1];
  const firstTopic = nextCourse && getCourseTopics(nextCourse.id)[0];

  return (
    <section className="learn-course-completion" aria-labelledby="learn-course-completed">
      <h2 id="learn-course-completed">🎉 Course Completed</h2>
      <p>{completed} of {topics.length} lessons completed</p>
      <p>Average quiz score: {average === null ? "No attempts yet" : `${average}/5 (best score per attempted lesson)`}</p>
      <div className="learn-quiz-actions">
        <button type="button" className="learn-button" aria-label="Back to all courses" onClick={onBack}>
          Back to all courses
        </button>
        {nextCourse && (
          <button
            type="button"
            className="learn-primary"
            aria-label={`Start next course: ${nextCourse.title}`}
            aria-describedby={!firstTopic ? "learn-next-course-unavailable" : nextLocked ? "learn-next-locked" : undefined}
            disabled={!firstTopic || nextLocked}
            onClick={() => onOpenLesson(nextCourse.id, firstTopic.id)}
          >
            Start next course: {nextCourse.title}
          </button>
        )}
      </div>
      {nextCourse && !firstTopic && <p id="learn-next-course-unavailable">{nextCourse.title} is coming soon.</p>}
    </section>
  );
}

function CourseView({ status, course, topic, topics, records, exampleActions, onBack, onOpenLesson, onScore, onComplete }) {
  const lessonKey = `${course.id}/${topic.id}`;
  const record = records[lessonKey];
  const { previous, next } = getLessonNeighbors(course.id, topic.id);
  const nextLocked = LOCK_NEXT_UNTIL_PASS && (record?.bestScore ?? 0) < PASS_SCORE;
  const onSelect = (lessonId) => onOpenLesson(course.id, lessonId);
  const onNext = next ? () => onSelect(next.id) : undefined;

  return (
    <>
      <div className="learn-course-header">
        <nav className="learn-breadcrumb" aria-label="Breadcrumb">
          <button type="button" onClick={onBack}>Learning Center</button>
          <span aria-hidden="true">›</span>
          <span>{course.title}</span>
          <span aria-hidden="true">›</span>
          <span aria-current="page">{topic.title}</span>
        </nav>
        <SyncStatus status={status} />
        <MobileTopics course={course} topics={topics} selectedId={topic.id} records={records} onSelect={onSelect} />
        <LessonSearch course={course} topics={topics} onSelect={onSelect} />
      </div>
      <div className="learn-course-layout">
        <TopicMenu
          course={course}
          topics={topics}
          selectedId={topic.id}
          records={records}
          onSelect={onSelect}
        />
        <LessonArticle
          key={lessonKey}
          courseId={course.id}
          topic={topic}
          exampleActions={exampleActions}
          quizProps={{
            record,
            onScore: (score) => onScore(lessonKey, score),
            nextLesson: next,
            nextLocked,
            onNext,
          }}
        >
          <div className="learn-complete" aria-live="polite">
            {record?.completed ? (
              <span>✓ Lesson complete</span>
            ) : (
              <button type="button" className="learn-button" onClick={() => onComplete(lessonKey)}>
                Mark as complete
              </button>
            )}
          </div>
          <nav className="learn-lesson-navigation" aria-label="Lesson navigation">
            {previous && (
              <button
                type="button"
                className="learn-button"
                aria-label={`Previous lesson: ${previous.title}`}
                onClick={() => onSelect(previous.id)}
              >
                ← Previous
              </button>
            )}
            {next && (
              <button
                type="button"
                className="learn-primary learn-next-lesson"
                aria-label={`Next: ${next.title}`}
                aria-describedby={nextLocked ? "learn-next-locked" : undefined}
                disabled={nextLocked}
                onClick={onNext}
              >
                Next: {next.title} →
              </button>
            )}
          </nav>
          {nextLocked && <p id="learn-next-locked">Pass the quiz to unlock the next lesson</p>}
          {!next && (
            <CourseCompletion
              course={course}
              topics={topics}
              records={records}
              nextLocked={nextLocked}
              onBack={onBack}
              onOpenLesson={onOpenLesson}
            />
          )}
        </LessonArticle>
      </div>
    </>
  );
}

function SyncStatus({ status }) {
  return <small role="status">
    {status === "local" && "Progress is saved on this device only"}
    {status === "synced" && <><svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16">
      <path d="m2 8 4 4 8-8" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg> Synced</>}
  </small>;
}

export default function LearningCenter({ sync, user, initialLesson, onNavigate, onLogout, onOpenEditor, onExplainCode }) {
  const { progress, status } = useSyncExternalStore(sync.subscribe, sync.getSnapshot);
  useEffect(() => { sync.refresh(); }, [sync]);
  const [selection, setSelection] = useState(initialLesson ?? null);
  const course = courses.find(({ id }) => id === selection?.courseId);
  const topics = course ? getCourseTopics(course.id) : [];
  const topic = topics.find(({ id }) => id === selection?.lessonId);

  function openLesson(courseId, lessonId) {
    const lastOpened = { courseId, lessonId };
    setSelection(lastOpened);
    sync.open(courseId, lessonId);
  }

  function showCourses() {
    setSelection(null);
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function openCourse(courseId, courseTopics) {
    const last = progress.lastOpened;
    const previous = last?.courseId === courseId && courseTopics.find(({ id }) => id === last.lessonId);
    openLesson(courseId, (previous || courseTopics[0]).id);
  }

  return (
    <div className="ct-workspace ct-learn">
      <Sidebar user={user} page="learn" onNavigate={onNavigate} onLogout={onLogout} />
      <main className="main-content learn-main">
        {course && topic ? (
          <CourseView
            status={status}
            course={course}
            topic={topic}
            topics={topics}
            records={progress.lessons}
            exampleActions={{ onOpenEditor, onExplainCode }}
            onBack={showCourses}
            onOpenLesson={openLesson}
            onScore={sync.score}
            onComplete={sync.complete}
          />
        ) : (
          <>
            <header className="learn-heading">
              <h1>Learning Center</h1>
              <SyncStatus status={status} />
              <p>Choose a course and learn one idea at a time.</p>
            </header>
            <div className="learn-course-grid">
              {courses.map((course) => {
                const courseTopics = getCourseTopics(course.id);
                return (
                  <CourseCard
                    key={course.id}
                    course={course}
                    topics={courseTopics}
                    records={progress.lessons}
                    onOpen={() => openCourse(course.id, courseTopics)}
                  />
                );
              })}
            </div>
          </>
        )}
      </main>
    </div>
  );
}
