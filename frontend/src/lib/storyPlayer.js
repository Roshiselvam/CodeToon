// Turns a screenplay (from POST /api/story) into a list of "frames".
// One frame = one beat of the story = everything the player must draw at that moment.
// Frames are computed up front, so Prev / Next / the slider can jump anywhere safely.
//
// This file has no React and no browser code, so it can be tested in Node.

export const TEXT_KEY = { english: "en", tamil: "ta", tanglish: "tg" };

const POS_ORDER = { left: 0, center: 1, right: 2 };

const TEACHER_NAME = { en: "Teacher", ta: "ஆசிரியர்", tg: "Teacher" };

// ---------------------------------------------------------------
// small helpers
// ---------------------------------------------------------------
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

// Replace {v:N} with the real value of event N
export function fillText(text, timeline) {
  return String(text ?? "").replace(/\{v:(\d+)\}/g, (all, n) => {
    const event = timeline[Number(n)];
    return event ? String(valueOf(event)) : "";
  });
}

// What is shown on screen for a text object {en, ta, tg, tv}
export function pickText(obj, lang, timeline) {
  if (!obj || typeof obj !== "object") return "";
  const key = TEXT_KEY[lang] || "en";
  return fillText(obj[key] || obj.en || "", timeline).trim();
}

// What the voice reads (Tanglish uses the Tamil-script "tv" text for a Tamil voice)
export function pickSpeech(obj, lang, timeline) {
  if (!obj || typeof obj !== "object") return "";
  let raw;
  if (lang === "tanglish") raw = obj.tv || obj.tg || obj.en;
  else if (lang === "tamil") raw = obj.ta || obj.en;
  else raw = obj.en;
  return fillText(raw || "", timeline).trim();
}

function nameIn(obj, lang) {
  if (!obj || typeof obj !== "object") return "";
  return obj[TEXT_KEY[lang] || "en"] || obj.en || "";
}

// ---------------------------------------------------------------
// the words of the player itself
// ---------------------------------------------------------------
export const UI = {
  scene: { en: "Scene", ta: "காட்சி", tg: "Scene" },
  variables: { en: "VARIABLES", ta: "மாறிகள்", tg: "VARIABLES" },
  screen: { en: "SCREEN", ta: "திரை", tg: "SCREEN" },
  noVars: {
    en: "No variables yet",
    ta: "இன்னும் மாறிகள் இல்லை",
    tg: "Innum variables illa",
  },
  noOutput: {
    en: "Nothing on the screen yet...",
    ta: "திரையில் இன்னும் எதுவும் இல்லை...",
    tg: "Screen-la innum onnum illa...",
  },
  line: { en: "line", ta: "வரி", tg: "line" },
  yes: { en: "YES road", ta: "ஆம் பாதை", tg: "YES road" },
  no: { en: "NO road", ta: "இல்லை பாதை", tg: "NO road" },
  round: { en: "Round", ta: "சுற்று", tg: "Round" },
  calling: { en: "Calling", ta: "அழைப்பு", tg: "Calling" },
  returns: { en: "hands back", ta: "திருப்பித் தருகிறது", tg: "thirumba tharudhu" },
  back: { en: "Back to cartoon stage", ta: "கார்ட்டூன் மேடைக்குத் திரும்பு", tg: "Cartoon stage-ku thirumbu" },
  empty: {
    en: "This story has no scenes to play.",
    ta: "இந்தக் கதையில் இயக்க காட்சிகள் இல்லை.",
    tg: "Indha kadhaila play panna scenes illa.",
  },
  ended: { en: "The End", ta: "முற்றும்", tg: "Mudindhadhu" },
};

export function ui(key, lang) {
  const entry = UI[key];
  if (!entry) return "";
  return entry[TEXT_KEY[lang] || "en"] || entry.en;
}

// ---------------------------------------------------------------
// captions for beats that have "say": null
// ---------------------------------------------------------------
const EMOTE_EMOJI = { happy: "😊", think: "🤔", surprised: "😮", oops: "😬", cheer: "🎉" };

