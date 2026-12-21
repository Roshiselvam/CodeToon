import assert from "node:assert/strict";
import { createTtsChain, configuredChains } from "../src/services/ttsChain.js";
import { normalizeGeminiError, synthesizeSpeech } from "../src/services/geminiTts.js";
import { normalizeElevenLabsError, synthesizeElevenLabsSpeech } from "../src/services/elevenlabsTts.js";

const audio = (name) => ({ ok: true, audio: Buffer.from(name), mime: "audio/mpeg", cached: false });
const makeProviders = (results, calls) => Object.fromEntries(Object.entries(results).map(([name, result]) => [name, async () => { calls.push(name); return typeof result === "function" ? result() : result; }]));
const baseEnv = { TTS_CHAIN: "gemini,elevenlabs,edge", TTS_CHAIN_ENGLISH: "gemini,edge", TTS_COOLDOWN_SECONDS: "5", DAILY_TTS_LIMIT: "300" };

async function chainCase(resultMap, expectedProvider, expectedCalls, options = {}) {
  const calls = [];
  const chain = createTtsChain({ env: { ...baseEnv, ...options.env }, providers: makeProviders(resultMap, calls), now: options.now, sleep: async () => {} });
  const result = await chain.synthesize({ text: "hello", lang: options.lang || "tamil" }, { userId: options.userId || "u1" });
  assert.equal(result.provider, expectedProvider);
  assert.deepEqual(calls, expectedCalls);
  return chain;
}

await chainCase({ gemini: audio("g"), elevenlabs: audio("e"), edge: audio("d") }, "gemini", ["gemini"]);
await chainCase({ gemini: { ok: false, kind: "limit" }, elevenlabs: audio("e"), edge: audio("d") }, "elevenlabs", ["gemini", "elevenlabs"]);
await chainCase({ gemini: { ok: false, kind: "limit" }, elevenlabs: { ok: false, kind: "limit" }, edge: audio("d") }, "edge", ["gemini", "elevenlabs", "edge"]);
await chainCase({ gemini: { ok: false, kind: "config" }, elevenlabs: audio("e"), edge: audio("d") }, "elevenlabs", ["gemini", "elevenlabs"]);
await chainCase({ gemini: { ok: false, kind: "busy" }, elevenlabs: audio("e"), edge: audio("d") }, "elevenlabs", ["gemini", "gemini", "elevenlabs"]);
await chainCase({ gemini: { ok: false, kind: "limit" }, elevenlabs: audio("e"), edge: audio("d") }, "edge", ["gemini", "edge"], { lang: "english" });

let now = 0;
const calls = [];
const cooldownChain = createTtsChain({ env: baseEnv, now: () => now, sleep: async () => {}, providers: makeProviders({ gemini: { ok: false, kind: "limit" }, elevenlabs: audio("e"), edge: audio("d") }, calls) });
assert.equal((await cooldownChain.synthesize({ text: "a", lang: "tamil" })).provider, "elevenlabs");
assert.equal((await cooldownChain.synthesize({ text: "b", lang: "tamil" })).provider, "elevenlabs");
assert.deepEqual(calls, ["gemini", "elevenlabs", "elevenlabs"]);
now = 6000;
assert.equal((await cooldownChain.synthesize({ text: "c", lang: "tamil" })).provider, "elevenlabs");
assert.deepEqual(calls, ["gemini", "elevenlabs", "elevenlabs", "gemini", "elevenlabs"]);

const unknownWarnings = [];
assert.deepEqual(configuredChains({ TTS_CHAIN: "unknown,edge,gemini,edge", TTS_CHAIN_ENGLISH: "edge" }, (message) => unknownWarnings.push(message)).tamil, ["gemini", "edge"]);
assert.equal(unknownWarnings.length, 1);

const allowanceCalls = [];
const allowanceChain = createTtsChain({ env: { ...baseEnv, DAILY_TTS_LIMIT: "1" }, providers: makeProviders({ gemini: audio("g"), elevenlabs: audio("e"), edge: audio("d") }, allowanceCalls), sleep: async () => {} });
assert.equal((await allowanceChain.synthesize({ text: "a", lang: "tamil" }, { userId: "daily" })).provider, "gemini");
assert.equal((await allowanceChain.synthesize({ text: "b", lang: "tamil" }, { userId: "daily" })).provider, "edge");
assert.deepEqual(allowanceCalls, ["gemini", "edge"]);

const oldFetch = globalThis.fetch;
const response = (status, body, bytes = null) => ({ ok: status >= 200 && status < 300, status, text: async () => body, arrayBuffer: async () => bytes || new Uint8Array([1, 2]).buffer });
process.env.GEMINI_API_KEY = "test-key";
for (const [status, body, kind] of [[429, "RESOURCE_EXHAUSTED", "limit"], [401, "bad key", "config"], [500, "server", "busy"]]) {
  globalThis.fetch = async () => response(status, body);
  const result = await synthesizeSpeech({ text: "mapping-" + status, lang: "tamil" });
  assert.equal(result.kind, kind, "Gemini " + status);
}
globalThis.fetch = async () => response(200, JSON.stringify({ candidates: [{ content: { parts: [] } }] }));
assert.equal((await synthesizeSpeech({ text: "mapping-empty", lang: "tamil" })).kind, "busy");

process.env.ELEVENLABS_API_KEY = "test-key";
for (const [status, body, kind] of [[401, "unauthorized", "config"], [402, "quota_exceeded", "limit"], [429, "rate limited", "limit"], [500, "server", "busy"]]) {
  globalThis.fetch = async () => response(status, JSON.stringify({ detail: body }));
  const result = await synthesizeElevenLabsSpeech({ text: "eleven-" + status, lang: "tamil" });
  assert.equal(result.kind, kind, "ElevenLabs " + status);
}
globalThis.fetch = async () => response(200, "", new Uint8Array().buffer);
assert.equal((await synthesizeElevenLabsSpeech({ text: "eleven-empty", lang: "tamil" })).kind, "busy");
globalThis.fetch = oldFetch;

console.log("TTS chain tests passed: fallback order, cooldown, allowance, configuration, and provider error mapping.");
