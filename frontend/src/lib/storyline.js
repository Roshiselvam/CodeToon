import { line } from "./storyText";

const MAX_VALUE = 40;

export function clip(text, limit = MAX_VALUE) {
  const value = String(text ?? "");
  return value.length > limit ? `${value.slice(0, limit - 1)}…` : value;
}

// A short plain-English description of a recorded value
export function plainText(node) {
  if (!node) return "";
  if (node.items) return `a ${node.t} of ${node.n} item${node.n === 1 ? "" : "s"}`;
  if (node.pairs) return `a dict of ${node.n} item${node.n === 1 ? "" : "s"}`;
  return node.r;
}

// A scene with nothing special happening
export function makeBeat(partial = {}) {
  return {
    kind: "line",
    mood: "happy",
    actor: "toony", // which character acts
    scene: null, // { type: "loop" | "decision", ... }
    text: "", // the caption
    say: "", // what the voice reads
    line: null, // the line that just ran (highlighted in the editor)
    isError: false,
    frameIdx: -1, // which room the crate changes happen in
    newVars: [],
    changedVars: [],
    pushed: false, // a function room just opened
    popped: false, // a function room just closed
    added: "", // text that just appeared on the screen
    struct: null, // a stack action: { key, name, op, value, n }
    ...partial,
  };
}

function withText(beat, parts) {
  beat.text = parts.map((part) => part.text).join(" ");
  beat.say = parts.map((part) => part.say).join(" ");
  return beat;
}

function lineOf(trace, n) {
  const source = trace && trace.source ? trace.source.split("\n") : [];
  return String(source[n - 1] || "").trim();
}

const isList = (node) => Boolean(node && node.t === "list" && node.items);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const whoForNode = (node) => (node.pairs ? "lockey" : node.items ? "shelfy" : "toony");

// What happened to a list between two steps: push at the end, pop from the end, pop from the front
export function listOp(a, b) {
  if (!isList(a) || !isList(b)) return null;

  if (b.n === a.n + 1) {
    for (let i = 0; i < a.items.length && i < b.items.length; i += 1) {
      if (!same(a.items[i], b.items[i])) return null;
    }
    return { type: "push", value: a.n < b.items.length ? b.items[a.n] : null };
  }

  if (b.n === a.n - 1) {
    let fromEnd = true;
    for (let i = 0; i < b.items.length && i < a.items.length; i += 1) {
      if (!same(a.items[i], b.items[i])) {
        fromEnd = false;
        break;
      }
    }
    if (fromEnd) {
      return { type: "pop", value: b.n < a.items.length ? a.items[b.n] : null };
    }

    let fromFront = true;
    for (let i = 0; i < b.items.length && i + 1 < a.items.length; i += 1) {
      if (!same(a.items[i + 1], b.items[i])) {
        fromFront = false;
        break;
      }
    }
    if (fromFront) return { type: "popfront", value: a.items[0] };
  }

  return null;
}

// Scan the whole recording: how lists are used, and which lap each loop line is on
export function analyzeTrace(trace) {
  const steps = trace.steps || [];
  const kinds = trace.kinds || {};
  const lists = {};

  for (let p = 1; p < steps.length; p += 1) {
    const prev = steps[p - 1];
    const cur = steps[p];
    const idx = Math.min(prev.stack.length, cur.stack.length) - 1;
    const a = prev.stack[idx];
    const b = cur.stack[idx];

    if (!a || !b || a.name !== b.name) continue;

    for (const [name, node] of Object.entries(b.vars)) {
      const op = listOp(a.vars[name], node);
      if (!op) continue;

      const key = `${b.name}|${name}`;
      lists[key] = lists[key] || { endPop: false, frontPop: false, firstPop: -1 };

      if (op.type === "pop") {
        lists[key].endPop = true;
        if (lists[key].firstPop < 0) lists[key].firstPop = p;
      }
      if (op.type === "popfront") lists[key].frontPop = true;
    }
  }

  const laps = [];
  const counter = {};

  steps.forEach((step, p) => {
    const frame = step.stack[step.stack.length - 1];
    const key = `${frame ? frame.name : ""}|${step.line}`;
    const kind = kinds[step.line];
    const next = steps[p + 1];

    counter[key] = (counter[key] || 0) + 1;
    laps[p] = counter[key];

    // The loop is over: start counting from zero if it runs again
    if (kind && (kind.k === "for" || kind.k === "while") && (!next || next.line !== kind.body)) {
      counter[key] = 0;
    }
  });

  return { lists, laps };
}

