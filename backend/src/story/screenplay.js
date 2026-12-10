// Rules and checks for the story "screenplay".
//
// The screenplay is language-neutral in structure (actors, props, scenes, beats)
// and carries the text in three languages (en, ta, tg) plus an optional "tv"
// (Tanglish written in Tamil script, which a Tamil voice can pronounce).
//
// Accuracy rule: the AI never writes numbers. It points to timeline events:
//   {v:N}  inside text   -> replaced by the real value of event N
//   {ev:N} in an amount  -> the real number of event N
// so every number on screen comes from the real program run.

export const LANGUAGES = ["python", "javascript", "c", "cpp", "java"];

export const EVENT_TYPES = [
  "assign", "update", "print", "input", "call", "return",
  "branch", "loop", "list", "error",
];

export const ACTIONS = [
  "speak", "enter", "exit", "give", "take", "merge",
  "decide", "repeat", "show", "emote", "call", "return", "move",
];

export const SETTINGS = [
  "classroom", "orchard", "kitchen", "market", "playground",
  "forest", "beach", "space", "castle", "city",
];

export const BODIES = ["round", "tall", "square", "bean", "tiny"];
export const ACCESSORIES = ["none", "cap", "glasses", "bow", "crown", "scarf", "headband", "antenna"];
export const FACES = ["happy", "cool", "shy", "excited", "sleepy"];
export const EMOTIONS = ["happy", "think", "surprised", "oops", "cheer"];
export const POSITIONS = ["left", "center", "right"];

export const LIMITS = {
  events: 60,
  scenes: 12,
  beats: 8,
  actors: 8,
  props: 6,
  text: 300,
  source: 20000,
  output: 4000,
  amount: 100000,
};

const LANG_KEYS = ["en", "ta", "tg"];
const PALETTE = ["#ff6b81", "#ffa502", "#2ed573", "#1e90ff", "#a55eea", "#ffd32a", "#00cec9", "#fd79a8"];

const clip = (value, max) => String(value ?? "").slice(0, max);
const squash = (text) => String(text ?? "").replace(/\s+/g, "");
const pick = (list, value, fallback) => (list.includes(value) ? value : fallback);

// The value an event carries (print events carry text)
export function valueOf(event) {
  if (!event) return "";
  return event.type === "print" ? event.text ?? "" : event.value ?? "";
}

function numberOf(event) {
  const text = String(valueOf(event)).trim();
  if (!text) return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
}

// ---------------------------------------------------------------
// Timeline: the real, step-by-step record of what the program did
// ---------------------------------------------------------------
export function normalizeTimeline(raw) {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { error: "The program has no steps to turn into a story." };
  }

  if (raw.length > LIMITS.events) {
    return {
      error:
        `This program has too many steps for a story (maximum ${LIMITS.events}). ` +
        "Try a shorter program or fewer loop rounds.",
    };
  }

  const timeline = [];

  for (let i = 0; i < raw.length; i += 1) {
    const event = raw[i];

    if (!event || typeof event !== "object" || !EVENT_TYPES.includes(event.type)) {
      return { error: `Step ${i} is not valid.` };
    }

    const item = {
      i,
      type: event.type,
      line: Number.isInteger(event.line) && event.line > 0 ? event.line : null,
    };

    const limits = { name: 60, vtype: 30, expr: 120, cond: 120, op: 30, text: 200, value: 120, message: 160 };

    for (const [key, max] of Object.entries(limits)) {
      if (event[key] !== undefined && event[key] !== null) item[key] = clip(event[key], max);
    }

    if (typeof event.result === "boolean") item.result = event.result;

    if (Array.isArray(event.args)) {
      item.args = event.args.slice(0, 6).map((arg) => ({
        name: clip(arg?.name, 40),
        value: clip(arg?.value, 60),
      }));
    }

    timeline.push(item);
  }

  return { timeline };
}

