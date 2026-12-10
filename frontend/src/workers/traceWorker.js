// Runs inside a Web Worker: Python (Pyodide) runs the program and records every line.
// No access to the page, the DOM, localStorage, or the user's Supabase session.

const PYODIDE_VERSION = "0.27.7";
const INDEX_URL = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

let inputLines = [];
let inputIndex = 0;

function nextLine() {
  if (inputIndex >= inputLines.length) return undefined;
  return inputLines[inputIndex++];
}

const SETUP = `
import sys, json, builtins, traceback, linecache, types, ast
from itertools import islice
import ct_io

class _CtStop(BaseException):
    pass

class _CtOut:
    def __init__(self, limit=20000):
        self.parts = []
        self.size = 0
        self.limit = limit
        self.cut = False

    def write(self, text):
        text = str(text)
        room = self.limit - self.size
        if room <= 0:
            self.cut = True
            return len(text)
        if len(text) > room:
            text = text[:room]
            self.cut = True
        self.parts.append(text)
        self.size += len(text)
        return len(text)

    def flush(self):
        pass

    def text(self):
        return "".join(self.parts)

def _ct_input(prompt=""):
    line = ct_io.next_line()
    if line is None:
        raise EOFError("input() needs a value, but the Input box has no more lines. Type your values in the Input box (one per line) and run again.")
    line = str(line)
    print(str(prompt) + line)
    return line

builtins.input = _ct_input

_CT_SKIP = (types.ModuleType, type, types.FunctionType, types.BuiltinFunctionType, types.MethodType)

def _ct_short(value, limit=60):
    try:
        text = repr(value)
    except Exception:
        text = "<" + type(value).__name__ + ">"
    if len(text) > limit:
        text = text[: limit - 3] + "..."
    return text

def _ct_ser(value, depth=0):
    kind = type(value).__name__
    if isinstance(value, (list, tuple, set, frozenset)):
        node = {"t": kind, "n": len(value)}
        if depth < 2:
            node["items"] = [_ct_ser(item, depth + 1) for item in islice(value, 12)]
        else:
            node["r"] = _ct_short(value)
        return node
    if isinstance(value, dict):
        node = {"t": "dict", "n": len(value)}
        if depth < 2:
            node["pairs"] = [[_ct_ser(k, depth + 1), _ct_ser(v, depth + 1)] for k, v in islice(value.items(), 10)]
        else:
            node["r"] = _ct_short(value)
        return node
    return {"t": kind, "r": _ct_short(value)}

def _ct_vars(mapping):
    result = {}
    for name, value in list(mapping.items()):
        if name.startswith("__"):
            continue
        if isinstance(value, _CT_SKIP):
            continue
        result[name] = _ct_ser(value)
    return result

def _ct_stack(frame, line_override=None):
    chain = []
    current = frame
    while current is not None:
        if current.f_code.co_filename == "main.py":
            chain.append(current)
        current = current.f_back
    chain.reverse()
    chain = chain[-12:]
    result = []
    for item in chain:
        is_module = item.f_code.co_name == "<module>"
        result.append({
            "name": "main" if is_module else item.f_code.co_name,
            "line": item.f_lineno,
            "vars": _ct_vars(item.f_globals if is_module else item.f_locals),
        })
    if line_override is not None and result:
        result[-1]["line"] = line_override
    return result
def _ct_kinds(source):
    kinds = {}
    try:
        tree = ast.parse(source)
    except Exception:
        return kinds
    simple = (ast.Assign, ast.AugAssign, ast.AnnAssign, ast.Expr, ast.Return)
    for node in ast.walk(tree):
        if not isinstance(node, ast.stmt):
            continue
        info = {"k": type(node).__name__.lower()}
        if isinstance(node, ast.If) and node.body:
            info["k"] = "if"
            info["body"] = node.body[0].lineno
        elif isinstance(node, ast.While) and node.body:
            info["k"] = "while"
            info["body"] = node.body[0].lineno
        elif isinstance(node, (ast.For, ast.AsyncFor)) and node.body:
            info["k"] = "for"
            info["body"] = node.body[0].lineno
            if isinstance(node.target, ast.Name):
                info["target"] = node.target.id
        elif isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            info["k"] = "def"
            info["name"] = node.name
        elif isinstance(node, ast.ClassDef):
            info["k"] = "class"
            info["name"] = node.name
        elif isinstance(node, (ast.Import, ast.ImportFrom)):
            info["k"] = "import"
        if isinstance(node, simple):
            for sub in ast.walk(node):
                if isinstance(sub, ast.Call) and isinstance(sub.func, ast.Name):
                    if sub.func.id == "input":
                        info["input"] = True
                    elif sub.func.id == "print":
                        info["print"] = True
        kinds[node.lineno] = info
    return kinds

def __ct_trace_run(source, max_steps):
    linecache.cache["main.py"] = (len(source), None, source.splitlines(True), "main.py")

    try:
        code = compile(source, "main.py", "exec")
    except Exception as exc:
        return json.dumps({
            "steps": [],
            "output": "",
            "outCut": False,
            "error": "".join(traceback.format_exception_only(type(exc), exc)),
            "truncated": False,
        })
    kinds = _ct_kinds(source)
    steps = []
    out = _CtOut()
    state = {"truncated": False}
    env = {"__name__": "__main__"}

    def record(frame, event, value=None):
        if len(steps) >= max_steps:
            state["truncated"] = True
            raise _CtStop()
        try:
            step = {
                "line": frame.f_lineno,
                "ev": event,
                "o": out.size,
                "stack": _ct_stack(frame),
            }
            if event == "return":
                step["ret"] = _ct_ser(value)
        except Exception:
            return
        steps.append(step)

    def local_trace(frame, event, arg):
        if event == "line":
            record(frame, "line")
        elif event == "return" and frame.f_code.co_name != "<module>":
            record(frame, "return", arg)
        return local_trace

    def global_trace(frame, event, arg):
        if frame.f_code.co_filename == "main.py":
            return local_trace
        return None

    old_out, old_err = sys.stdout, sys.stderr
    sys.stdout = out
    sys.stderr = out
    error = None
    failed_tb = None

    sys.settrace(global_trace)
    try:
        exec(code, env)
    except _CtStop:
        pass
    except SystemExit:
        pass
    except BaseException as exc:
        tb = exc.__traceback__
        failed_tb = tb
        error = "".join(
            traceback.format_exception(type(exc), exc, tb.tb_next if tb is not None else None)
        )
    finally:
        sys.settrace(None)
        sys.stdout = old_out
        sys.stderr = old_err

    if failed_tb is not None:
        last = None
        node = failed_tb
        while node is not None:
            if node.tb_frame.f_code.co_filename == "main.py":
                last = node
            node = node.tb_next
        if last is not None:
            steps.append({
                "line": last.tb_lineno,
                "ev": "error",
                "o": out.size,
                "stack": _ct_stack(last.tb_frame, last.tb_lineno),
            })
    elif not state["truncated"]:
        steps.append({
            "line": None,
            "ev": "end",
            "o": out.size,
            "stack": [{"name": "main", "line": None, "vars": _ct_vars(env)}],
        })

    return json.dumps({
        "steps": steps,
        "output": out.text(),
        "outCut": out.cut,
        "error": error,
        "truncated": state["truncated"],
        "kinds": kinds,
    }, default=str)
`;


