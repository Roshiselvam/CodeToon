import TraceWorker from "../workers/traceWorker.js?worker";

const LOAD_TIMEOUT_MS = 60000;

/**
 * Records a Python program step by step in a Web Worker.
 * onStatus(text)   -> progress messages
 * onFinish(result) -> once: { ok: true, trace } or { ok: false, message }
 * Returns { cancel }.
 */
export function traceProgram(
  code,
  { input = "", maxSteps = 1000, timeoutMs = 10000, onStatus, onFinish }
) {
  const worker = new TraceWorker();
  let finished = false;
  let runTimer = null;

  function clearTimers() {
    clearTimeout(loadTimer);
    clearTimeout(runTimer);
  }

  function finish(result) {
    if (finished) return;
    finished = true;
    clearTimers();
    worker.terminate();
    onFinish?.(result);
  }

  const loadTimer = setTimeout(() => {
    finish({
      ok: false,
      message: "Python took too long to load. Check your internet connection and try again.",
    });
  }, LOAD_TIMEOUT_MS);

  worker.onmessage = (event) => {
    const msg = event.data;
    if (!msg || finished) return;

    if (msg.type === "status") {
      onStatus?.(String(msg.text));
    } else if (msg.type === "started") {
      clearTimeout(loadTimer);
      onStatus?.("Running your program and recording every step...");
      runTimer = setTimeout(() => {
        finish({
          ok: false,
          message:
            `Time limit reached (${timeoutMs / 1000} seconds). Your program was stopped.\n` +
            "Check for an infinite loop.",
        });
      }, timeoutMs);
    } else if (msg.type === "trace") {
      try {
        finish({ ok: true, trace: JSON.parse(msg.json) });
      } catch {
        finish({ ok: false, message: "Could not read the recorded steps. Please try again." });
      }
    } else if (msg.type === "error") {
      finish({ ok: false, message: String(msg.message) });
    }
  };

  worker.onerror = (event) => {
    event.preventDefault?.();
    finish({
      ok: false,
      message: event.message || "Unknown error while running your code.",
    });
  };

  worker.postMessage({ code, input, maxSteps });

  return {
    // Silent teardown (used by Cancel and when leaving the page)
    cancel: () => {
      finished = true;
      clearTimers();
      worker.terminate();
    },
  };
}