export function describeEvent(event) {
  const where = event.line ? ` (line ${event.line})` : "";
  const head = `EVENT ${event.i}${where}: ${event.type}`;
  const bits = [];

  if (event.name) bits.push(`name=${event.name}`);
  if (event.type === "print") bits.push(`printed="${event.text ?? ""}"`);
  else if (event.value !== undefined) bits.push(`value=${event.value}`);
  if (event.vtype) bits.push(`type=${event.vtype}`);
  if (event.expr) bits.push(`expression: ${event.expr}`);
  if (event.cond) bits.push(`condition: ${event.cond}`);
  if (typeof event.result === "boolean") bits.push(`result=${event.result}`);
  if (event.op) bits.push(`operation=${event.op}`);
  if (event.args && event.args.length) {
    bits.push(`arguments: ${event.args.map((a) => `${a.name}=${a.value}`).join(", ")}`);
  }
  if (event.message) bits.push(`message: ${event.message}`);

  return `${head} ${bits.join("; ")}`.trim();
}

// ---------------------------------------------------------------
// Text checks
// ---------------------------------------------------------------
const PLACEHOLDER = /\{v:(\d+)\}/g;
const NUMBER_WORDS =
  /\b(two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand)\b/i;

function textProblems(value, where, timeline, sourceSquashed) {
  const problems = [];

  for (const match of value.matchAll(PLACEHOLDER)) {
    const index = Number(match[1]);
    if (!Number.isInteger(index) || index >= timeline.length || valueOf(timeline[index]) === "") {
      problems.push(`${where}: {v:${match[1]}} points to a step that has no value`);
    }
  }

  // code quoted in backticks must really exist in the program
  for (const match of value.matchAll(/`([^`]*)`/g)) {
    const snippet = squash(match[1]);
    if (!snippet || snippet.length > 120 || !sourceSquashed.includes(snippet)) {
      problems.push(`${where}: the code \`${match[1].slice(0, 40)}\` is not in the program`);
    }
  }

  const bare = value.replace(/`[^`]*`/g, " ").replace(PLACEHOLDER, " ");

  if (/\b\d+(?:[.,]\d+)?\b/.test(bare)) {
    problems.push(`${where}: contains a written number; use {v:N} placeholders for every number`);
  }

  if (NUMBER_WORDS.test(bare)) {
    problems.push(`${where}: contains a number word; use {v:N} placeholders instead`);
  }

  return problems;
}

function cleanSay(obj, where, ctx, { required }) {
  if (obj === undefined || obj === null) {
    if (required) ctx.errors.push(`${where}: "say" is missing`);
    return null;
  }

  if (typeof obj !== "object") {
    ctx.errors.push(`${where}: "say" must be an object with en, ta and tg`);
    return null;
  }

  const out = {};
  let ok = true;

  for (const key of LANG_KEYS) {
    const value = typeof obj[key] === "string" ? obj[key].trim() : "";

    if (!value) {
      ctx.errors.push(`${where}: missing "${key}" text`);
      ok = false;
      continue;
    }

    if (value.length > LIMITS.text) {
      ctx.errors.push(`${where}: "${key}" text is longer than ${LIMITS.text} characters`);
      ok = false;
      continue;
    }

    ctx.errors.push(...textProblems(value, `${where}.${key}`, ctx.timeline, ctx.sourceSquashed));
    out[key] = value;
  }

  if (typeof obj.tv === "string" && obj.tv.trim()) {
    const value = obj.tv.trim().slice(0, LIMITS.text);
    ctx.errors.push(...textProblems(value, `${where}.tv`, ctx.timeline, ctx.sourceSquashed));
    out.tv = value;
  }

  return ok ? out : null;
}

// Names are short labels: be forgiving, fill missing languages with English
function cleanName(obj, fallback) {
  const en = clip(obj && typeof obj === "object" ? obj.en : obj, 40).trim() || fallback;
  const source = obj && typeof obj === "object" ? obj : {};

  return {
    en,
    ta: clip(source.ta, 40).trim() || en,
    tg: clip(source.tg, 40).trim() || en,
  };
}

function cleanAmount(amount, where, ctx) {
  const index = amount && typeof amount === "object" ? amount.ev : undefined;

  if (!Number.isInteger(index) || index < 0 || index >= ctx.timeline.length) {
    ctx.errors.push(`${where}: amount must be {"ev": N} pointing to a real step`);
    return null;
  }

  const n = numberOf(ctx.timeline[index]);

  if (n === null || n < 0 || n > LIMITS.amount) {
    ctx.errors.push(`${where}: step ${index} has no usable number for an amount`);
    return null;
  }

  return { ev: index };
}

function eventRef(value, where, ctx, type) {
  if (!Number.isInteger(value) || value < 0 || value >= ctx.timeline.length) {
    ctx.errors.push(`${where}: "ev" must point to a real step`);
    return null;
  }

  if (type && ctx.timeline[value].type !== type) {
    ctx.errors.push(`${where}: step ${value} is a "${ctx.timeline[value].type}" step, not "${type}"`);
    return null;
  }

  return value;
}

function cleanBeat(beat, where, ctx) {
  if (!beat || typeof beat !== "object" || !ACTIONS.includes(beat.action)) {
    ctx.errors.push(`${where}: unknown action "${beat?.action}"`);
    return null;
  }

  const out = { action: beat.action };
  const wantsActor = (value, label, allow = []) => {
    if (ctx.actorIds.has(value) || allow.includes(value)) return value;
    ctx.errors.push(`${where}: "${label}" ("${value}") is not a known character`);
    return null;
  };

  let before = ctx.errors.length;
  const say = () => cleanSay(beat.say, `${where}.say`, ctx, { required: false });

  switch (beat.action) {
    case "speak": {
      out.who = wantsActor(beat.who, "who", ["teacher"]);
      out.say = cleanSay(beat.say, `${where}.say`, ctx, { required: true });
      break;
    }

    case "enter":
    case "exit": {
      out.who = wantsActor(beat.who, "who");
      if (beat.action === "enter") out.at = pick(POSITIONS, beat.at, "center");
      out.say = say();
      break;
    }

    case "move": {
      out.who = wantsActor(beat.who, "who");
      out.to = pick(POSITIONS, beat.to, "center");
      out.say = say();
      break;
    }

    case "emote": {
      out.who = wantsActor(beat.who, "who", ["teacher"]);
      out.emotion = pick(EMOTIONS, beat.emotion, "happy");
      out.say = say();
      break;
    }

    case "give": {
      out.from = wantsActor(beat.from, "from", ["teacher", "world"]);
      out.to = wantsActor(beat.to, "to");
      if (!ctx.propIds.has(beat.prop)) ctx.errors.push(`${where}: unknown prop "${beat.prop}"`);
      else out.prop = beat.prop;
      out.amount = cleanAmount(beat.amount, `${where}.amount`, ctx);
      out.say = say();
      break;
    }

    case "take": {
      out.who = wantsActor(beat.who, "who");
      if (!ctx.propIds.has(beat.prop)) ctx.errors.push(`${where}: unknown prop "${beat.prop}"`);
      else out.prop = beat.prop;
      out.amount = cleanAmount(beat.amount, `${where}.amount`, ctx);
      out.say = say();
      break;
    }

    case "merge": {
      out.to = wantsActor(beat.to, "to");
      if (!ctx.propIds.has(beat.prop)) ctx.errors.push(`${where}: unknown prop "${beat.prop}"`);
      else out.prop = beat.prop;

      const parts = Array.isArray(beat.parts) ? beat.parts.slice(0, 4) : [];
      if (parts.length === 0) ctx.errors.push(`${where}: merge needs "parts"`);

      out.parts = parts.map((part, index) => ({
        from: wantsActor(part?.from, `parts[${index}].from`),
        amount: cleanAmount(part?.amount, `${where}.parts[${index}].amount`, ctx),
      }));

      out.say = say();
      break;
    }

    case "decide": {
      out.who = wantsActor(beat.who, "who", ["teacher"]);
      out.ev = eventRef(beat.ev, where, ctx, "branch");
      out.say = say();
      break;
    }

    case "repeat": {
      out.who = wantsActor(beat.who, "who", ["teacher"]);
      out.ev = eventRef(beat.ev, where, ctx, "loop");
      out.say = say();
      break;
    }

    case "call": {
      out.who = wantsActor(beat.who, "who", ["teacher"]);
      out.ev = eventRef(beat.ev, where, ctx, "call");
      out.say = say();
      break;
    }

    case "return": {
      out.who = wantsActor(beat.who, "who", ["teacher"]);
      out.ev = eventRef(beat.ev, where, ctx, "return");
      out.say = say();
      break;
    }

    case "show": {
      out.who = beat.who === undefined ? "teacher" : wantsActor(beat.who, "who", ["teacher"]);
      out.ev = eventRef(beat.ev, where, ctx, null);
      out.say = say();
      break;
    }

    default:
      break;
  }

  if (ctx.errors.length > before) return null;
  return out;
}

// ---------------------------------------------------------------
// Check a whole screenplay. Returns { screenplay } or { errors }.
// ---------------------------------------------------------------
export function validateScreenplay(raw, timeline, source) {
  const errors = [];

  if (!raw || typeof raw !== "object") return { errors: ["The screenplay is not a JSON object."] };

  const ctx = {
    errors,
    timeline,
    sourceSquashed: squash(source),
    actorIds: new Set(),
    propIds: new Set(),
  };

  const title = cleanSay(raw.title, "title", ctx, { required: true });
  const setting = pick(SETTINGS, raw.setting, "classroom");

  // Characters
  const actors = [];
  const rawActors = Array.isArray(raw.actors) ? raw.actors.slice(0, LIMITS.actors) : [];

  rawActors.forEach((actor, index) => {
    const id = typeof actor?.id === "string" ? actor.id.trim() : "";

    if (!/^[A-Za-z][A-Za-z0-9_]{0,15}$/.test(id) || id === "teacher" || id === "world" || ctx.actorIds.has(id)) {
      errors.push(`actors[${index}]: "${id}" is not a valid, unique character id`);
      return;
    }

    ctx.actorIds.add(id);

    const design = actor.design && typeof actor.design === "object" ? actor.design : {};

    actors.push({
      id,
      name: cleanName(actor.name, id),
      binds: actor.binds ? clip(actor.binds, 60) : null,
      design: {
        body: pick(BODIES, design.body, "round"),
        color: /^#[0-9a-fA-F]{6}$/.test(design.color || "") ? design.color : PALETTE[index % PALETTE.length],
        accessory: pick(ACCESSORIES, design.accessory, "none"),
        face: pick(FACES, design.face, "happy"),
      },
    });
  });

  // Objects
  const props = [];
  const rawProps = Array.isArray(raw.props) ? raw.props.slice(0, LIMITS.props) : [];

  rawProps.forEach((prop, index) => {
    const id = typeof prop?.id === "string" ? prop.id.trim() : "";
    const emoji = typeof prop?.emoji === "string" ? prop.emoji.trim().slice(0, 8) : "";

    if (!/^[A-Za-z][A-Za-z0-9_]{0,15}$/.test(id) || !emoji || ctx.propIds.has(id)) {
      errors.push(`props[${index}]: needs a unique id and an emoji`);
      return;
    }

    ctx.propIds.add(id);
    props.push({ id, emoji, name: cleanName(prop.name, id) });
  });

  // Scenes
  const rawScenes = Array.isArray(raw.scenes) ? raw.scenes : [];

  if (rawScenes.length === 0) errors.push("There are no scenes.");
  if (rawScenes.length > LIMITS.scenes) errors.push(`There are more than ${LIMITS.scenes} scenes.`);

  const scenes = [];
  const covered = new Set();
  let lastRef = -1;

  rawScenes.slice(0, LIMITS.scenes).forEach((scene, sceneIndex) => {
    const where = `scenes[${sceneIndex}]`;
    const ref = Array.isArray(scene?.ref) ? scene.ref : [];

    ref.forEach((index) => {
      if (!Number.isInteger(index) || index < 0 || index >= timeline.length) {
        errors.push(`${where}.ref: ${index} is not a real step`);
        return;
      }

      if (index < lastRef) errors.push(`${where}.ref: steps must stay in order (step ${index} is out of order)`);

      lastRef = Math.max(lastRef, index);
      covered.add(index);
    });

    const rawBeats = Array.isArray(scene?.beats) ? scene.beats : [];

    if (rawBeats.length === 0) errors.push(`${where}: has no beats`);
    if (rawBeats.length > LIMITS.beats) errors.push(`${where}: has more than ${LIMITS.beats} beats`);

    const beats = rawBeats
      .slice(0, LIMITS.beats)
      .map((beat, beatIndex) => cleanBeat(beat, `${where}.beats[${beatIndex}]`, ctx))
      .filter(Boolean);

    scenes.push({
      id: sceneIndex + 1,
      setting: pick(SETTINGS, scene?.setting, setting),
      ref: ref.filter((index) => Number.isInteger(index) && index >= 0 && index < timeline.length),
      title: scene?.title ? cleanSay(scene.title, `${where}.title`, ctx, { required: false }) : null,
      beats,
    });
  });

  // Every step of the real run must appear in the story
  const missing = timeline.map((event) => event.i).filter((index) => !covered.has(index));

  if (missing.length > 0) {
    errors.push(
      `These steps are not covered by any scene "ref": ${missing.slice(0, 20).join(", ")}. ` +
        "Every step must appear in order."
    );
  }

  if (errors.length > 0) return { errors };

  return { screenplay: { title, setting, actors, props, scenes } };
}

// ---------------------------------------------------------------
// Fallback story: no AI, but still accurate. Used when the AI is busy.
// ---------------------------------------------------------------
const FB = {
  intro: {
    en: "Hello students! Let's watch what your program does, step by step.",
    ta: "வணக்கம் மாணவர்களே! உங்கள் நிரல் ஒவ்வொரு படியாக என்ன செய்கிறது என்று பார்ப்போம்.",
    tg: "Vanakkam students! Unga program ovvoru step-a enna pannudhunu paapom.",
    tv: "வணக்கம் ஸ்டூடென்ட்ஸ்! உங்க புரோகிராம் ஒவ்வொரு ஸ்டெப்-ஆ என்ன பண்ணுதுன்னு பார்ப்போம்.",
  },
  end: {
    en: "That's how your program works. Well done!",
    ta: "இப்படித்தான் உங்கள் நிரல் வேலை செய்கிறது. நன்றாகச் செய்தீர்கள்!",
    tg: "Ippadi thaan unga program velai seiyudhu. Nalla panneenga!",
    tv: "இப்படித்தான் உங்க புரோகிராம் வேலை செய்யுது. நல்லா பண்ணீங்க!",
  },
  title: {
    en: "The Story of Your Program",
    ta: "உங்கள் நிரலின் கதை",
    tg: "Unga Program-oda Kadhai",
    tv: "உங்க புரோகிராம்-ஓட கதை",
  },
};

function fbText(kind, event) {
  const i = event.i;
  const name = event.name || "x";

  switch (kind) {
    case "meet":
      return {
        en: `Meet ${name}! The program puts {v:${i}} inside ${name}.`,
        ta: `${name}-ஐ சந்தியுங்கள்! நிரல் ${name}-க்குள் {v:${i}}-ஐ வைக்கிறது.`,
        tg: `${name}-a meet pannunga! Program ${name}-kulla {v:${i}}-a vaikkudhu.`,
        tv: `${name}-ஐ மீட் பண்ணுங்க! புரோகிராம் ${name}-க்குள்ள {v:${i}}-ஐ வைக்குது.`,
      };
    case "update":
      return {
        en: `${name} now holds {v:${i}}.`,
        ta: `${name}-இல் இப்போது {v:${i}} உள்ளது.`,
        tg: `${name}-la ippo {v:${i}} irukku.`,
        tv: `${name}-ல இப்போ {v:${i}} இருக்கு.`,
      };
    case "print":
      return {
        en: `The program shows this on the screen: {v:${i}}`,
        ta: `நிரல் திரையில் இதைக் காட்டுகிறது: {v:${i}}`,
        tg: `Program screen-la idha kaattudhu: {v:${i}}`,
        tv: `புரோகிராம் ஸ்கிரீன்ல இதை காட்டுது: {v:${i}}`,
      };
    case "input":
      return {
        en: `The program asks for input and receives {v:${i}}.`,
        ta: `நிரல் உள்ளீட்டைக் கேட்டு {v:${i}} பெறுகிறது.`,
        tg: `Program input kettu {v:${i}} vaangudhu.`,
        tv: `புரோகிராம் இன்புட் கேட்டு {v:${i}} வாங்குது.`,
      };
    case "call":
      return {
        en: `The function ${name}() is called.`,
        ta: `${name}() செயல்பாடு அழைக்கப்படுகிறது.`,
        tg: `${name}() function-a koopiduraanga.`,
        tv: `${name}() ஃபங்ஷனை கூப்பிடுறாங்க.`,
      };
    case "return":
      return {
        en: `${name}() hands back {v:${i}}.`,
        ta: `${name}() {v:${i}}-ஐ திருப்பித் தருகிறது.`,
        tg: `${name}() {v:${i}}-a thirumba tharudhu.`,
        tv: `${name}() {v:${i}}-ஐ திருப்பி தருது.`,
      };
    case "yes":
      return {
        en: "The condition is true, so the program takes the YES road.",
        ta: "நிபந்தனை சரி, அதனால் நிரல் ஆம் பாதையில் செல்கிறது.",
        tg: "Condition True, adhanala program YES road-la pogudhu.",
        tv: "கண்டிஷன் ட்ரூ, அதனால புரோகிராம் யெஸ் ரோட்ல போகுது.",
      };
    case "no":
      return {
        en: "The condition is false, so the program takes the NO road.",
        ta: "நிபந்தனை தவறு, அதனால் நிரல் இல்லை பாதையில் செல்கிறது.",
        tg: "Condition False, adhanala program NO road-la pogudhu.",
        tv: "கண்டிஷன் ஃபால்ஸ், அதனால புரோகிராம் நோ ரோட்ல போகுது.",
      };
    case "loop":
      return {
        en: `Round {v:${i}} of the loop begins.`,
        ta: `லூப்பின் {v:${i}}-வது சுற்று தொடங்குகிறது.`,
        tg: `Loop-oda {v:${i}}-vadhu round aarambikkudhu.`,
        tv: `லூப்போட {v:${i}}-வது ரவுண்டு ஆரம்பிக்குது.`,
      };
    case "list":
      return {
        en: `${name} changes. Now it holds {v:${i}}.`,
        ta: `${name} மாறுகிறது. இப்போது அதில் {v:${i}} உள்ளது.`,
        tg: `${name} maarudhu. Ippo adhula {v:${i}} irukku.`,
        tv: `${name} மாறுது. இப்போ அதுல {v:${i}} இருக்கு.`,
      };
    case "error":
      return {
        en: "Oops! The program stopped because of an error.",
        ta: "ஐயோ! பிழை காரணமாக நிரல் நின்றுவிட்டது.",
        tg: "Aiyo! Error-nala program nindruduchu.",
        tv: "ஐயோ! எரர்னால புரோகிராம் நின்னுடுச்சு.",
      };
    default:
      return {
        en: "The program takes a step.",
        ta: "நிரல் ஒரு படி முன்னேறுகிறது.",
        tg: "Program oru step munnadi pogudhu.",
        tv: "புரோகிராம் ஒரு ஸ்டெப் முன்னாடி போகுது.",
      };
  }
}

export function fallbackScreenplay(timeline) {
  const actors = [];
  const byName = new Map();
  const speakTeacher = (say) => ({ action: "speak", who: "teacher", say });

  const actorFor = (name) => {
    if (!name) return null;
    if (byName.has(name)) return byName.get(name);
    if (actors.length >= LIMITS.actors) return null;

    let id = name.replace(/[^A-Za-z0-9_]/g, "").slice(0, 16);
    if (!/^[A-Za-z]/.test(id) || id === "teacher" || id === "world") id = `V${actors.length + 1}`;
    while (actors.some((actor) => actor.id === id)) id = `${id.slice(0, 13)}_${actors.length}`;

    const actor = {
      id,
      name: { en: name, ta: name, tg: name },
      binds: name,
      design: {
        body: BODIES[actors.length % BODIES.length],
        color: PALETTE[actors.length % PALETTE.length],
        accessory: ACCESSORIES[(actors.length * 3) % ACCESSORIES.length],
        face: "happy",
      },
    };

    actors.push(actor);
    byName.set(name, actor);
    return actor;
  };

  const scenes = [
    {
      id: 1,
      setting: "classroom",
      ref: [],
      title: null,
      beats: [speakTeacher(FB.intro)],
    },
  ];

  for (const event of timeline) {
    const beats = [];
    const fresh = event.name && !byName.has(event.name);
    const actor = ["assign", "update", "list", "input"].includes(event.type) ? actorFor(event.name) : null;
    const n = numberOf(event);
    const countable = n !== null && Number.isInteger(n) && n >= 0 && n <= LIMITS.amount;

    switch (event.type) {
      case "assign":
      case "input":
        if (actor && fresh) beats.push({ action: "enter", who: actor.id, at: "center", say: null });
        if (actor && countable) {
          beats.push({ action: "give", from: "world", to: actor.id, prop: "star", amount: { ev: event.i }, say: null });
        } else if (actor) {
          beats.push({ action: "emote", who: actor.id, emotion: "happy", say: null });
        }
        beats.push(speakTeacher(fbText(event.type === "input" ? "input" : fresh ? "meet" : "update", event)));
        break;

      case "update":
      case "list":
        if (actor && fresh) beats.push({ action: "enter", who: actor.id, at: "center", say: null });
        if (actor) beats.push({ action: "emote", who: actor.id, emotion: "think", say: null });
        beats.push(speakTeacher(fbText(event.type, event)));
        break;

      case "print":
        beats.push({ action: "show", who: "teacher", ev: event.i, say: null });
        beats.push(speakTeacher(fbText("print", event)));
        break;

      case "call":
        beats.push({ action: "call", who: "teacher", ev: event.i, say: null });
        beats.push(speakTeacher(fbText("call", event)));
        break;

      case "return":
        beats.push({ action: "return", who: "teacher", ev: event.i, say: null });
        beats.push(speakTeacher(fbText("return", event)));
        break;

      case "branch":
        beats.push({ action: "decide", who: "teacher", ev: event.i, say: null });
        beats.push(speakTeacher(fbText(event.result ? "yes" : "no", event)));
        break;

      case "loop":
        beats.push({ action: "repeat", who: "teacher", ev: event.i, say: null });
        beats.push(speakTeacher(fbText("loop", event)));
        break;

      case "error":
        beats.push({ action: "emote", who: "teacher", emotion: "oops", say: null });
        beats.push(speakTeacher(fbText("error", event)));
        break;

      default:
        beats.push(speakTeacher(fbText("other", event)));
        break;
    }

    scenes.push({ id: scenes.length + 1, setting: "classroom", ref: [event.i], title: null, beats });
  }

  scenes.push({
    id: scenes.length + 1,
    setting: "classroom",
    ref: [],
    title: null,
    beats: [{ action: "emote", who: "teacher", emotion: "cheer", say: null }, speakTeacher(FB.end)],
  });

  return {
    title: FB.title,
    setting: "classroom",
    actors,
    props: [{ id: "star", emoji: "⭐", name: { en: "star", ta: "நட்சத்திரம்", tg: "star" } }],
    scenes,
  };
}

// Replace {v:N} with the real value (used by the screenplay tests and the player)
export function fillText(text, timeline) {
  return String(text ?? "").replace(PLACEHOLDER, (all, n) => {
    const event = timeline[Number(n)];
    return event ? String(valueOf(event)) : "";
  });
}
