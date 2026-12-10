import { normalizeTimeline, validateScreenplay, fallbackScreenplay, fillText, describeEvent } from "./src/story/screenplay.js";
import { buildSystemPrompt, buildUserMessage } from "./src/story/prompt.js";
import { parseJson } from "./src/services/gemini.js";

const code = `int a = 10;
int b = 5;
int c = a + b;
printf("%d", c);`;

const raw = [
  { type: "assign", line: 1, name: "a", value: "10", vtype: "int" },
  { type: "assign", line: 2, name: "b", value: "5", vtype: "int" },
  { type: "assign", line: 3, name: "c", value: "15", vtype: "int", expr: "a + b" },
  { type: "print", line: 4, text: "15" },
];

const { timeline, error } = normalizeTimeline(raw);
console.log("timeline error:", error, "events:", timeline.length);
console.log(timeline.map(describeEvent).join("\n"));

// 1. fallback passes the validator (it is only used without validation, but should be valid)
const fb = fallbackScreenplay(timeline);
const fbCheck = validateScreenplay(JSON.parse(JSON.stringify(fb)), timeline, code);
console.log("fallback valid:", Boolean(fbCheck.screenplay), fbCheck.errors || "");
console.log("fallback scene 2 text:", fillText(fb.scenes[1].beats.at(-1).say.en, timeline));
console.log("fallback scene 5 text:", fillText(fb.scenes[4].beats.at(-1).say.ta, timeline));

// 2. a good AI screenplay
const t = (en, ta, tg, tv) => ({ en, ta, tg, tv: tv || ta });
const good = {
  title: t("The Apple Sharing Story", "ஆப்பிள் பகிர்வு கதை", "Apple Pagirvu Kadhai"),
  setting: "orchard",
  actors: [
    { id: "A", name: { en: "A", ta: "ஏ", tg: "A" }, binds: "a", design: { body: "round", color: "#ff6b81", accessory: "cap", face: "happy" } },
    { id: "B", name: { en: "B", ta: "பி", tg: "B" }, binds: "b", design: { body: "tall", color: "#1e90ff", accessory: "bow", face: "shy" } },
    { id: "C", name: { en: "C", ta: "சி", tg: "C" }, binds: "c", design: { body: "bean", color: "#2ed573", accessory: "crown", face: "excited" } },
  ],
  props: [{ id: "apple", emoji: "🍎", name: { en: "apple", ta: "ஆப்பிள்", tg: "apple" } }],
  scenes: [
    { ref: [], beats: [{ action: "speak", who: "teacher", say: t("Hello students! Today we meet some new friends.", "வணக்கம் மாணவர்களே! இன்று புதிய நண்பர்களைச் சந்திப்போம்.", "Vanakkam students! Indru pudhu friends-a meet pannalam.") }] },
    { ref: [0], beats: [
      { action: "enter", who: "A", at: "left" },
      { action: "give", from: "teacher", to: "A", prop: "apple", amount: { ev: 0 } },
      { action: "speak", who: "teacher", say: t("Meet A! The line `int a = 10;` gives A {v:0} apples.", "ஏ-வை சந்தியுங்கள்! `int a = 10;` ஏ-வுக்கு {v:0} ஆப்பிள்களைத் தருகிறது.", "A-va meet pannunga! `int a = 10;` A-kku {v:0} apples tharudhu.") }] },
    { ref: [1], beats: [
      { action: "enter", who: "B", at: "right" },
      { action: "give", from: "teacher", to: "B", prop: "apple", amount: { ev: 1 } },
      { action: "speak", who: "B", say: t("I have {v:1} apples!", "என்னிடம் {v:1} ஆப்பிள்கள் உள்ளன!", "En kitta {v:1} apples irukku!") }] },
    { ref: [2], beats: [
      { action: "enter", who: "C", at: "center" },
      { action: "merge", parts: [{ from: "A", amount: { ev: 0 } }, { from: "B", amount: { ev: 1 } }], to: "C", prop: "apple" },
      { action: "speak", who: "teacher", say: t("C gets everything from A and B: `int c = a + b;` makes {v:2}.", "சி ஏ, பி இருவரிடமிருந்தும் பெறுகிறது: `int c = a + b;` {v:2} தருகிறது.", "C, A B rendu perukkum irundhu vaangudhu: `int c = a + b;` {v:2} tharudhu.") }] },
    { ref: [3], beats: [
      { action: "show", who: "teacher", ev: 3 },
      { action: "speak", who: "teacher", say: t("The program prints {v:3}.", "நிரல் {v:3} என்று அச்சிடுகிறது.", "Program {v:3}-nu print pannudhu.") }] },
    { ref: [], beats: [{ action: "emote", who: "teacher", emotion: "cheer", say: t("That's how addition works!", "இப்படித்தான் கூட்டல் வேலை செய்கிறது!", "Ippadi thaan addition velai seiyudhu!") }] },
  ],
};
const ok = validateScreenplay(JSON.parse(JSON.stringify(good)), timeline, code);
console.log("good valid:", Boolean(ok.screenplay), ok.errors || "");

// 3. bad screenplays must be rejected
function mutate(fn) { const c = JSON.parse(JSON.stringify(good)); fn(c); return validateScreenplay(c, timeline, code); }
const cases = {
  "digit in text": (c) => { c.scenes[2].beats[2].say.en = "I have 5 apples!"; },
  "number word": (c) => { c.scenes[2].beats[2].say.en = "I have five apples!"; },
  "wrong code quote": (c) => { c.scenes[1].beats[2].say.en = "The line `int a = 11;` gives A {v:0} apples."; },
  "unknown actor": (c) => { c.scenes[1].beats[0].who = "Z"; },
  "bad amount ev": (c) => { c.scenes[1].beats[1].amount = { ev: 9 }; },
  "amount from print step": (c) => { c.scenes[1].beats[1].amount = { ev: 3 }; },
  "missing coverage": (c) => { c.scenes[3].ref = []; },
  "out of order": (c) => { c.scenes[2].ref = [0]; c.scenes[1].ref = [1]; },
  "missing tanglish": (c) => { delete c.scenes[4].beats[1].say.tg; },
  "decide on non-branch": (c) => { c.scenes[4].beats[0] = { action: "decide", who: "teacher", ev: 3 }; },
  "placeholder to bad step": (c) => { c.scenes[4].beats[1].say.en = "The program prints {v:9}."; },
  "unknown action": (c) => { c.scenes[4].beats[0].action = "explode"; },
};
for (const [name, fn] of Object.entries(cases)) {
  const r = mutate(fn);
  console.log(`${r.errors ? "REJECTED" : "ACCEPTED (BAD!)"} - ${name}${r.errors ? ": " + r.errors[0] : ""}`);
}

// 4. identifiers with digits are fine; JSON parsing helper
const withIdent = mutate((c) => { c.scenes[1].beats[2].say.en = "Meet x1 and y2! The line `int a = 10;` gives A {v:0} apples."; c.scenes[1].beats[2].say.ta = c.scenes[1].beats[2].say.ta; });
console.log("identifier with digits accepted:", Boolean(withIdent.screenplay), withIdent.errors || "");
console.log("parseJson fenced:", parseJson("```json\n{\"a\":1}\n```"), "noise:", parseJson("here: {\"b\":2} thanks"), "bad:", parseJson("nope"));
console.log("prompt length:", buildSystemPrompt().length, "user msg:\n" + buildUserMessage({ language: "c", code, output: "15", simulated: false, timeline, problems: ["x"] }).slice(0, 600));
