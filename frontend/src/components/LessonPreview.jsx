import React, { useId, useState } from "react";

const POLICY = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'";
const CSS_PREVIEW_HTML = '<main class="card"><h1>School garden</h1><p>Our seedlings are growing.</p></main>';

export default function LessonPreview({ language, code, previewHtml }) {
  const id = useId();
  const [source, setSource] = useState(code);
  const markup = language === "css"
    ? `<style>${source.replace(/<\/style/gi, "\\3c /style")}</style>${previewHtml ?? CSS_PREVIEW_HTML}`
    : source.replace(/^\s*<!doctype html>/i, "");
  const preview = `<!doctype html><meta http-equiv="Content-Security-Policy" content="${POLICY}"><meta name="viewport" content="width=device-width, initial-scale=1">${markup}`;

  return (
    <section className="learn-preview" aria-labelledby={`${id}-title`}>
      <h3 id={`${id}-title`}>Try it</h3>
      <div className="learn-preview-grid">
        <label>
          {language.toUpperCase()} code
          <textarea value={source} onChange={(event) => setSource(event.target.value)} spellCheck={false} />
        </label>
        <div>
          <span>Live preview</span>
          <iframe title={`${language.toUpperCase()} live preview`} sandbox="" srcDoc={preview} />
        </div>
      </div>
    </section>
  );
}
