
const MAX_LINES = 2000;

let lineCount = 0;
let limitSent = false;
let inputLines = [];
let inputIndex = 0;
let control;
let data;
let decoder;

for (const name of [
  "fetch",
  "XMLHttpRequest",
  "WebSocket",
  "EventSource",
  "importScripts",
]) {
  try {
    self[name] = undefined;
  } catch {}
}

function format(value) {
  if (typeof value === "string") return value;
  if (value === undefined) return "undefined";
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (typeof value === "function") return `[Function ${value.name || "anonymous"}]`;
  if (typeof value === "bigint") return `${value}n`;
  if (typeof value === "symbol") return String(value);

  if (typeof value === "object" && value !== null) {
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return String(value);
    }
  }

  return String(value);
}

function send(prefix, args) {
  lineCount++;

  if (lineCount > MAX_LINES) {
    if (!limitSent) {
      limitSent = true;
      postMessage({ type: "limit" });
    }
    return;
  }

  postMessage({
    type: "log",
    text: prefix + args.map(format).join(" "),
  });
}

console.log = (...args) => send("", args);
console.info = (...args) => send("", args);
console.debug = (...args) => send("", args);
console.warn = (...args) => send("Warning: ", args);
console.error = (...args) => send("Error: ", args);

// Wait for interactive input from the OUTPUT terminal.

function requestInput(message = "") {
  // Use prefilled input first, if supplied.
  if (inputIndex < inputLines.length) {
    const answer = inputLines[inputIndex++];
    send("", [String(message) + answer]);
    return answer;
  }

  if (!control || !data) {
    throw new Error(
      "Interactive input requires SharedArrayBuffer support."
    );
  }

  Atomics.store(control, 0, 0);

  // Display the prompt BEFORE requesting input.
  if (message) {
    send("", [String(message)]);
  }

  postMessage({
    type: "needInput",
    prompt: String(message),
  });

  // Wait until the page sends input.
  Atomics.wait(control, 0, 0);

  const state = Atomics.load(control, 0);

  if (state === 2) {
    throw new Error("Input ended.");
  }

  const length = Atomics.load(control, 1);
  const answer = decoder.decode(data.slice(0, length));

  // Display only the answer; the prompt was already displayed.
  send("", [answer]);

  return answer;
}


self.prompt = (message = "") => requestInput(message);

self.alert = (message = "") => send("", [message]);

self.confirm = (message = "") => {
  const answer = requestInput(String(message) + " (yes/no): ");
  return answer.toLowerCase() === "yes";
};

onmessage = async (event) => {
  const { code, input, sab } = event.data;

  lineCount = 0;
  limitSent = false;

  inputLines = String(input || "")
    .replace(/\r/g, "")
    .split("\n");

  if (inputLines[inputLines.length - 1] === "") {
    inputLines.pop();
  }

  inputIndex = 0;

  if (sab) {
    control = new Int32Array(sab, 0, 2);
    data = new Uint8Array(sab, 8);
    decoder = new TextDecoder();
  } else {
    control = null;
    data = null;
  }

  try {
    const AsyncFunction =
      Object.getPrototypeOf(async function () {}).constructor;

    await new AsyncFunction(code)();

    postMessage({ type: "done" });
  } catch (err) {
    const message =
      err instanceof Error
        ? `${err.name}: ${err.message}`
        : String(err);

    postMessage({ type: "error", message });
  }
};
