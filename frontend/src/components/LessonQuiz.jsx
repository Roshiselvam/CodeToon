import React, { useEffect, useId, useRef, useState } from "react";
import { PASS_SCORE } from "../lib/learnProgress.js";

function shuffle(items) {
  const shuffled = [...items];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function prepareQuestions(quiz, randomize) {
  return (randomize ? shuffle(quiz) : quiz).map((question) => {
    const isBoolean = question.type === "truefalse";
    const labels = isBoolean ? ["True", "False"] : question.options;
    const answer = isBoolean ? Number(!question.answer) : question.answer;
    const choices = labels.map((label, index) => ({ label, correct: index === answer }));
    return { ...question, choices: randomize ? shuffle(choices) : choices };
  });
}

function getScore(questions, answers) {
  return answers.filter((answer, index) => questions[index].choices[answer].correct).length;
}

function QuestionCode({ question }) {
  return question.type === "output" && (
    <pre className="learn-quiz-code"><code>{question.code}</code></pre>
  );
}

function AnswerText({ question, label }) {
  return question.type === "output" ? <code className="learn-quiz-output">{label}</code> : label;
}

export default function LessonQuiz({ quiz, record, onScore, nextLesson, nextLocked, onNext }) {
  const id = useId();
  const heading = useRef(null);
  const advance = useRef(null);
  const optionInputs = useRef([]);
  const [questions, setQuestions] = useState(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState([]);
  const [choice, setChoice] = useState(null);
  const [showReview, setShowReview] = useState(false);

  const total = quiz.length;
  const question = questions?.[questionIndex];
  const checked = answers.length > questionIndex;
  const showingResult = questionIndex === total;

  useEffect(() => {
    if (!questions) return;
    if (checked) advance.current?.focus();
    else heading.current?.focus();
  }, [questions, questionIndex, checked]);

  function start(randomize) {
    setQuestions(prepareQuestions(quiz, randomize));
    setQuestionIndex(0);
    setAnswers([]);
    setChoice(null);
    setShowReview(false);
  }

  function checkAnswer() {
    if (choice === null || checked) return;
    const updatedAnswers = [...answers, choice];
    setAnswers(updatedAnswers);
    if (updatedAnswers.length === total) onScore(getScore(questions, updatedAnswers));
  }

  function nextQuestion() {
    setQuestionIndex(questionIndex + 1);
    setChoice(null);
  }

  function handleKeys(event) {
    if (!question || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;

    if (!checked && /^[1-4]$/.test(event.key)) {
      const index = Number(event.key) - 1;
      if (index < question.choices.length) {
        event.preventDefault();
        setChoice(index);
        optionInputs.current[index]?.focus();
      }
    }

    if (event.key === "Enter" && !event.target.closest("button")) {
      event.preventDefault();
      if (checked) nextQuestion();
      else checkAnswer();
    }
  }

  if (!questions) {
    return (
      <section className="learn-quiz" aria-labelledby={`${id}-heading`}>
        <h2 id={`${id}-heading`}>Lesson Test</h2>
        <p>{total} questions · Pass mark {PASS_SCORE}/{total}</p>
        <div className="learn-quiz-actions">
          <button type="button" className="learn-primary" aria-label="Start Test" onClick={() => start(false)}>
            Start Test
          </button>
          {record?.attempts > 0 && <span>Best: {record.bestScore}/{total}</span>}
        </div>
      </section>
    );
  }

  if (showingResult) {
    const score = getScore(questions, answers);
    const passed = score >= PASS_SCORE;
    const message = score === total ? "Excellent!" : passed ? "Passed!" : "Let's try again";
    return (
      <section className="learn-quiz" aria-labelledby={`${id}-heading`}>
        <h2 id={`${id}-heading`} tabIndex={-1} ref={heading}>Test result: {score}/{total}</h2>
        <div className="learn-quiz-summary">
          <p>{message}</p>
          <span className={`learn-quiz-badge ${passed ? "is-passed" : "is-not-passed"}`}>
            {passed ? "PASSED" : "NOT PASSED"}
          </span>
        </div>
        <div className="learn-quiz-actions">
          <button
            type="button"
            className="learn-button"
            aria-label={showReview ? "Hide answers" : "Review answers"}
            aria-expanded={showReview}
            aria-controls={`${id}-review`}
            onClick={() => setShowReview(!showReview)}
          >
            {showReview ? "Hide answers" : "Review answers"}
          </button>
          <button type="button" className="learn-button" aria-label="Retry test" onClick={() => start(true)}>
            Retry test
          </button>
          {nextLesson && (
            <button
              type="button"
              className="learn-primary"
              aria-label={`Next Lesson: ${nextLesson.title}`}
              aria-describedby={nextLocked ? "learn-next-locked" : undefined}
              disabled={nextLocked}
              onClick={onNext}
            >
              Next Lesson →
            </button>
          )}
        </div>
        <ol id={`${id}-review`} className="learn-quiz-review" hidden={!showReview}>
          {showReview && questions.map((item, index) => (
            <li key={index}>
              <h3>{item.question}</h3>
              <QuestionCode question={item} />
              <p>Your choice: <AnswerText question={item} label={item.choices[answers[index]].label} /></p>
              <p>Correct answer: <AnswerText question={item} label={item.choices.find(({ correct }) => correct).label} /></p>
              <p>{item.why}</p>
            </li>
          ))}
        </ol>
      </section>
    );
  }

  const correct = checked && question.choices[answers[questionIndex]].correct;
  const advanceLabel = questionIndex + 1 === total ? "See results" : "Next Question";

  return (
    <section className="learn-quiz" aria-labelledby={`${id}-heading`} onKeyDown={handleKeys}>
      <h2 id={`${id}-heading`} tabIndex={-1} ref={heading}>Question {questionIndex + 1} of {total}</h2>
      <progress value={questionIndex + 1} max={total} aria-label="Lesson test progress" />
      <QuestionCode question={question} />
      <fieldset className="learn-quiz-options">
        <legend>{question.question}</legend>
        {question.choices.map((option, index) => {
          const selected = choice === index;
          const feedback = checked && (option.correct ? "correct" : selected ? "wrong" : "");
          return (
            <label key={index} className="learn-quiz-option" data-feedback={feedback || undefined}>
              <input
                type="radio"
                name={id}
                ref={(input) => { optionInputs.current[index] = input; }}
                checked={selected}
                disabled={checked}
                aria-keyshortcuts={String(index + 1)}
                onChange={() => setChoice(index)}
              />
              <span className="learn-quiz-key" aria-hidden="true">{index + 1}</span>
              <AnswerText question={question} label={option.label} />
              {feedback && (
                <span className="learn-quiz-option-feedback">
                  {feedback === "correct" ? "Correct answer" : "Your choice"}
                </span>
              )}
            </label>
          );
        })}
      </fieldset>
      <div role="status">
        {checked && (
          <p className={`learn-quiz-feedback ${correct ? "is-correct" : "is-wrong"}`}>
            <strong>{correct ? "Correct!" : "Incorrect."}</strong> {question.why}
          </p>
        )}
      </div>
      <div className="learn-quiz-actions">
        {checked ? (
          <button type="button" className="learn-primary" ref={advance} aria-label={advanceLabel} onClick={nextQuestion}>
            {advanceLabel}
          </button>
        ) : (
          <button type="button" className="learn-primary" aria-label="Check" disabled={choice === null} onClick={checkAnswer}>
            Check
          </button>
        )}
      </div>
    </section>
  );
}
