// Calls the Gemini API (free tier) and asks for JSON.
// Tries the main model, then the fallback models.

const BASE = "https://generativelanguage.googleapis.com/v1beta/models";

async function callModel(model, apiKey, body, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${BASE}/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    return { status: response.status, ok: response.ok, raw: await response.text() };
  } finally {
    clearTimeout(timer);
  }
}

// Returns { ok: true, text } or { ok: false, kind, message }
// kind: "config" | "auth" | "blocked" | "busy"
export async function generateJson({ system, user, maxOutputTokens = 8192, temperature = 0.7 }) {
  const { GEMINI_API_KEY, GEMINI_MODEL, GEMINI_FALLBACK_MODELS = "" } = process.env;
  const timeoutMs = Number(process.env.GEMINI_STORY_TIMEOUT_MS || 45000);

  if (!GEMINI_API_KEY || !GEMINI_MODEL) {
    return { ok: false, kind: "config", message: "GEMINI_API_KEY or GEMINI_MODEL is missing in .env" };
  }

  const models = [
    ...new Set([GEMINI_MODEL, ...GEMINI_FALLBACK_MODELS.split(",")].map((name) => name.trim()).filter(Boolean)),
  ];

  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: user }] }],
    generationConfig: { temperature, maxOutputTokens, responseMimeType: "application/json" },
  };

  for (const model of models) {
    let result;

    try {
      result = await callModel(model, GEMINI_API_KEY, body, timeoutMs);
    } catch (error) {
      console.error(`Gemini (${model}) failed:`, error.name === "AbortError" ? "timed out" : error.message);
      continue;
    }

    if (!result.ok) {
      console.error(`Gemini (${model}) error ${result.status}:`, result.raw.slice(0, 300));

      if (result.status === 401 || result.status === 403) {
        return { ok: false, kind: "auth", message: "The AI service rejected the server's key." };
      }

      continue;
    }

    let data;

    try {
      data = JSON.parse(result.raw);
    } catch {
      continue;
    }

    if (data.promptFeedback?.blockReason) {
      return { ok: false, kind: "blocked", message: "The AI could not use this code." };
    }

    const text = (data.candidates?.[0]?.content?.parts || []).map((part) => part.text || "").join("");

    if (text.trim()) return { ok: true, text, model };

    console.error(`Gemini (${model}) returned an empty answer`);
  }

  return { ok: false, kind: "busy", message: "The free AI service is busy right now." };
}

// Pull a JSON object out of the model's text
export function parseJson(text) {
  const cleaned = String(text)
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");

    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }

    return null;
  }
}
