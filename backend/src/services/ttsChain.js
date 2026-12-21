const KNOWN = new Set(["gemini", "elevenlabs", "edge", "sarvam", "google"]);
const PREMIUM = new Set(["gemini", "elevenlabs"]);

export function buildChain(raw, fallback, warn = console.warn) {
  const values = String(raw ?? fallback).toLowerCase().split(",").map((name) => name.trim()).filter(Boolean);
  const valid = [];
  for (const name of values) {
    if (!KNOWN.has(name)) { warn("TTS provider \"" + name + "\" is unknown and will be ignored."); continue; }
    if (!valid.includes(name) && name !== "edge") valid.push(name);
  }
  valid.push("edge");
  return valid;
}

export function configuredChains(env = process.env, warn = console.warn) {
  const tamilRaw = env.TTS_CHAIN || (env.TTS_PROVIDER || env.TTS_FALLBACK ? [env.TTS_PROVIDER, env.TTS_FALLBACK].filter(Boolean).join(",") : "gemini,elevenlabs,edge");
  const englishRaw = env.TTS_CHAIN_ENGLISH || (env.TTS_PROVIDER_ENGLISH || env.TTS_FALLBACK ? [env.TTS_PROVIDER_ENGLISH, env.TTS_FALLBACK].filter(Boolean).join(",") : "gemini,edge");
  if (!env.TTS_CHAIN && (env.TTS_PROVIDER || env.TTS_PROVIDER_ENGLISH || env.TTS_FALLBACK)) warn("TTS_PROVIDER/TTS_PROVIDER_ENGLISH/TTS_FALLBACK are deprecated; use TTS_CHAIN and TTS_CHAIN_ENGLISH.");
  return { tamil: buildChain(tamilRaw, "gemini,elevenlabs,edge", warn), english: buildChain(englishRaw, "gemini,edge", warn) };
}

export function createTtsChain({ providers, env = process.env, now = () => Date.now(), sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), warn = console.warn } = {}) {
  const cooldowns = new Map();
  const premiumUsage = new Map();
  const chains = configuredChains(env, warn);
  const cooldownMs = Math.max(1, Number(env.TTS_COOLDOWN_SECONDS || 300)) * 1000;
  const dailyLimit = Math.max(0, Number(env.DAILY_TTS_LIMIT || 300));

  async function synthesize(args, { userId = "anonymous" } = {}) {
    const attempts = [];
    const chain = args.lang === "english" ? chains.english : chains.tamil;
    const used = premiumUsage.get(userId) || 0;
    let last = { ok: false, kind: "busy", message: "All voice providers failed." };
    for (const name of chain) {
      const cooldown = cooldowns.get(name);
      if (cooldown && (cooldown.until === Infinity || cooldown.until > now())) { attempts.push({ provider: name, status: "skipped", reason: cooldown.kind }); continue; }
      if (PREMIUM.has(name) && used >= dailyLimit) { attempts.push({ provider: name, status: "skipped", reason: "daily premium allowance" }); continue; }
      let result;
      for (let retry = 0; retry < 2; retry += 1) {
        try { result = await providers[name](args); } catch (error) { result = { ok: false, kind: "busy", message: "The voice provider failed.", detail: error.message }; }
        if (result?.ok || result?.kind !== "busy" || retry === 1) break;
        await sleep(1000);
      }
      if (result?.ok && result.audio?.length) {
        if (PREMIUM.has(name) && !result.cached) premiumUsage.set(userId, used + 1);
        attempts.push({ provider: name, status: "ok" });
        return { ...result, provider: name, attempts };
      }
      const kind = result?.kind || "busy";
      last = { ok: false, ...result, kind };
      attempts.push({ provider: name, status: "failed", reason: kind });
      if (kind === "limit") cooldowns.set(name, { kind, until: now() + cooldownMs });
      if (kind === "config") cooldowns.set(name, { kind, until: Infinity });
    }
    return { ...last, attempts };
  }
  return { synthesize, chains, cooldowns, premiumUsage };
}
