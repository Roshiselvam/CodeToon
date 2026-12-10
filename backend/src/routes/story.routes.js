
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { requireSupabaseUser } from "../middleware/requireSupabaseUser.js";
import { generateJson, parseJson } from "../services/gemini.js";
import {
  LANGUAGES,
  LIMITS,
  normalizeTimeline,
  validateScreenplay,
  fallbackScreenplay,
} from "../story/screenplay.js";
import { buildSystemPrompt, buildUserMessage } from "../story/prompt.js";

const router = Router();

// 3 stories per minute per user
const storyLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 3,
  keyGenerator: (req) => req.user.id,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many stories. Please wait a minute and try again.",
  },
});

// Daily cap per user (in memory, resets when the server restarts)
const dailyUsage = new Map();

function useDailyAllowance(userId, limit) {
  const today = new Date().toISOString().slice(0, 10);
  const entry = dailyUsage.get(userId);

  if (!entry || entry.day !== today) {
    dailyUsage.set(userId, { day: today, count: 1 });
    return true;
  }

  if (entry.count >= limit) return false;

  entry.count += 1;
  return true;
}

function refundDailyAllowance(userId) {
  const entry = dailyUsage.get(userId);

  if (entry && entry.count > 0) {
    entry.count -= 1;
  }
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// POST /api/story
router.post("/", requireSupabaseUser, storyLimiter, async (req, res) => {
  const dailyLimit = Number(process.env.DAILY_STORY_LIMIT || 10);

  const {
    language,
    storyLanguage = "english",
    code,
    timeline: rawTimeline,
    output = "",
    simulated = false,
  } = req.body || {};

  const supportedStoryLanguages = ["english", "tamil", "tanglish"];

  if (!supportedStoryLanguages.includes(storyLanguage)) {
    return res.status(400).json({
      success: false,
      message: "Please select a supported explanation language.",
    });
  }

  if (!LANGUAGES.includes(language)) {
    return res.status(400).json({
      success: false,
      message: "This language is not supported.",
    });
  }

  if (typeof code !== "string" || !code.trim()) {
    return res.status(400).json({
      success: false,
      message: "Please write some code first.",
    });
  }

  if (code.length > LIMITS.source) {
    return res.status(400).json({
      success: false,
      message: `Code is too long (maximum ${LIMITS.source} characters).`,
    });
  }

  const { timeline, error } = normalizeTimeline(rawTimeline);

  if (error) {
    return res.status(400).json({
      success: false,
      message: error,
    });
  }

  if (!useDailyAllowance(req.user.id, dailyLimit)) {
    return res.status(429).json({
      success: false,
      message: `You have used all ${dailyLimit} free stories for today. Please try again tomorrow.`,
    });
  }

  const system = buildSystemPrompt();

  let problems = [];
  let aiUsed = false;
  let notice = "";

  try {
    // Maximum 2 AI attempts.
    // Each attempt already tries all configured Gemini models.
    for (let attempt = 1; attempt <= 2; attempt += 1) {
      const answer = await generateJson({
        system,
        user: buildUserMessage({
          language,
          storyLanguage,
          code,
          output,
          simulated: Boolean(simulated),
          timeline,
          problems,
        }),
      });

      if (!answer.ok) {
        if (answer.kind === "config") {
          return res.status(500).json({
            success: false,
            message: "The story maker is not configured on the server.",
          });
        }

        if (answer.kind === "blocked") {
          notice =
            "The AI could not write a story for this code, so a simple story was made instead.";
          break;
        }

        // Retry temporary Gemini failures once.
        if (attempt < 2) {
          console.warn(
            `Gemini is temporarily unavailable. Retrying story generation (${attempt + 1}/2)...`
          );

          await wait(1500);
          continue;
        }

        notice =
          "The AI service is busy right now, so CodeToon created a basic explanation instead.";

        break;
      }

      const parsed = parseJson(answer.text);

      if (!parsed) {
        problems = [
          "The answer was not valid JSON. Reply with ONLY the JSON object.",
        ];
        continue;
      }

      const checked = validateScreenplay(parsed, timeline, code);

      if (checked.screenplay) {
        aiUsed = true;

        return res.json({
          success: true,
          source: "ai",
          notice: "",
          timeline,
          screenplay: checked.screenplay,
        });
      }

      problems = checked.errors;

      console.error(
        `Story attempt ${attempt} rejected:`,
        problems.slice(0, 5)
      );
    }

    if (!notice) {
      notice =
        "The AI story did not pass the accuracy check, so CodeToon created a basic explanation instead.";
    }

    return res.json({
      success: true,
      source: "fallback",
      notice,
      timeline,
      screenplay: fallbackScreenplay(timeline),
    });
  } catch (err) {
    console.error("Story generation failed:", err);

    // If Gemini throws an unexpected error, use the local fallback.
    return res.json({
      success: true,
      source: "fallback",
      notice:
        "The AI service is temporarily unavailable, so CodeToon created a basic explanation instead.",
      timeline,
      screenplay: fallbackScreenplay(timeline),
    });
  } finally {
    // Only successful AI stories consume the daily allowance.
    if (!aiUsed) {
      refundDailyAllowance(req.user.id);
    }
  }
});

export default router;