function autoCaption(beat, c) {
  const { who, whom, prop, count, lang } = c;
  const k = TEXT_KEY[lang] || "en";
  const pick = (en, ta, tg) => ({ en, ta, tg }[k]);
  const emoji = prop ? prop.emoji : "";

  switch (beat.action) {
    case "enter":
      return pick(`${who} walks in.`, `${who} உள்ளே வருகிறார்.`, `${who} ulla varraar.`);
    case "exit":
      return pick(`${who} walks away.`, `${who} வெளியே செல்கிறார்.`, `${who} veliya pogiraar.`);
    case "move":
      return pick(`${who} moves over.`, `${who} இடம் மாறுகிறார்.`, `${who} idam maarraar.`);
    case "emote": {
      const e = EMOTE_EMOJI[beat.emotion] || "😊";
      if (beat.emotion === "think")
        return pick(`${e} ${who} is thinking...`, `${e} ${who} யோசிக்கிறார்...`, `${e} ${who} yosikkiraar...`);
      if (beat.emotion === "surprised")
        return pick(`${e} ${who} is surprised!`, `${e} ${who} ஆச்சரியப்படுகிறார்!`, `${e} ${who} aacharyappadraar!`);
      if (beat.emotion === "oops")
        return pick(`${e} Oops!`, `${e} ஐயோ!`, `${e} Aiyo!`);
      if (beat.emotion === "cheer")
        return pick(`${e} ${who} cheers!`, `${e} ${who} மகிழ்ச்சியில் குதிக்கிறார்!`, `${e} ${who} sandhoshama kudhikkiraar!`);
      return pick(`${e} ${who} is happy.`, `${e} ${who} மகிழ்ச்சியாக இருக்கிறார்.`, `${e} ${who} happy-a irukkiraar.`);
    }
    case "give":
      if (c.fromWorld)
        return pick(
          `${whom} receives ${count} ${emoji}.`,
          `${whom} ${count} ${emoji} பெறுகிறார்.`,
          `${whom} ${count} ${emoji} vaangraar.`
        );
      return pick(
        `${who} gives ${count} ${emoji} to ${whom}.`,
        `${who} ${whom}-க்கு ${count} ${emoji} கொடுக்கிறார்.`,
        `${who} ${whom}-ku ${count} ${emoji} kodukkiraar.`
      );
    case "take":
      return pick(
        `${who} gives away ${count} ${emoji}.`,
        `${who} ${count} ${emoji}-ஐ கொடுத்துவிடுகிறார்.`,
        `${who} ${count} ${emoji}-a koduthuduraar.`
      );
    case "merge":
      return pick(
        `${c.parts} put their ${emoji} together for ${whom}: ${count}.`,
        `${c.parts} தங்கள் ${emoji}-ஐ ${whom}-க்காக சேர்க்கிறார்கள்: ${count}.`,
        `${c.parts} avanga ${emoji}-a ${whom}-kaaga serkkiraanga: ${count}.`
      );
    case "decide":
      return pick(
        c.result ? "The answer is YES, so we take that road." : "The answer is NO, so we take the other road.",
        c.result ? "பதில் ஆம், அதனால் அந்தப் பாதையில் போகிறோம்." : "பதில் இல்லை, அதனால் மற்றொரு பாதையில் போகிறோம்.",
        c.result ? "Badhil YES, adhanala andha road-la pogirom." : "Badhil NO, adhanala innoru road-la pogirom."
      );
    case "repeat":
      return pick("Another round of the loop.", "லூப்பின் மற்றொரு சுற்று.", "Loop-oda innoru round.");
    case "call":
      return pick(
        `Calling ${c.name}().`,
        `${c.name}() ஐ அழைக்கிறோம்.`,
        `${c.name}()-a koopidrom.`
      );
    case "return":
      return pick(
        `${c.name}() hands back ${c.value}.`,
        `${c.name}() ${c.value}-ஐ திருப்பித் தருகிறது.`,
        `${c.name}() ${c.value}-a thirumba tharudhu.`
      );
    case "show":
      return pick(`📺 ${c.value}`, `📺 ${c.value}`, `📺 ${c.value}`);
    default:
      return "";
  }
}