onmessage = async (event) => {
  const { code, input, maxSteps } = event.data;

  inputLines = String(input || "").replace(/\r/g, "").split("\n");
  if (inputLines[inputLines.length - 1] === "") inputLines.pop();
  inputIndex = 0;

  let pyodide;

  try {
    postMessage({
      type: "status",
      text: "Loading Python (the first time can take a few seconds)...",
    });

    const { loadPyodide } = await import(/* @vite-ignore */ `${INDEX_URL}pyodide.mjs`);
    pyodide = await loadPyodide({ indexURL: INDEX_URL });
  } catch {
    postMessage({
      type: "error",
      message: "Could not load Python. Check your internet connection and try again.",
    });
    return;
  }

  try {
    pyodide.setStdout({ batched: () => {} });
    pyodide.setStderr({ batched: () => {} });
    pyodide.setStdin({ stdin: nextLine });
    pyodide.registerJsModule("ct_io", { next_line: nextLine });
    pyodide.runPython(SETUP);

    // Basic hardening: learners' code can't make network calls.
    // (A convenience, not a hard security boundary.)
    for (const name of ["fetch", "XMLHttpRequest", "WebSocket", "EventSource"]) {
      try {
        self[name] = undefined;
      } catch {
        // ignore
      }
    }

    postMessage({ type: "started" });

    const run = pyodide.globals.get("__ct_trace_run");
    const json = run(code, maxSteps);
    run.destroy?.();

    postMessage({ type: "trace", json });
  } catch (err) {
    const message = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
    postMessage({ type: "error", message });
  }
};