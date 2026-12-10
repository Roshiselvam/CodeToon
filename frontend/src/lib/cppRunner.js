// Runs C++ in the browser using a patched copy of the clang.js worker
// (see scripts/setup-clang.mjs).
// runCpp(code, { input, timeoutMs, onUpdate, onNeedInput, onFinish })
//   -> { stop, cancel, sendInput, sendEof }

import { canBlockForInput, createInputChannel } from "./inputBridge";

const BASE_URL = import.meta.env.BASE_URL;
const ASSET_PATH = `${window.location.origin}${BASE_URL}clang`;
const WORKER_URL = `${BASE_URL}clang/worker.js`;

const LOAD_TIMEOUT_MS = 180000;
const COMPILE_TIMEOUT_MS = 60000;

let session = null;

function stripAnsi(text) {
  return text.replace(/\x1b\[[0-9;]*[A-Za-z]/g, "");
}

function killSession() {
  if (session) {
    session.worker.terminate();
    session = null;
  }
}

function createSession() {
  const worker = new Worker(WORKER_URL);
  const channel = new MessageChannel();
  const port = channel.port1;
  const state = { worker, port, handler: null, ready: null };
  let settled = false;

  state.ready = new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error("Loading the C++ compiler took too long."));
    }, LOAD_TIMEOUT_MS);

    port.onmessage = (event) => {
      const data = event.data;
      if (data.id === "ready") {
        settled = true;
        clearTimeout(timer);
        resolve();
      } else if (state.handler) {
        state.handler(data);
      }
    };

    worker.onerror = (event) => {
      const message = event.message || "The C++ compiler stopped unexpectedly.";
      if (!settled) {
        clearTimeout(timer);
        reject(new Error(message));
      } else if (state.handler) {
        state.handler({ id: "crash", message });
      }
    };
  });

  worker.postMessage(
    { id: "constructor", payload: { port: channel.port2, path: ASSET_PATH } },
    [channel.port2]
  );

  return state;
}

export function runCpp(
  code,
  { input = "", timeoutMs = 5000, onUpdate, onNeedInput, onFinish }
) {
  const name = `p${Date.now()}`;
  const stdin = input && !input.endsWith("\n") ? `${input}\n` : input;
  const channel = canBlockForInput() ? createInputChannel() : null;

  let finished = false;
  let waiting = false;
  let stage = "loading";
  let compileText = "";
  let programText = "";
  let runTimer = null;
  let compileTimer = null;
  let elapsed = 0;
  let segmentStart = 0;

  function clearTimers() {
    clearTimeout(runTimer);
    clearTimeout(compileTimer);
  }

  function finish(result) {
    if (finished) return;
    finished = true;
    waiting = false;
    clearTimers();
    if (session) session.handler = null;
    onFinish(result);
  }

  // The time limit only counts while the program is actually running,
  // not while it waits for the user to type.
  function startRunTimer() {
    segmentStart = Date.now();
    clearTimeout(runTimer);
    runTimer = setTimeout(handleTimeout, Math.max(timeoutMs - elapsed, 500));
  }

  function pauseRunTimer() {
    clearTimeout(runTimer);
    elapsed += Date.now() - segmentStart;
  }

  function handleTimeout() {
    if (finished) return;
    killSession();
    finish({
      status: "error",
      text:
        `${programText.trimEnd()}\n\n` +
        `Time limit exceeded (${Math.round(timeoutMs / 1000)} seconds). ` +
        "Check your code for an infinite loop.",
    });
  }

  function onChunk(raw) {
    const clean = stripAnsi(raw);

    if (stage === "compiling") {
      // The compiler prints "> <name>.wasm" right before the program starts
      if (new RegExp(`^>\\s*${name}\\.wasm\\s*$`, "m").test(clean)) {
        stage = "running";
        clearTimeout(compileTimer);
        startRunTimer();
        onUpdate("");
        return;
      }

      // Ignore the compiler's own progress messages
      const trimmed = clean.trim();
      if (!trimmed || trimmed.startsWith(">") || trimmed === "done.") return;

      compileText += clean;
      return;
    }

    if (stage === "running") {
      programText += clean;
      onUpdate(programText);
    }
  }

  function onDone(data) {
    if (data.ok) {
      finish({
        status: "success",
        text: programText.trimEnd() || "Program finished with no output.",
      });
    } else if (stage === "compiling") {
      const text = compileText
        .split(`${name}.cc`)
        .join("main.cpp")
        .replace(/^Error: process exited with code \d+\s*$/gm, "")
        .trim();
      finish({
        status: "error",
        text: `Compilation failed.\n\n${text || data.error || ""}`.trimEnd(),
      });
    } else {
      finish({
        status: "error",
        text:
          programText.trimEnd() ||
          data.error ||
          "The program stopped with an error.",
      });
    }
  }

  function handleMessage(data) {
    if (finished) return;

    if (data.id === "write") {
      onChunk(String(data.data));
    } else if (data.id === "needInput") {
      pauseRunTimer();
      waiting = true;
      if (onNeedInput) onNeedInput();
    } else if (data.id === "done") {
      onDone(data);
    } else if (data.id === "crash") {
      killSession();
      finish({
        status: "error",
        text:
          `${programText.trimEnd()}\n\nThe C++ runner crashed: ${data.message}`.trim(),
      });
    }
  }

  if (!session) {
    session = createSession();
    onUpdate(
      "Preparing the C++ compiler...\n" +
        "First time only: about 60 MB is downloaded, then your browser keeps it."
    );
  } else {
    onUpdate("Compiling...");
  }

  const current = session;

  current.ready
    .then(() => {
      if (finished) return;

      stage = "compiling";
      onUpdate("Compiling...");
      current.handler = handleMessage;

      compileTimer = setTimeout(() => {
        killSession();
        finish({
          status: "error",
          text: "Compiling took too long and was stopped.",
        });
      }, COMPILE_TIMEOUT_MS);

      current.port.postMessage({
        id: "run",
        payload: { name, code, stdin, sab: channel ? channel.sab : null },
      });
    })
    .catch((error) => {
      killSession();
      finish({
        status: "error",
        text:
          `Could not load the C++ compiler.\n${error.message}\n\n` +
          "Check that the setup script was run and that public/clang exists.",
      });
    });

  return {
    stop() {
      if (finished) return;
      killSession();
      finish({
        status: "info",
        text: `${programText.trimEnd()}\n\nStopped.`.trim(),
      });
    },

    cancel() {
      if (finished) return;
      finished = true;
      clearTimers();
      killSession();
    },

    // Send one typed line to the waiting program
    sendInput(text) {
      if (finished || !waiting || !channel) return;
      waiting = false;
      programText += `${text}\n`; // echo, like a terminal
      onUpdate(programText);
      channel.sendLine(text);
      startRunTimer();
    },

    // Tell the waiting program there is no more input
    sendEof() {
      if (finished || !waiting || !channel) return;
      waiting = false;
      channel.sendEof();
      startRunTimer();
    },
  };
}