// ---------------------------------------------------------------
// the variables board: the latest value of every variable up to an event
// ---------------------------------------------------------------
const VAR_EVENTS = new Set(["assign", "update", "input", "list"]);

function boardAt(timeline, cursor) {
  const vars = new Map();
  const output = [];

  for (let i = 0; i <= cursor && i < timeline.length; i += 1) {
    const event = timeline[i];
    if (!event) continue;

    if (VAR_EVENTS.has(event.type) && event.name) {
      vars.set(event.name, { name: event.name, value: String(event.value ?? ""), vtype: event.vtype || "" });
    } else if (event.type === "print") {
      output.push(String(event.text ?? ""));
    }
  }

  return { vars: [...vars.values()], output };
}

function changedBetween(timeline, from, to) {
  const names = [];
  for (let i = from + 1; i <= to && i < timeline.length; i += 1) {
    const event = timeline[i];
    if (event && VAR_EVENTS.has(event.type) && event.name) names.push(event.name);
  }
  return names;
}

// ---------------------------------------------------------------
// build all frames
// ---------------------------------------------------------------
export function buildFrames(story, lang) {
  const screenplay = story && story.screenplay;
  const timeline = (story && Array.isArray(story.timeline) && story.timeline) || [];

  if (!screenplay || !Array.isArray(screenplay.scenes) || screenplay.scenes.length === 0) {
    return { frames: [], actors: [], props: [], title: "" };
  }

  const actors = Array.isArray(screenplay.actors) ? screenplay.actors : [];
  const props = Array.isArray(screenplay.props) ? screenplay.props : [];
  const actorById = new Map(actors.map((a) => [a.id, a]));
  const propById = new Map(props.map((p) => [p.id, p]));

  const actorName = (id) => {
    if (id === "teacher") return nameIn(TEACHER_NAME, lang);
    if (id === "world") return "";
    const actor = actorById.get(id);
    return actor ? nameIn(actor.name, lang) || id : id || "";
  };

  const evOf = (ref) => (ref && Number.isInteger(ref.ev) ? ref.ev : null);
  const countOf = (ref) => {
    const index = evOf(ref);
    if (index === null) return 0;
    const n = numberOf(timeline[index]);
    return n === null ? 0 : Math.max(0, Math.round(n));
  };

  // mutable story state, copied into every frame
  let onStage = []; // [{ id, pos, mood }]
  let holdings = {}; // { actorId: { propId: count } }
  let teacherMood = "happy";
  let cursor = -1;
  let previousCursor = -1;

  const frames = [];
  const sceneTotal = screenplay.scenes.length;

  const findStage = (id) => onStage.find((entry) => entry.id === id);

  const ensureOnStage = (id, pos = "center") => {
    if (id === "teacher" || id === "world" || !actorById.has(id)) return;
    if (!findStage(id)) onStage.push({ id, pos, mood: null });
  };

  const addHolding = (id, propId, amount) => {
    if (!id || id === "teacher" || id === "world") return;
    const row = holdings[id] || (holdings[id] = {});
    row[propId] = Math.max(0, (row[propId] || 0) + amount);
    if (row[propId] === 0) delete row[propId];
  };

  const setHolding = (id, propId, amount) => {
    if (!id || id === "teacher" || id === "world") return;
    const row = holdings[id] || (holdings[id] = {});
    if (amount <= 0) delete row[propId];
    else row[propId] = amount;
  };

  screenplay.scenes.forEach((scene, sceneIndex) => {
    const beats = Array.isArray(scene.beats) ? scene.beats : [];
    const refs = Array.isArray(scene.ref) ? scene.ref.filter((n) => Number.isInteger(n)) : [];
    const lastRef = refs.length ? Math.max(...refs) : -1;
    const sceneTitle = pickText(scene.title, lang, timeline);

    // a new scene starts with calm faces
    onStage.forEach((entry) => {
      entry.mood = null;
    });
    teacherMood = "happy";

    let sceneLine = refs.length && timeline[refs[0]] ? timeline[refs[0]].line || null : null;

    beats.forEach((beat, beatIndex) => {
      if (!beat || typeof beat !== "object") return;

      const isLastBeat = beatIndex === beats.length - 1;
      const fly = [];
      const active = [];
      let banner = null;
      let speaker = null;
      let ev = null;
      let eventForLine = null;

      const who = beat.who;
      const nameWho = actorName(who);

      switch (beat.action) {
        case "speak":
          ensureOnStage(who);
          speaker = who;
          active.push(who);
          break;

        case "enter":
          if (actorById.has(who)) {
            const existing = findStage(who);
            if (existing) existing.pos = beat.at || existing.pos;
            else onStage.push({ id: who, pos: beat.at || "center", mood: null });
          }
          active.push(who);
          break;

        case "exit":
          onStage = onStage.filter((entry) => entry.id !== who);
          break;

        case "move": {
          ensureOnStage(who);
          const entry = findStage(who);
          if (entry && beat.to) entry.pos = beat.to;
          active.push(who);
          break;
        }

        case "emote": {
          if (who === "teacher") teacherMood = beat.emotion || "happy";
          else {
            ensureOnStage(who);
            const entry = findStage(who);
            if (entry) entry.mood = beat.emotion || null;
          }
          active.push(who);
          break;
        }

        case "give": {
          const prop = propById.get(beat.prop);
          const count = countOf(beat.amount);
          ev = evOf(beat.amount);
          ensureOnStage(beat.to);

          if (prop) {
            const fromWorld = beat.from === "world" || beat.from === "teacher";
            const target = actorById.get(beat.to);
            const event = ev !== null ? timeline[ev] : null;
            const sameVariable = Boolean(target && target.binds && event && event.name === target.binds);

            if (fromWorld) {
              // the number comes from the real run: if it IS this character's variable, set it exactly
              if (sameVariable) setHolding(beat.to, prop.id, count);
              else addHolding(beat.to, prop.id, count);
            } else {
              addHolding(beat.from, prop.id, -count);
              addHolding(beat.to, prop.id, count);
            }

            fly.push({ emoji: prop.emoji, from: beat.from, to: beat.to, count });
          }

          active.push(beat.from, beat.to);
          break;
        }

        case "take": {
          const prop = propById.get(beat.prop);
          const count = countOf(beat.amount);
          ev = evOf(beat.amount);

          if (prop) {
            addHolding(beat.who, prop.id, -count);
            fly.push({ emoji: prop.emoji, from: beat.who, to: "world", count });
          }

          active.push(who);
          break;
        }

        case "merge": {
          const prop = propById.get(beat.prop);
          const parts = Array.isArray(beat.parts) ? beat.parts : [];
          ensureOnStage(beat.to);
          let total = 0;

          parts.forEach((part) => {
            const count = countOf(part.amount);
            const index = evOf(part.amount);
            if (index !== null) ev = ev === null ? index : Math.max(ev, index);
            total += count;

            if (prop) fly.push({ emoji: prop.emoji, from: part.from, to: beat.to, count });
            active.push(part.from);
          });

          // the originals stay where they are: only copies flow into the result
          if (prop) setHolding(beat.to, prop.id, total);
          active.push(beat.to);
          break;
        }

        case "decide": {
          ev = evOf({ ev: beat.ev });
          const event = ev !== null ? timeline[ev] : null;
          if (event) banner = { kind: "decide", cond: event.cond || "", result: event.result === true };
          ensureOnStage(who);
          active.push(who);
          break;
        }

        case "repeat": {
          ev = evOf({ ev: beat.ev });
          const event = ev !== null ? timeline[ev] : null;
          if (event) {
            banner = {
              kind: "repeat",
              label: String(event.cond || event.value || event.name || "").slice(0, 80),
            };
          }
          ensureOnStage(who);
          active.push(who);
          break;
        }

        case "call": {
          ev = evOf({ ev: beat.ev });
          const event = ev !== null ? timeline[ev] : null;
          if (event) {
            const args = Array.isArray(event.args) ? event.args.map((a) => `${a.name}=${a.value}`).join(", ") : "";
            banner = { kind: "call", name: event.name || "", args };
          }
          ensureOnStage(who);
          active.push(who);
          break;
        }

        case "return": {
          ev = evOf({ ev: beat.ev });
          const event = ev !== null ? timeline[ev] : null;
          if (event) banner = { kind: "return", name: event.name || "", value: String(event.value ?? "") };
          ensureOnStage(who);
          active.push(who);
          break;
        }

        case "show": {
          ev = evOf({ ev: beat.ev });
          const event = ev !== null ? timeline[ev] : null;
          if (event) {
            banner = {
              kind: "show",
              name: event.type === "print" ? "" : event.name || "",
              value: String(valueOf(event)),
              isPrint: event.type === "print",
            };
          }
          ensureOnStage(who);
          active.push(who);
          break;
        }

        default:
          break;
      }

      // an error event shows a red board
      if (ev !== null && timeline[ev] && timeline[ev].type === "error") {
        banner = { kind: "error", message: String(timeline[ev].message || timeline[ev].value || "") };
      }

      // which event does this beat belong to? (reveals variables, picks the code line)
      if (ev !== null) {
        eventForLine = ev;
        cursor = Math.max(cursor, ev);
      }
      if (isLastBeat && lastRef >= 0) cursor = Math.max(cursor, lastRef);

      if (eventForLine !== null && timeline[eventForLine] && timeline[eventForLine].line) {
        sceneLine = timeline[eventForLine].line;
      }

      // ----- words -----
      const say = beat.say && typeof beat.say === "object" ? beat.say : null;
      let caption = say ? pickText(say, lang, timeline) : "";
      const speech = say ? pickSpeech(say, lang, timeline) : "";
      const generated = !caption;

      if (generated) {
        const refEvent = ev !== null ? timeline[ev] : null;
        const prop = propById.get(beat.prop);
        const firstFly = fly[0];
        let total = 0;
        if (beat.action === "merge") total = (beat.parts || []).reduce((sum, part) => sum + countOf(part.amount), 0);

        caption = autoCaption(beat, {
          lang,
          who: nameWho,
          whom: actorName(beat.to),
          prop,
          count: beat.action === "merge" ? total : firstFly ? firstFly.count : 0,
          fromWorld: beat.from === "world" || beat.from === "teacher",
          parts: (beat.parts || []).map((part) => actorName(part.from)).filter(Boolean).join(" + "),
          result: refEvent ? refEvent.result === true : false,
          name: refEvent ? refEvent.name || "" : "",
          value: refEvent ? String(valueOf(refEvent)) : "",
        });
      }

      const board = boardAt(timeline, cursor);
      const changed = changedBetween(timeline, previousCursor, cursor);
      previousCursor = cursor;

      frames.push({
        index: frames.length,
        sceneIndex,
        sceneTotal,
        beatIndex,
        sceneStart: beatIndex === 0,
        setting: scene.setting || screenplay.setting || "classroom",
        sceneTitle,
        action: beat.action,
        speaker,
        speakerName: speaker ? actorName(speaker) : "",
        caption,
        captionIsGenerated: generated,
        speech,
        line: sceneLine,
        banner,
        fly,
        active: [...new Set(active.filter(Boolean))],
        teacherMood,
        stage: onStage
          .map((entry, order) => ({ ...entry, order }))
          .sort((a, b) => (POS_ORDER[a.pos] ?? 1) - (POS_ORDER[b.pos] ?? 1) || a.order - b.order)
          .map(({ id, pos, mood }) => ({ id, pos, mood })),
        holdings: JSON.parse(JSON.stringify(holdings)),
        vars: board.vars,
        changed,
        output: board.output,
      });
    });
  });

  return {
    frames,
    actors,
    props,
    title: pickText(screenplay.title, lang, timeline),
  };
}

// How long a frame stays on screen when the voice is off or has nothing to say
export function silentDelay(frame, speed) {
  const length = Math.min(frame.caption.length, 160);
  const base = frame.speech ? speed.ms : Math.round(speed.ms * 0.7);
  return base + length * speed.read;
}