// A list is drawn as a stack bottle when it is named "stack",
// or when the program takes items off its end (and never off its front)
export function isStack(analysis, frameName, varName, node) {
  if (!isList(node)) return false;
  if (/queue|deque/i.test(varName)) return false;
  if (/stack/i.test(varName)) return true;

  const info = analysis && analysis.lists ? analysis.lists[`${frameName}|${varName}`] : null;
  return Boolean(info && info.endPop && !info.frontPop);
}

// Scene number p shows the program after step p-1 has run
export function buildBeat(steps, p, trace, lang, analysis) {
  const cur = steps[p];
  if (!cur) return makeBeat({ kind: "empty" });

  if (p === 0) {
    if (cur.ev === "end") {
      return withText(makeBeat({ kind: "start", mood: "think" }), [line(lang, "nothing")]);
    }

    return withText(makeBeat({ kind: "start", mood: "cheer" }), [line(lang, "start")]);
  }

  const prev = steps[p - 1];
  const kinds = (trace && trace.kinds) || {};
  const kind = kinds[prev.line] || null;

  // A crash
  if (cur.ev === "error") {
    const lastLine = trace?.error ? trace.error.trim().split("\n").pop() : "";

    return withText(
      makeBeat({ kind: "error", mood: "oops", actor: "oopsy", line: cur.line, isError: true }),
      [line(lang, "error", { who: "oopsy", line: cur.line, msg: clip(lastLine, 120) })]
    );
  }

  const beat = makeBeat({ line: prev.line });
  const parts = [];
  const prevDepth = prev.stack.length;
  const curDepth = cur.stack.length;
  const sameDepth = prevDepth === curDepth;
  const added = trace && cur.o > prev.o ? trace.output.slice(prev.o, cur.o) : "";

  let actor = null; // chosen by the kind of line
  let quiet = false; // do not describe variable changes
  let skipPrinted = false;

  beat.added = added;

  // What kind of line just ran?
  if (kind && sameDepth && (kind.k === "for" || kind.k === "while")) {
    const lap = (analysis && analysis.laps && analysis.laps[p - 1]) || 1;
    const entering = cur.line === kind.body;

    actor = "loopy";
    quiet = true;
    beat.mood = "cheer";

    if (entering) {
      let varText = "";

      if (kind.target) {
        const node = cur.stack[curDepth - 1]?.vars?.[kind.target];
        if (node) varText = `${kind.target} = ${clip(plainText(node), 24)}`;
      }

      beat.scene = { type: "loop", lap, finished: false };
      parts.push(line(lang, "loopLap", { who: "loopy", lap, varText }));
    } else {
      const laps = Math.max(lap - 1, 0);
      beat.scene = { type: "loop", lap: laps, finished: true };
      parts.push(line(lang, "loopDone", { who: "loopy", laps }));
    }
  } else if (kind && sameDepth && kind.k === "if") {
    const result = cur.line === kind.body;
    const cond = lineOf(trace, prev.line).replace(/:\s*$/, "");

    actor = "signy";
    quiet = true;
    beat.mood = result ? "cheer" : "think";
    beat.scene = { type: "decision", cond, result };
    parts.push(line(lang, result ? "ifTrue" : "ifFalse", { who: "signy", cond }));
  } else if (kind && sameDepth && kind.k === "def") {
    actor = "funky";
    quiet = true;
    beat.mood = "cheer";
    parts.push(line(lang, "defBuild", { who: "funky", name: kind.name }));
  } else if (kind && sameDepth && kind.k === "class") {
    actor = "funky";
    quiet = true;
    beat.mood = "cheer";
    parts.push(line(lang, "classBuild", { who: "funky", name: kind.name }));
  } else if (kind && sameDepth && kind.k === "import") {
    actor = "toony";
    quiet = true;
    beat.mood = "cheer";
    parts.push(line(lang, "importTool", { who: "toony" }));
  } else if (kind && sameDepth && kind.input && added) {
    actor = "mailo";
    skipPrinted = true;
    beat.mood = "cheer";
    parts.push(
      line(lang, "inputMail", { who: "mailo", value: clip(added.trim() || "…", 60) })
    );
  }

  let noteActor = null;

  if (curDepth > prevDepth) {
    // A function was called: a new room opens
    const room = cur.stack[curDepth - 1];
    const args = Object.entries(room.vars)
      .map(([name, node]) => `${name} = ${clip(plainText(node), 24)}`)
      .join(", ");

    actor = "funky";
    beat.pushed = true;
    beat.mood = "cheer";
    beat.frameIdx = curDepth - 1;
    beat.newVars = Object.keys(room.vars);

    parts.push(line(lang, "callOpen", { who: "funky", name: room.name, args }));
  } else {
    if (curDepth < prevDepth) {
      // A function finished: its room closes
      const gone = prev.stack[prevDepth - 1];

      actor = "funky";
      beat.popped = true;
      beat.mood = "happy";

      parts.push(
        line(lang, "callClose", {
          who: "funky",
          name: gone.name,
          ret: prev.ev === "return" ? clip(plainText(prev.ret)) : "",
        })
      );
    }

    // Which crates are new or changed in the room that is still open?
    const idx = Math.min(prevDepth, curDepth) - 1;
    const roomPrev = prev.stack[idx];
    const roomCur = cur.stack[idx];
    const sameRoom = Boolean(roomPrev && roomCur && roomPrev.name === roomCur.name);
    const before = sameRoom ? roomPrev.vars : {};
    const after = roomCur ? roomCur.vars : {};
    const notes = [];

    beat.frameIdx = idx;

    for (const [name, node] of Object.entries(after)) {
      const old = before[name];
      const key = `${roomCur.name}|${name}`;
      const stack = isStack(analysis, roomCur.name, name, node);
      const who = stack ? "shelfy" : whoForNode(node);

      if (!old) {
        if (stack && !beat.struct) {
          beat.struct = { key, name, op: "create", value: null, n: node.n };
          notes.push({
            who,
            part: line(lang, node.n > 0 ? "stackCreateFilled" : "stackCreate", {
              who,
              name,
              count: node.n,
            }),
          });
        } else {
          beat.newVars.push(name);
          if (!quiet) {
            notes.push({
              who,
              part: line(lang, "newVar", { who, name, value: clip(plainText(node)) }),
            });
          }
        }
      } else if (!same(old, node)) {
        const op = stack && !beat.struct ? listOp(old, node) : null;
        const valueText = op && op.value ? clip(plainText(op.value)) : "…";

        if (op && op.type === "push") {
          beat.struct = { key, name, op: "push", value: op.value, n: node.n };
          notes.push({
            who,
            part: line(lang, "stackPush", { who, name, value: valueText, size: node.n }),
          });
        } else if (op && op.type === "pop") {
          beat.struct = { key, name, op: "pop", value: op.value, n: node.n };
          notes.push({
            who,
            part: line(lang, "stackPop", {
              who,
              name,
              value: valueText,
              size: node.n,
              first: analysis?.lists?.[key]?.firstPop === p,
            }),
          });
        } else {
          beat.changedVars.push(name);
          if (!quiet) {
            notes.push({
              who,
              part: line(lang, "changed", {
                name,
                from: clip(plainText(old)),
                to: clip(plainText(node)),
              }),
            });
          }
        }
      }
    }

    if (notes.length > 0) {
      beat.mood = "cheer";
      noteActor = notes[0].who;
    }

    const noteParts = notes.map((note) => note.part);

    if (noteParts.length > 3) {
      parts.push(...noteParts.slice(0, 3), line(lang, "more"));
    } else {
      parts.push(...noteParts);
    }
  }

  // Something was printed
  if (added && !skipPrinted) {
    beat.mood = "cheer";
    parts.push(line(lang, "printed", { who: "mailo", value: clip(added.trim() || "…", 60) }));
    if (!actor && !noteActor) actor = "mailo";
  }

  // Nothing visible happened
  if (parts.length === 0) {
    if (cur.ev === "return") {
      beat.mood = "think";
      actor = "funky";
      parts.push(line(lang, "packing", { who: "funky", ret: clip(plainText(cur.ret)) }));
    } else {
      beat.mood = "think";
      parts.push({
        text:
          lang === "tamil"
            ? "இந்த வரியைச் சரிபார்த்து, அடுத்ததற்குப் போகிறோம்."
            : lang === "tanglish"
              ? "Indha line-a check panni, adutha line-ku povom."
              : "Checking this line, then moving on.",
        say:
          lang === "tamil"
            ? "இந்த வரியைச் சரிபார்த்து, அடுத்ததற்குப் போகிறோம்."
            : lang === "tanglish"
              ? "இந்த லைன்-ஐ செக் பண்ணி, அடுத்ததுக்கு போவோம்."
              : "Checking this line, then moving on.",
      });
    }
  }

  if (cur.ev === "end") {
    beat.mood = "cheer";
    parts.push(line(lang, "end"));
  }

  if (trace?.truncated && p === steps.length - 1) {
    parts.push(line(lang, "truncated"));
  }

  beat.actor = actor || noteActor || "toony";
  return withText(beat, parts);
}