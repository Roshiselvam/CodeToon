import React from "react";

// Section titles in each answer language
const LABELS = {
  english: {
    summary: "What this program does",
    steps: "Step by step",
    line: "Line",
    lines: "Lines",
    concepts: "Ideas to remember",
    tips: "Tips",
    note: "AI explanations can contain mistakes. Run your code to check.",
  },
  tamil: {
    summary: "இந்த நிரல் என்ன செய்கிறது",
    steps: "படிப்படியாக",
    line: "வரி",
    lines: "வரிகள்",
    concepts: "நினைவில் வைக்க வேண்டியவை",
    tips: "குறிப்புகள்",
    note: "AI விளக்கங்களில் தவறுகள் இருக்கலாம். உங்கள் code-ஐ run செய்து சரிபார்க்கவும்.",
  },
  tanglish: {
    summary: "Indha program enna pannudhu",
    steps: "Padi padiya",
    line: "Line",
    lines: "Lines",
    concepts: "Ninaivil vaikka vendiyavai",
    tips: "Tips",
    note: "AI vilakkangalil thavaru irukkalam. Unga code-a run panni check pannunga.",
  },
};

// Shows the AI explanation (plain text only, React escapes everything)
export default function ExplanationView({ data, lang = "english" }) {
  const t = LABELS[lang] || LABELS.english;
  const steps = Array.isArray(data.steps) ? data.steps : [];
  const concepts = Array.isArray(data.concepts) ? data.concepts : [];
  const tips = Array.isArray(data.tips) ? data.tips : [];

  return (
    <>
      {data.summary && (
        <section>
          <h3>{t.summary}</h3>
          <p>{data.summary}</p>
        </section>
      )}

      {steps.length > 0 && (
        <section>
          <h3>{t.steps}</h3>
          <ol className="explain-steps">
            {steps.map((step, index) => (
              <li key={index}>
                {step.lines && (
                  <span className="explain-lines">
                    {String(step.lines).includes("-") ? t.lines : t.line}{" "}
                    {step.lines}
                  </span>
                )}
                {step.code && <pre className="explain-code">{step.code}</pre>}
                <p>{step.explanation}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {concepts.length > 0 && (
        <section>
          <h3>{t.concepts}</h3>
          <ul className="explain-concepts">
            {concepts.map((concept, index) => (
              <li key={index}>
                <strong>{concept.name}</strong>: {concept.meaning}
              </li>
            ))}
          </ul>
        </section>
      )}

      {tips.length > 0 && (
        <section>
          <h3>{t.tips}</h3>
          <ul className="explain-tips">
            {tips.map((tip, index) => (
              <li key={index}>{tip}</li>
            ))}
          </ul>
        </section>
      )}

      <p className="explain-note">{t.note}</p>
    </>
  );
}