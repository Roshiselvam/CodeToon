// Run from the frontend folder:  node scripts/test-story-player.mjs
// Checks the story player logic against the REAL backend screenplay rules.

import assert from "node:assert/strict";
import {
  normalizeTimeline,
  validateScreenplay,
  fallbackScreenplay,
} from "../../backend/src/story/screenplay.js";
import { buildFrames, pickSpeech, pickText, fillText } from "../src/lib/storyPlayer.js";

let passed = 0;
function check(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ok  ${name}`);
  } catch (error) {
    console.error(`FAIL  ${name}\n      ${error.message}`);
    process.exitCode = 1;
  }
}

const LANGS = ["english", "tamil", "tanglish"];
const text = (en, ta, tg, tv) => ({ en, ta: ta || en, tg: tg || en, tv: tv || ta || en });

// ------------------------------------------------------------------
// 1. The simple fallback story: a = 10, b = 5, c = a + b, print(c)
// ------------------------------------------------------------------
const code1 = "a = 10\nb = 5\nc = a + b\nprint(c)";
const raw1 = [
  { type: "assign", line: 1, name: "a", value: "10", vtype: "int" },
  { type: "assign", line: 2, name: "b", value: "5", vtype: "int" },
  { type: "assign", line: 3, name: "c", value: "15", vtype: "int", expr: "a + b" },
  { type: "print", line: 4, text: "15" },
];
const { timeline: tl1 } = normalizeTimeline(raw1);
const story1 = { screenplay: fallbackScreenplay(tl1), timeline: tl1 };

console.log("Fallback story");
for (const lang of LANGS) {
  check(`frames build in ${lang}`, () => {
    const { frames } = buildFrames(story1, lang);
    assert.ok(frames.length > 6);
    frames.forEach((frame) => {
      assert.ok(frame.caption.length > 0, `frame ${frame.index} has no caption`);
      assert.ok(!/undefined|NaN|\{v:/.test(frame.caption), `bad caption: ${frame.caption}`);
      assert.ok(!/undefined|NaN|\{v:/.test(frame.speech), `bad speech: ${frame.speech}`);
    });
  });
}

check("the last frame shows the real variables and output", () => {
  const { frames } = buildFrames(story1, "english");
  const last = frames[frames.length - 1];
  const values = Object.fromEntries(last.vars.map((v) => [v.name, v.value]));
  assert.deepEqual(values, { a: "10", b: "5", c: "15" });
  assert.deepEqual(last.output, ["15"]);
});

check("characters hold the real amounts", () => {
  const { frames } = buildFrames(story1, "english");
  const last = frames[frames.length - 1];
  assert.equal(last.holdings.a.star, 10);
  assert.equal(last.holdings.b.star, 5);
  assert.equal(last.holdings.c.star, 15);
});

check("the code line follows the story", () => {
  const { frames } = buildFrames(story1, "english");
  assert.equal(frames[0].line, null, "the intro has no line");
  const lines = frames.map((f) => f.line).filter(Boolean);
  assert.deepEqual([...new Set(lines)], [1, 2, 3, 4]);
});

check("variables appear only when the story reaches them", () => {
  const { frames } = buildFrames(story1, "english");
  assert.equal(frames[0].vars.length, 0);
  const firstWithA = frames.findIndex((f) => f.vars.some((v) => v.name === "a"));
  const firstWithB = frames.findIndex((f) => f.vars.some((v) => v.name === "b"));
  assert.ok(firstWithA >= 0 && firstWithB > firstWithA);
});

check("voice text: english, tamil and Tanglish (Tamil script)", () => {
  const say = text("Hello 10", "வணக்கம் 10", "Vanakkam 10", "வணக்கம் பத்து");
  assert.equal(pickSpeech(say, "english", []), "Hello 10");
  assert.equal(pickSpeech(say, "tamil", []), "வணக்கம் 10");
  assert.equal(pickSpeech(say, "tanglish", []), "வணக்கம் பத்து");
  assert.equal(pickText(say, "tanglish", []), "Vanakkam 10");
  assert.equal(pickSpeech({ en: "x", ta: "y", tg: "z" }, "tanglish", []), "z");
});

check("{v:N} placeholders take the real value", () => {
  assert.equal(fillText("c is {v:2} and printed {v:3}", tl1), "c is 15 and printed 15");
});

// ------------------------------------------------------------------
// 2. A variable that changes: x = 5, then x = 7 must hold 7, not 12
// ------------------------------------------------------------------
console.log("Changing variable");
{
  const { timeline } = normalizeTimeline([
    { type: "assign", line: 1, name: "x", value: "5", vtype: "int" },
    { type: "assign", line: 2, name: "x", value: "7", vtype: "int" },
  ]);
  const story = { screenplay: fallbackScreenplay(timeline), timeline };

  check("a re-assigned variable is set, not added", () => {
    const { frames } = buildFrames(story, "english");
    const last = frames[frames.length - 1];
    assert.equal(last.holdings.x.star, 7);
    assert.equal(last.vars.length, 1);
    assert.equal(last.vars[0].value, "7");
    assert.ok(frames.some((f) => f.changed.includes("x")));
  });
}

// ------------------------------------------------------------------
// 3. A rich AI-style screenplay that uses every action
// ------------------------------------------------------------------
console.log("Full screenplay");
const code3 = [
  "a = 10",
  "b = 4",
  "c = a + b",
  "if c > 5:",
  "    print(c)",
].join("\n");

const { timeline: tl3 } = normalizeTimeline([
  { type: "assign", line: 1, name: "a", value: "10", vtype: "int" },
  { type: "assign", line: 2, name: "b", value: "4", vtype: "int" },
  { type: "assign", line: 3, name: "c", value: "14", vtype: "int", expr: "a + b" },
  { type: "branch", line: 4, cond: "c > 5", result: true },
  { type: "print", line: 5, text: "14" },
  { type: "loop", line: 6, cond: "round" },
  { type: "call", line: 7, name: "add", args: [{ name: "x", value: "1" }] },
  { type: "return", line: 8, name: "add", value: "2" },
  { type: "error", line: 9, message: "boom" },
]);

const rich = {
  title: text("The Apple Story", "ஆப்பிள் கதை", "Apple Kadhai"),
  setting: "orchard",
  actors: [
    { id: "A", name: text("Ani", "அனி"), binds: "a", design: { body: "round", color: "#ff6b81", accessory: "cap", face: "happy" } },
    { id: "B", name: text("Bala", "பாலா"), binds: "b", design: { body: "tall", color: "#1e90ff", accessory: "bow", face: "shy" } },
    { id: "C", name: text("Chitra", "சித்ரா"), binds: "c", design: { body: "bean", color: "#2ed573", accessory: "crown", face: "excited" } },
  ],
  props: [{ id: "apple", emoji: "🍎", name: text("apple", "ஆப்பிள்") }],
  scenes: [
    { setting: "orchard", ref: [], title: text("Welcome", "வரவேற்பு"), beats: [{ action: "speak", who: "teacher", say: text("Hello!") }] },
    {
      ref: [0, 1, 2],
      title: text("Meet the friends", "நண்பர்கள்"),
      beats: [
        { action: "enter", who: "A", at: "left", say: null },
        { action: "give", from: "world", to: "A", prop: "apple", amount: { ev: 0 }, say: null },
        { action: "enter", who: "B", at: "right" },
        { action: "give", from: "teacher", to: "B", prop: "apple", amount: { ev: 1 } },
        { action: "enter", who: "C", at: "center" },
        { action: "merge", to: "C", prop: "apple", parts: [{ from: "A", amount: { ev: 0 } }, { from: "B", amount: { ev: 1 } }] },
        { action: "emote", who: "C", emotion: "cheer" },
        { action: "move", who: "B", to: "left" },
      ],
    },
    {
      ref: [3, 4, 5],
      beats: [
        { action: "decide", who: "teacher", ev: 3 },
        { action: "show", who: "teacher", ev: 4 },
        { action: "repeat", who: "A", ev: 5 },
        { action: "take", who: "C", prop: "apple", amount: { ev: 1 } },
        { action: "exit", who: "B" },
      ],
    },
    {
      ref: [6, 7, 8],
      beats: [
        { action: "call", who: "A", ev: 6 },
        { action: "return", who: "A", ev: 7 },
        { action: "emote", who: "teacher", emotion: "oops" },
        { action: "show", ev: 8 },
      ],
    },
    { ref: [], beats: [{ action: "speak", who: "A", say: text("Bye!") }] },
  ],
};

check("the real backend validator accepts this screenplay", () => {
  const checked = validateScreenplay(JSON.parse(JSON.stringify(rich)), tl3, code3);
  assert.ok(checked.screenplay, JSON.stringify(checked.errors));
});

const story3 = { screenplay: validateScreenplay(JSON.parse(JSON.stringify(rich)), tl3, code3).screenplay, timeline: tl3 };

for (const lang of LANGS) {
  check(`all actions play in ${lang}`, () => {
    const { frames } = buildFrames(story3, lang);
    assert.equal(frames.length, 1 + 8 + 5 + 4 + 1);
    frames.forEach((frame) => {
      assert.ok(frame.caption.length > 0, `frame ${frame.index} (${frame.action}) has no caption`);
      assert.ok(!/undefined|NaN|\[object/.test(frame.caption), `bad caption: ${frame.caption}`);
    });
  });
}

check("merge: copies flow into C and the originals stay", () => {
  const { frames } = buildFrames(story3, "english");
  const afterMerge = frames.find((f) => f.action === "merge");
  assert.equal(afterMerge.holdings.C.apple, 14);
  assert.equal(afterMerge.holdings.A.apple, 10);
  assert.equal(afterMerge.holdings.B.apple, 4);
  assert.equal(afterMerge.fly.length, 2);
});

check("take removes objects from the character", () => {
  const { frames } = buildFrames(story3, "english");
  const afterTake = frames.find((f) => f.action === "take");
  assert.equal(afterTake.holdings.C.apple, 10);
});

check("positions, exit and enter work", () => {
  const { frames } = buildFrames(story3, "english");
  const afterMove = frames.find((f) => f.action === "move");
  assert.equal(afterMove.stage.find((s) => s.id === "B").pos, "left");
  assert.deepEqual(afterMove.stage.map((s) => s.id), ["A", "B", "C"]);
  const afterExit = frames.find((f) => f.action === "exit");
  assert.ok(!afterExit.stage.some((s) => s.id === "B"));
});

check("banners carry the real event data", () => {
  const { frames } = buildFrames(story3, "english");
  const by = (action) => frames.find((f) => f.action === action);
  assert.deepEqual(by("decide").banner, { kind: "decide", cond: "c > 5", result: true });
  assert.equal(by("call").banner.name, "add");
  assert.equal(by("call").banner.args, "x=1");
  assert.equal(by("return").banner.value, "2");
  const shows = frames.filter((f) => f.action === "show");
  assert.equal(shows[0].banner.value, "14");
  assert.equal(shows[1].banner.kind, "error");
  assert.equal(shows[1].banner.message, "boom");
});

check("moods: cheer on C, oops on the teacher, reset at a new scene", () => {
  const { frames } = buildFrames(story3, "english");
  const cheer = frames.find((f) => f.action === "emote");
  assert.equal(cheer.stage.find((s) => s.id === "C").mood, "cheer");
  const oops = frames.filter((f) => f.action === "emote")[1];
  assert.equal(oops.teacherMood, "oops");
  const nextScene = frames.find((f) => f.sceneIndex === 2);
  assert.equal(nextScene.stage.find((s) => s.id === "C").mood, null);
});

check("scene titles and the scene counter", () => {
  const { frames } = buildFrames(story3, "tamil");
  assert.equal(frames[0].sceneTitle, "வரவேற்பு");
  assert.equal(frames[0].sceneStart, true);
  assert.equal(frames[0].sceneTotal, 5);
  assert.equal(frames[frames.length - 1].sceneIndex, 4);
});

check("a speak beat marks the speaker", () => {
  const { frames } = buildFrames(story3, "english");
  assert.equal(frames[0].speaker, "teacher");
  assert.equal(frames[frames.length - 1].speaker, "A");
  assert.equal(frames[frames.length - 1].speech, "Bye!");
});

// ------------------------------------------------------------------
// 4. Bad data must never crash the player
// ------------------------------------------------------------------
console.log("Bad data");
check("empty and broken stories give no frames and no error", () => {
  for (const story of [null, undefined, {}, { screenplay: null }, { screenplay: { scenes: [] } }, { screenplay: { scenes: "x" } }]) {
    assert.deepEqual(buildFrames(story, "english").frames, []);
  }
});

check("unknown characters, props and events are skipped safely", () => {
  const story = {
    timeline: [],
    screenplay: {
      title: null,
      actors: [],
      props: [],
      scenes: [
        {
          ref: [99],
          beats: [
            null,
            { action: "enter", who: "ghost" },
            { action: "give", from: "world", to: "ghost", prop: "nothing", amount: { ev: 5 } },
            { action: "merge", to: "ghost", prop: "nothing", parts: [{ from: "x", amount: null }] },
            { action: "decide", who: "teacher", ev: 3 },
            { action: "speak", who: "teacher", say: { en: "Hi" } },
            { action: "dance" },
          ],
        },
      ],
    },
  };

  for (const lang of LANGS) {
    const { frames } = buildFrames(story, lang);
    assert.ok(frames.length >= 1);
    frames.forEach((frame) => assert.ok(typeof frame.caption === "string"));
  }
});

check("the same story builds again for another language (switching language)", () => {
  const a = buildFrames(story3, "english").frames.length;
  const b = buildFrames(story3, "tanglish").frames.length;
  assert.equal(a, b);
});

console.log(`\n${passed} checks passed${process.exitCode ? ", some FAILED" : ""}`);
