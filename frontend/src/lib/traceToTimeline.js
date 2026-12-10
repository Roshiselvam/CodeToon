// Converts a trace from traceRunner.js into the "timeline" the story API expects.
// Supported: variables (=, +=, ...), print, if / elif / else, for and while loops.
// Anything else returns { ok: false, reason } instead of guessing.

const MAX_EVENTS = 60; // same limit as the backend (LIMITS.events in screenplay.js)

const ASSIGN_KINDS = new Set(["assign", "augassign", "annassign"]);
const FLOW_KINDS = new Set(["if", "for", "while"]);
const SKIP_KINDS = new Set(["pass", "break", "continue"]);

function isLiteral(text) {
  return (
    /^-?\d+(\.\d+)?$/.test(text) ||
    /^(["']).*\1$/.test(text) ||
    /^(True|False|None)$/.test(text)
  );
}

function topFrame(step) {
  const stack = step && step.stack;
  return stack && stack.length ? stack[stack.length - 1] : null;
}

function fail(reason) {
  return { ok: false, timeline: [], reason };
}

// "    elif age >= 13:  # teen" -> "age >= 13"
function conditionOf(lineText) {
  return lineText
    .trim()
    .replace(/^(?:el)?if\b\s*/, "")
    .replace(/\s*:\s*(?:#.*)?$/, "")
    .trim();
}

// "for i in range(3):" -> "for i in range(3)"
function headerOf(lineText) {
  return lineText
    .trim()
    .replace(/\s*:\s*(?:#.*)?$/, "")
    .trim();
}

export function traceToTimeline({ trace, code }) {
  if (!trace || !Array.isArray(trace.steps) || typeof code !== "string") {
    return fail("There is no trace to turn into a story.");
  }
  if (trace.error) {
    return fail("Stories for programs that stop with an error are not supported yet.");
  }
  if (trace.truncated) {
    return fail("The program ran too long to make a story.");
  }

  const lines = code.split("\n");
  const steps = trace.steps;
  const output = trace.output || "";
  const kinds = trace.kinds || {};
  const timeline = [];

  // loop line number -> how many rounds have started in the current run of that loop
  const rounds = {};
  // line number of the previous line step (null at the start)
  let prevLine = null;

  // The last step is the "end" step, so each line step is compared with the next one.
  for (let s = 0; s < steps.length - 1; s++) {
    const step = steps[s];
    const next = steps[s + 1];

    if (step.ev !== "line") continue;

    if (step.stack.length > 1 || next.stack.length > 1) {
      return fail("Stories for programs with functions are not supported yet.");
    }

    const kind = kinds[String(step.line)];
    const kindName = kind ? kind.k : "unknown";
    const before = (topFrame(step) || {}).vars || {};
    const after = (topFrame(next) || {}).vars || {};

    // Lists and dictionaries have no simple value yet
    for (const name of Object.keys(after)) {
      if (typeof after[name].r !== "string") {
        return fail("Stories for programs with lists or dictionaries are not supported yet.");
      }
    }

    const lineText = lines[step.line - 1] || "";

    // A loop is "fresh" when we arrive from an earlier line, and a new round
    // when we come back from further down (the end of the body or a continue).
    const fresh = prevLine === null || prevLine < step.line;
    prevLine = step.line;

    if (SKIP_KINDS.has(kindName)) {
      // pass / break / continue change the path, which the next steps already show
      continue;
    }

    if (FLOW_KINDS.has(kindName)) {
      if (kind.body === step.line) {
        return fail(
          `Line ${step.line} has the "${kindName}" and its body on one line. Put the body on its own line to make a story.`
        );
      }

      const enteredBody = next.ev === "line" && next.line === kind.body;

      if (kindName === "if") {
        const cond = conditionOf(lineText);
        if (!cond) return fail(`Could not read the condition on line ${step.line}.`);
        timeline.push({
          type: "branch",
          line: step.line,
          cond,
          result: enteredBody,
        });
        continue;
      }

      // for / while
      if (fresh) rounds[step.line] = 0;

      if (!enteredBody) {
        // The loop is finished (the condition is false or the items ran out)
        delete rounds[step.line];
        continue;
      }

      rounds[step.line] = (rounds[step.line] || 0) + 1;

      const event = {
        type: "loop",
        line: step.line,
        cond: headerOf(lineText),
        value: String(rounds[step.line]),
      };
      if (kindName === "for" && kind.target) event.name = kind.target;
      timeline.push(event);

      // A for loop also gives its variable a new value in every round
      if (kindName === "for" && kind.target) {
        const item = after[kind.target];
        if (item) {
          timeline.push({
            type: before[kind.target] ? "update" : "assign",
            line: step.line,
            name: kind.target,
            value: item.r,
            vtype: item.t,
          });
        }
      }
      continue;
    }

    if (!kind || !(ASSIGN_KINDS.has(kind.k) || kind.k === "expr")) {
      return fail(
        `Line ${step.line} is a "${kindName}" statement, which stories do not support yet.`
      );
    }

    if (ASSIGN_KINDS.has(kind.k)) {
      let names = Object.keys(after).filter(
        (name) =>
          !before[name] ||
          before[name].r !== after[name].r ||
          before[name].t !== after[name].t
      );

      if (names.length === 0) {
        const lhs = lineText.match(
          /^\s*([A-Za-z_]\w*)\s*(?::[^=]+)?(?:\*\*|\/\/|>>|<<|[-+*\/%&|^@])?=(?!=)/
        );
        if (lhs && after[lhs[1]]) names = [lhs[1]];
      }

      if (names.length === 0) {
        return fail(`Could not tell which variable line ${step.line} changed.`);
      }

      let expr;
      if (names.length === 1) {
        const plain = lineText.match(/^\s*([A-Za-z_]\w*)\s*=(?!=)\s*(.+?)\s*$/);
        if (plain) {
          if (!isLiteral(plain[2])) expr = plain[2];
        } else {
          expr = lineText.trim();
        }
      }

      for (const name of names) {
        const event = {
          type: kind.k === "augassign" ? "update" : "assign",
          line: step.line,
          name,
          value: after[name].r,
          vtype: after[name].t,
        };
        if (expr && names.length === 1) event.expr = expr;
        timeline.push(event);
      }
    } else if (kind.print) {
      const text = output.slice(step.o, next.o).replace(/\n$/, "");
      timeline.push({ type: "print", line: step.line, text });
    }
    // A plain expression that prints nothing changes nothing, so it is skipped.
  }

  if (timeline.length === 0) {
    return fail("This program has nothing a story can show yet.");
  }

  if (timeline.length > MAX_EVENTS) {
    return fail(
      `This program makes ${timeline.length} story steps, and a story can show at most ${MAX_EVENTS}. Try fewer loop rounds.`
    );
  }

  return { ok: true, timeline, reason: "" };
}
