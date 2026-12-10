
// Runs inside a Web Worker: no access to the page, the DOM,
// localStorage, or the user's Supabase session.

const PYODIDE_VERSION = "0.27.7";
const INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

const MAX_LINES = 2000;
let lineCount = 0;
let limitSent = false;

let inputLines = [];
let inputIndex = 0;

let control = null;
let inputData = null;
let decoder = new TextDecoder();
let encoder = new TextEncoder();
let stdinBytes = [];
let stdinIndex = 0;

function emit(text) {
  lineCount += 1;

  if (lineCount > MAX_LINES) {
    if (!limitSent) {
      limitSent = true;
      postMessage({ type: "limit" });
    }
    return;
  }

  postMessage({ type: "log", text });
}

function nextLine() {
  // First use any values supplied through the old INPUT box.
  if (inputIndex < inputLines.length) {
    return inputLines[inputIndex++];
  }

  // If interactive input is unavailable, report EOF.
  if (!control || !inputData) {
    return null;
  }

  // Ask the OUTPUT terminal for input.
  postMessage({ type: "needInput" });

  // Wait until the main thread sends a line or EOF.
  while (true) {
    const state = Atomics.load(control, 0);

    if (state === 1) {
      const length = Atomics.load(control, 1);
      const bytes = inputData.slice(0, length);

      Atomics.store(control, 1, 0);
      Atomics.store(control, 0, 0);

      const value = decoder.decode(bytes);
      return value.replace(/\r?\n$/, "");
    }

    if (state === 2) {
      return null;
    }

    Atomics.wait(control, 0, 0);
  }
}

function nextByte() {
  if (stdinIndex < stdinBytes.length) {
    return stdinBytes[stdinIndex++];
  }

  const line = nextLine();

  if (line === null) {
    return null;
  }

  stdinBytes = Array.from(encoder.encode(line + "\n"));
  stdinIndex = 0;

  return stdinBytes.length > 0 ? stdinBytes[stdinIndex++] : null;
}

const SETUP = `
import sys, builtins, traceback, linecache
import ct_io

def _ct_input(prompt=""):
   if prompt:
    print(str(prompt), flush=True)

    line = ct_io.next_line()

    if line is None:
        raise EOFError("No more input available.")

    line = str(line)
    print(line, flush=True)
    return line

builtins.input = _ct_input

def __ct_run(source):
    ok = True
    linecache.cache["main.py"] = (
        len(source),
        None,
        source.splitlines(True),
        "main.py"
    )

    try:
        exec(
            compile(source, "main.py", "exec"),
            {"__name__": "__main__"}
        )
    except SystemExit:
        pass
    except BaseException:
        etype, evalue, tb = sys.exc_info()

        if tb is not None:
            tb = tb.tb_next

        traceback.print_exception(etype, evalue, tb)
        ok = False
    finally:
        sys.stdout.flush()
        sys.stderr.flush()

    return ok
`;

onmessage = async (event) => {
  const { code, input, sab } = event.data;

  lineCount = 0;
  limitSent = false;
  inputLines = String(input || "").replace(/\r/g, "").split("\n");

  if (inputLines[inputLines.length - 1] === "") {
    inputLines.pop();
  }

  inputIndex = 0;
  stdinBytes = [];
  stdinIndex = 0;

  // Connect the interactive input channel.
  control = sab ? new Int32Array(sab, 0, 2) : null;
  inputData = sab ? new Uint8Array(sab, 8) : null;

  let pyodide;

  try {
    postMessage({
      type: "status",
      text: "Loading Python (the first time can take a few seconds)...",
    });

    const { loadPyodide } = await import(
      /* @vite-ignore */ `${INDEX_URL}pyodide.mjs`
    );

    pyodide = await loadPyodide({ indexURL: INDEX_URL });
  } catch {
    postMessage({
      type: "error",
      message: "Could not load Python. Check your internet connection and try again.",
    });
    return;
  }

  try {
    pyodide.setStdout({ batched: emit });
    pyodide.setStderr({ batched: emit });

    // Support both input() and standard stdin reads.
    pyodide.setStdin({ stdin: nextByte });

    pyodide.registerJsModule("ct_io", {
      next_line: nextLine,
    });

    pyodide.runPython(SETUP);

    // Basic hardening: learners' code can't make network calls.
    for (const name of [
      "fetch",
      "XMLHttpRequest",
      "WebSocket",
      "EventSource",
    ]) {
      try {
        self[name] = undefined;
      } catch {
        // Ignore
      }
    }

    postMessage({ type: "started" });

    const runUser = pyodide.globals.get("__ct_run");
    const ok = runUser(code);

    runUser.destroy?.();

    postMessage({ type: "done", ok: Boolean(ok) });
  } catch (err) {
    const message =
      err instanceof Error
        ? `${err.name}: ${err.message}`
        : String(err);

    postMessage({ type: "error", message });
  }
};
