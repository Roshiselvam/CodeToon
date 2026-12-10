
import PyWorker from "../workers/pyWorker.js?worker";
import { canBlockForInput, createInputChannel } from "./inputBridge";

const MAX_CHARS = 100000;
const LOAD_TIMEOUT_MS = 60000;

/**
 * Runs Python (Pyodide) in a Web Worker.
 * Interactive input is received through the OUTPUT terminal.
 * The execution timer pauses while waiting for input.
 */
export function runPython(
  code,
  {
    input = "",
    timeoutMs = 5000,
    onUpdate,
    onNeedInput,
    onFinish,
  }
) {
  const worker = new PyWorker();
  const channel = canBlockForInput() ? createInputChannel() : null;

  let text = "";
  let finished = false;
  let waiting = false;
  let flushTimer = null;
  let loadTimer = null;
  let runTimer = null;
  let elapsed = 0;
  let segmentStart = 0;

  function scheduleFlush() {
    if (flushTimer) return;

    flushTimer = setTimeout(() => {
      flushTimer = null;
      if (!finished) onUpdate?.(text);
    }, 50);
  }

  function clearTimers() {
    clearTimeout(loadTimer);
    clearTimeout(runTimer);
    clearTimeout(flushTimer);
  }

  function finish(status, note = "") {
    if (finished) return;

    finished = true;
    clearTimers();
    worker.terminate();

    let finalText = text;

    if (note) {
      finalText = finalText ? `${finalText}\n\n${note}` : note;
    }

    onFinish?.({ status, text: finalText });
  }

  function startRunTimer() {
    if (finished) return;

    segmentStart = Date.now();

    clearTimeout(runTimer);

    runTimer = setTimeout(() => {
      finish(
        "error",
        `Time limit reached (${timeoutMs / 1000} seconds). Your program was stopped.\n` +
          "Check for an infinite loop."
      );
    }, Math.max(timeoutMs - elapsed, 0));
  }

  function pauseRunTimer() {
    clearTimeout(runTimer);

    elapsed += Date.now() - segmentStart;
  }

  loadTimer = setTimeout(() => {
    finish(
      "error",
      "Python took too long to load. Check your internet connection and try again."
    );
  }, LOAD_TIMEOUT_MS);

  worker.onmessage = (event) => {
    const msg = event.data;

    if (!msg || finished) return;

    if (msg.type === "status") {
      if (!text) onUpdate?.(String(msg.text));
    } else if (msg.type === "started") {
      clearTimeout(loadTimer);
      onUpdate?.("");
      startRunTimer();
    } else if (msg.type === "needInput") {
      if (!channel || waiting) return;

      pauseRunTimer();
      waiting = true;
      onNeedInput?.();
    } else if (msg.type === "log") {
      text += String(msg.text) + "\n";

      if (text.length > MAX_CHARS) {
        finish("error", "Output limit reached. Your program was stopped.");
      } else {
        scheduleFlush();
      }
    } else if (msg.type === "limit") {
      finish("error", "Too many lines printed. Your program was stopped.");
    } else if (msg.type === "done") {
      if (msg.ok) {
        finish("success", text ? "" : "Program finished with no output.");
      } else {
        finish("error", "");
      }
    } else if (msg.type === "error") {
      finish("error", String(msg.message));
    }
  };

  worker.onerror = (event) => {
    event.preventDefault?.();
    finish("error", event.message || "Unknown error while running your code.");
  };

  worker.postMessage({
    code,
    input,
    sab: channel?.sab || null,
  });

  return {
    sendInput(value) {
      if (finished || !waiting || !channel) return;

      waiting = false;
      channel.sendLine(value);
      startRunTimer();
    },

    sendEof() {
      if (finished || !waiting || !channel) return;

      waiting = false;
      channel.sendEof();
      startRunTimer();
    },

    stop() {
      finish("info", "Stopped by you.");
    },

    cancel() {
      if (finished) return;

      finished = true;
      clearTimers();
      worker.terminate();
    },
  };
}
