
import JsWorker from "../workers/jsWorker.js?worker";
import {
  canBlockForInput,
  createInputChannel,
} from "./inputBridge";

const MAX_CHARS = 100000;

export function runJavaScript(
  code,
  { input = "", timeoutMs = 5000, onUpdate, onNeedInput, onFinish }
) {
  const worker = new JsWorker();

  const channel = canBlockForInput()
    ? createInputChannel()
    : null;

  let text = "";
  let finished = false;
  let waiting = false;
  let elapsed = 0;
  let segmentStart = Date.now();
  let timer = null;
  let flushTimer = null;

  function scheduleFlush() {
    if (flushTimer || finished) return;

    flushTimer = setTimeout(() => {
      flushTimer = null;
      if (!finished) onUpdate?.(text);
    }, 50);
  }

  function startTimer() {
    segmentStart = Date.now();

    clearTimeout(timer);

    timer = setTimeout(() => {
      finish(
        "error",
        `Time limit reached (${timeoutMs / 1000} seconds). Your program was stopped.\nCheck for an infinite loop.`
      );
    }, Math.max(timeoutMs - elapsed, 0));
  }

  function pauseTimer() {
    clearTimeout(timer);
    elapsed += Date.now() - segmentStart;
  }

  function finish(status, note = "") {
    if (finished) return;

    finished = true;

    clearTimeout(timer);
    clearTimeout(flushTimer);

    worker.terminate();

    let finalText = text;

    if (note) {
      finalText = finalText
        ? `${finalText}\n\n${note}`
        : note;
    }

    onFinish?.({ status, text: finalText });
  }

  worker.onmessage = (event) => {
    const msg = event.data;

    if (!msg || finished) return;

    if (msg.type === "log") {
      text += String(msg.text) + "\n";

      if (text.length > MAX_CHARS) {
        finish("error", "Output limit reached. Your program was stopped.");
      } else {
        scheduleFlush();
      }
    }

    else if (msg.type === "needInput") {
      pauseTimer();
      waiting = true;
      onNeedInput?.();
    }

    else if (msg.type === "limit") {
      finish("error", "Too many lines printed. Your program was stopped.");
    }

    else if (msg.type === "done") {
      finish(
        "success",
        text ? "" : "Program finished with no output."
      );
    }

    else if (msg.type === "error") {
      finish("error", String(msg.message));
    }
  };

  worker.onerror = (event) => {
    event.preventDefault?.();

    finish(
      "error",
      event.message || "Unknown error while running your code."
    );
  };

  worker.postMessage({
    code,
    input,
    sab: channel?.sab || null,
  });

  startTimer();

  return {
    sendInput(value) {
      if (finished || !waiting || !channel) return;

      waiting = false;

      text += `${value}\n`;
      onUpdate?.(text);

      channel.sendLine(value);

      startTimer();
    },

    sendEof() {
      if (finished || !waiting || !channel) return;

      waiting = false;
      channel.sendEof();

      startTimer();
    },

    stop() {
      finish("info", "Stopped by you.");
    },

    cancel() {
      if (finished) return;

      finished = true;

      clearTimeout(timer);
      clearTimeout(flushTimer);

      worker.terminate();
    },
  };
}
