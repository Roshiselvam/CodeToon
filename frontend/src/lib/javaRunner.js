// Runs Java using the free public Wandbox service (https://wandbox.org).
// Wandbox cannot pause a program, so input works like this: run the program;
// if it fails because it needed more input (NoSuchElementException), show the
// output so far, ask the user for one more line, and run again with all lines.

const API_URL = "https://wandbox.org/api";
const FALLBACK_COMPILER = "openjdk-jdk-22+36";
const REQUEST_TIMEOUT_MS = 30000;
const MAX_INPUT_ROUNDS = 25;

let compilerPromise = null;

// Pick the newest Java compiler Wandbox offers (falls back to a known one)
function getCompiler() {
  if (!compilerPromise) {
    compilerPromise = fetch(`${API_URL}/list.json`)
      .then((response) => response.json())
      .then((all) => {
        const java = all.filter((entry) => entry.language === "Java");
        return java.length ? java[0].name : FALLBACK_COMPILER;
      })
      .catch(() => {
        compilerPromise = null;
        return FALLBACK_COMPILER;
      });
  }
  return compilerPromise;
}

// Wandbox saves the file as prog.java, so a public top-level class must lose
// the word "public". Line numbers stay the same.
function prepareJava(source) {
  return source.replace(
    /^public\s+(?=((final|abstract|sealed)\s+)*(class|interface|enum|record)\b)/gm,
    ""
  );
}

function friendly(text) {
  return text.split("prog.java").join("Main.java");
}

// Text printed before the exception that stopped the program
function beforeException(message) {
  const index = message.indexOf("Exception in thread");
  return index === -1 ? message : message.slice(0, index);
}

export function runJava(code, { input = "", onUpdate, onNeedInput, onFinish }) {
  const baseInput = input && !input.endsWith("\n") ? `${input}\n` : input;
  const typed = [];

  let controller = null;
  let finished = false;
  let stopped = false;
  let waiting = false;
  let rounds = 0;
  let lastFull = "";

  function finish(result) {
    if (finished) return;
    finished = true;
    waiting = false;
    onFinish(result);
  }

  function currentStdin() {
    return baseInput + (typed.length ? `${typed.join("\n")}\n` : "");
  }

  function askForInput() {
    waiting = true;
    // Run after the page has processed the click that sent the last line
    setTimeout(() => {
      if (waiting && !finished && onNeedInput) onNeedInput();
    }, 0);
  }

  async function attempt() {
    rounds += 1;
    controller = new AbortController();
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, REQUEST_TIMEOUT_MS);

    try {
      const compiler = await getCompiler();

      const response = await fetch(`${API_URL}/compile.json`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          compiler,
          code: prepareJava(code),
          stdin: currentStdin(),
          save: false,
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(
          `The Java service answered with an error (${response.status}).`
        );
      }

      const data = await response.json();
      const compilerError = (data.compiler_error || "").trim();
      const message = friendly(data.program_message || "");
      const exitCode = String(data.status ?? "");

      if (stopped || finished) return;

      if (compilerError && exitCode !== "0") {
        finish({
          status: "error",
          text: `Compilation failed.\n\n${friendly(compilerError)}`,
        });
        return;
      }

      if (data.signal) {
        finish({
          status: "error",
          text:
            `${message.trimEnd()}\n\nThe program was stopped by the server ` +
            `(${data.signal}). It may have run too long or used too much memory.`.trim(),
        });
        return;
      }

      if (exitCode === "0") {
        finish({
          status: "success",
          text: message.trimEnd() || "Program finished with no output.",
        });
        return;
      }

      // The program needed more input than we had: ask for one more line
      const ranOutOfInput = /NoSuchElementException/.test(message);

      if (ranOutOfInput && onNeedInput) {
        if (rounds > MAX_INPUT_ROUNDS) {
          finish({
            status: "error",
            text:
              `${beforeException(message).trimEnd()}\n\n` +
              `The program asked for input more than ${MAX_INPUT_ROUNDS} times, so it was stopped.`.trim(),
          });
          return;
        }

        lastFull = message;
        onUpdate(beforeException(message).trimEnd() || "Waiting for input...");
        askForInput();
        return;
      }

      finish({
        status: "error",
        text:
          message.trimEnd() ||
          `The program ended with an error (exit code ${exitCode}).`,
      });
    } catch (error) {
      if (stopped || finished) return;

      if (timedOut) {
        finish({
          status: "error",
          text:
            "The Java service took too long to answer (30 seconds). " +
            "Check your code for an infinite loop, or try again.",
        });
      } else {
        finish({
          status: "error",
          text:
            "Could not reach the Java service.\n" +
            "Check your internet connection and try again.\n\n" +
            `(${error.message})`,
        });
      }
    } finally {
      clearTimeout(timer);
    }
  }

  onUpdate(
    "Running Java...\n" +
      "Your code is compiled on a free public server (wandbox.org)."
  );
  attempt();

  return {
    stop() {
      if (finished) return;
      stopped = true;
      if (controller) controller.abort();
      finish({ status: "info", text: "Stopped." });
    },

    cancel() {
      if (finished) return;
      stopped = true;
      finished = true;
      if (controller) controller.abort();
    },

    // One typed input line: run the program again with it added
    sendInput(text) {
      if (finished || !waiting) return;
      waiting = false;
      typed.push(text);
      attempt();
    },

    // "End input": stop asking and show where the program ran out of input
    sendEof() {
      if (finished || !waiting) return;
      waiting = false;
      finish({
        status: "error",
        text:
          `${lastFull.trimEnd()}\n\n` +
          "(The program asked for more input than was provided.)",
      });
    },
  };
}