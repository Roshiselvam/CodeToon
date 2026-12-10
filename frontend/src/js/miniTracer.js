// Runs a beginner program in Python, C, C++, Java or JavaScript and records every step
// as "events" that the movie can play. No AI, no network, no cost.
//
// Supported (the beginner subset):
//   variables, numbers, text, true/false, arithmetic, comparisons, && || ! (and/or/not),
//   print / printf / cout / System.out / console.log (and Python f-strings),
//   if / else if / else, while, for (C-style, and Python "for x in range(...)"),
//   break / continue, a main() or class wrapper.
// Not supported yet (the result says so clearly): functions, lists/arrays, objects, input.
//
// Result: { ok: true, timeline, output } or { ok: false, reason }
//
// Event shapes
//   assign / update: { type, line, src, name, value, vtype, expr?, exprVals?, old? }
//   print:           { type: "print", line, src, text, nl, uses: [names] }
//   branch:          { type: "branch", line, src, kind: "if" | "elif" | "else", cond, condVals, result }
//   loop:            { type: "loop", line, src, op: "while" | "for", cond, condVals, result, round, name?, value?, vtype?, broke? }

export const SUPPORTED_LANGUAGES = ["python", "javascript", "c", "cpp", "java"];

const LIMITS = { events: 400, steps: 4000, loopRounds: 300 };

class Unsupported extends Error {
  constructor(line, reason) {
    super(reason);
    this.line = line;
    this.reason = reason;
  }
}

const fail = (line, reason) => {
  throw new Unsupported(line, reason);
};

const TYPE_WORDS = new Set([
  "int", "long", "short", "float", "double", "char", "bool", "boolean", "string", "String",
  "auto", "unsigned", "signed", "size_t", "byte",
]);
const MODIFIERS = new Set(["const", "final", "static", "public", "private", "protected", "unsigned", "signed"]);
const JS_DECL = new Set(["let", "var", "const"]);

// ---------------------------------------------------------------
// Tokenizer
// ---------------------------------------------------------------
const OPS = [
  "**=", "//=", "<<=", ">>=", "===", "!==", "...", "->", "::", "++", "--", "+=", "-=", "*=", "/=", "%=",
  "==", "!=", "<=", ">=", "&&", "||", "<<", ">>", "**", "//",
];

function decodeEscapes(text) {
  return text.replace(/\\(.)/gs, (all, c) => ({ n: "\n", t: "\t", r: "\r", "0": "\0", "\\": "\\", '"': '"', "'": "'" }[c] ?? c));
}

function tokenize(src, lang, baseLine = 1, baseOffset = 0) {
  const toks = [];
  const py = lang === "python";
  const n = src.length;
  let i = 0;
  let line = baseLine;

  const push = (t, v, s, e, extra) => toks.push({ t, v, s: s + baseOffset, e: e + baseOffset, line, ...extra });

  while (i < n) {
    const c = src[i];

    if (c === "\n") { line += 1; i += 1; continue; }
    if (/\s/.test(c)) { i += 1; continue; }

    if (py && c === "#") { while (i < n && src[i] !== "\n") i += 1; continue; }
    if (!py && c === "/" && src[i + 1] === "/") { while (i < n && src[i] !== "\n") i += 1; continue; }
    if (!py && c === "/" && src[i + 1] === "*") {
      const j = src.indexOf("*/", i + 2);
      const end = j < 0 ? n : j + 2;
      for (let k = i; k < end; k += 1) if (src[k] === "\n") line += 1;
      i = end;
      continue;
    }
    if ((lang === "c" || lang === "cpp") && c === "#") { while (i < n && src[i] !== "\n") i += 1; continue; }

    // f-strings (Python)
    if (py && (c === "f" || c === "F") && (src[i + 1] === '"' || src[i + 1] === "'")) {
      const q = src[i + 1];
      if (src.startsWith(q.repeat(3), i + 1)) fail(line, "Multi-line text is not supported in movies yet.");
      let j = i + 2;
      while (j < n && src[j] !== q) { if (src[j] === "\\") j += 1; j += 1; }
      push("fstr", src.slice(i + 2, j), i, j + 1);
      i = j + 1;
      continue;
    }

    if (c === '"' || c === "'" || c === "`") {
      if (py && src.startsWith(c.repeat(3), i)) fail(line, "Multi-line text is not supported in movies yet.");
      let j = i + 1;
      while (j < n && src[j] !== c) {
        if (src[j] === "\n" && c !== "`") fail(line, "This text is not closed.");
        if (src[j] === "\\") j += 1;
        j += 1;
      }
      const raw = src.slice(i + 1, j);
      if (c === "`") push("tstr", raw, i, j + 1);
      else if (c === "'" && !py && lang !== "javascript") push("chr", decodeEscapes(raw), i, j + 1);
      else push("str", decodeEscapes(raw), i, j + 1);
      i = j + 1;
      continue;
    }

    if (/\d/.test(c) || (c === "." && /\d/.test(src[i + 1] || ""))) {
      const hex = /0[xX][0-9a-fA-F]+/y;
      hex.lastIndex = i;
      const h = hex.exec(src);
      if (h) { push("num", parseInt(h[0], 16), i, i + h[0].length, { float: false }); i += h[0].length; continue; }
      const re = /(\d+\.\d*|\.\d+|\d+)([eE][+-]?\d+)?/y;
      re.lastIndex = i;
      const m = re.exec(src);
      let end = i + m[0].length;
      let isFloat = /[.eE]/.test(m[0]);
      while (!py && /[fFlLuU]/.test(src[end] || "")) { if (/[fF]/.test(src[end]) && !/^0x/i.test(m[0])) isFloat = true; end += 1; }
      push("num", Number(m[0]), i, end, { float: isFloat });
      i = end;
      continue;
    }

    if (/[A-Za-z_$]/.test(c)) {
      const re = /[A-Za-z_$][\w$]*/y;
      re.lastIndex = i;
      const m = re.exec(src);
      push("id", m[0], i, i + m[0].length);
      i += m[0].length;
      continue;
    }

    const op = OPS.find((o) => src.startsWith(o, i));
    if (op) { push("op", op, i, i + op.length); i += op.length; continue; }

    push("op", c, i, i + 1);
    i += 1;
  }

  return toks;
}

// ---------------------------------------------------------------
// Expression parser (shared by all languages)
// ---------------------------------------------------------------
class Parser {
  constructor(toks, lang, src) {
    this.toks = toks;
    this.lang = lang;
    this.src = src;
    this.i = 0;
    this.family = lang === "python" ? "py" : "brace";
  }

  peek(o = 0) { return this.toks[this.i + o]; }
  next() { return this.toks[this.i++]; }
  done() { return this.i >= this.toks.length; }
  lineNo() { const t = this.peek() || this.toks[this.toks.length - 1]; return t ? t.line : 0; }
  isOp(v, o = 0) { const t = this.peek(o); return Boolean(t) && t.t === "op" && t.v === v; }
  isId(v, o = 0) { const t = this.peek(o); return Boolean(t) && t.t === "id" && t.v === v; }

  expectOp(v) {
    if (!this.isOp(v)) fail(this.lineNo(), `This line could not be understood (expected "${v}").`);
    return this.next();
  }

  parseExpr() {
    const cond = this.parseOr();
    if (this.family === "brace" && this.isOp("?")) {
      this.next();
      const a = this.parseExpr();
      this.expectOp(":");
      const b = this.parseExpr();
      return { n: "tern", cond, a, b };
    }
    return cond;
  }

  parseOr() {
    let left = this.parseAnd();
    while (this.isOp("||") || (this.family === "py" && this.isId("or"))) {
      this.next();
      left = { n: "logic", op: "||", a: left, b: this.parseAnd() };
    }
    return left;
  }

  parseAnd() {
    let left = this.parseNot();
    while (this.isOp("&&") || (this.family === "py" && this.isId("and"))) {
      this.next();
      left = { n: "logic", op: "&&", a: left, b: this.parseNot() };
    }
    return left;
  }

  parseNot() {
    if (this.family === "py" && this.isId("not")) {
      this.next();
      return { n: "un", op: "!", a: this.parseNot() };
    }
    return this.parseCmp();
  }

  parseCmp() {
    let left = this.parseAdd();
    for (;;) {
      const t = this.peek();
      if (t && t.t === "op" && ["==", "!=", "===", "!==", "<", ">", "<=", ">="].includes(t.v)) {
        this.next();
        left = { n: "bin", op: t.v.replace("===", "==").replace("!==", "!="), a: left, b: this.parseAdd() };
      } else return left;
    }
  }

  parseAdd() {
    let left = this.parseMul();
    while (this.isOp("+") || this.isOp("-")) {
      const op = this.next().v;
      left = { n: "bin", op, a: left, b: this.parseMul() };
    }
    return left;
  }

  parseMul() {
    let left = this.parseUnary();
    while (this.isOp("*") || this.isOp("/") || this.isOp("%") || this.isOp("//")) {
      const op = this.next().v;
      left = { n: "bin", op, a: left, b: this.parseUnary() };
    }
    return left;
  }

  parseUnary() {
    if (this.isOp("-") || this.isOp("+") || this.isOp("!")) {
      const op = this.next().v;
      return { n: "un", op, a: this.parseUnary() };
    }
    return this.parsePow();
  }

  parsePow() {
    const base = this.parsePrimary();
    if (this.isOp("**")) {
      this.next();
      return { n: "bin", op: "**", a: base, b: this.parseUnary() };
    }
    return base;
  }

  parsePrimary() {
    const t = this.next();
    if (!t) fail(this.lineNo(), "This line ended too early.");

    if (t.t === "num") return { n: "lit", t: t.float ? "float" : "int", v: t.v };
    if (t.t === "str") return { n: "lit", t: "str", v: t.v };
    if (t.t === "chr") return { n: "lit", t: "char", v: t.v };
    if (t.t === "fstr" || t.t === "tstr") return this.parseFormatted(t);

    if (t.t === "op" && t.v === "(") {
      // C-style cast: (int) x
      if (this.family === "brace" && this.peek() && this.peek().t === "id" && TYPE_WORDS.has(this.peek().v) && this.isOp(")", 1)) {
        const type = this.next().v;
        this.next();
        return { n: "cast", type, a: this.parseUnary() };
      }
      const inner = this.parseExpr();
      this.expectOp(")");
      return inner;
    }

    if (t.t === "op" && (t.v === "[" || t.v === "{")) {
      fail(t.line, "Lists and arrays are not supported in movies yet.");
    }

    if (t.t === "id") {
      const word = t.v;
      if (["true", "True"].includes(word)) return { n: "lit", t: "bool", v: true };
      if (["false", "False"].includes(word)) return { n: "lit", t: "bool", v: false };
      if (["None", "null", "nullptr", "undefined"].includes(word)) return { n: "lit", t: "none", v: null };
      if (word === "new") fail(t.line, "Objects are not supported in movies yet.");

      let name = word;
      while (this.isOp(".") && this.peek(1) && this.peek(1).t === "id") {
        this.next();
        name += `.${this.next().v}`;
      }

      if (this.isOp("(")) {
        this.next();
        const args = [];
        const kwargs = {};
        if (!this.isOp(")")) {
          for (;;) {
            if (this.peek() && this.peek().t === "id" && this.isOp("=", 1) && !this.isOp("==", 1)) {
              const key = this.next().v;
              this.next();
              kwargs[key] = this.parseExpr();
            } else args.push(this.parseExpr());
            if (this.isOp(",")) this.next();
            else break;
          }
        }
        this.expectOp(")");
        return { n: "call", name, args, kwargs, line: t.line };
      }

      if (name.endsWith(".length")) return { n: "call", name: "len", args: [{ n: "var", name: name.slice(0, -7) }], kwargs: {}, line: t.line };
      if (name.includes(".")) fail(t.line, `"${name}" is not supported in movies yet.`);
      return { n: "var", name, line: t.line };
    }

    fail(t.line, "This line could not be understood.");
    return null;
  }

  // f"...{x}..." (Python) and `...${x}...` (JavaScript)
  parseFormatted(t) {
    const js = t.t === "tstr";
    const parts = [];
    const raw = t.v;
    let i = 0;
    let text = "";

    while (i < raw.length) {
      const c = raw[i];
      if (!js && c === "{" && raw[i + 1] === "{") { text += "{"; i += 2; continue; }
      if (!js && c === "}" && raw[i + 1] === "}") { text += "}"; i += 2; continue; }

      if ((js && c === "$" && raw[i + 1] === "{") || (!js && c === "{")) {
        const start = i + (js ? 2 : 1);
        let depth = 1;
        let j = start;
        while (j < raw.length && depth > 0) { if (raw[j] === "{") depth += 1; if (raw[j] === "}") depth -= 1; j += 1; }
        let inner = raw.slice(start, j - 1);
        let spec = "";
        const colon = !js ? inner.lastIndexOf(":") : -1;
        if (colon > 0 && /^[<>^=]?[+\- ]?0?\d*(\.\d+)?[dfsF%]?$/.test(inner.slice(colon + 1))) { spec = inner.slice(colon + 1); inner = inner.slice(0, colon); }
        if (text) { parts.push({ lit: decodeEscapes(text) }); text = ""; }
        const sub = new Parser(tokenize(inner, this.lang, t.line), this.lang, inner);
        parts.push({ expr: sub.parseExpr(), spec });
        i = j;
        continue;
      }

      text += c;
      i += 1;
    }

    if (text) parts.push({ lit: decodeEscapes(text) });
    return { n: "fmt", parts };
  }
}

// ---------------------------------------------------------------
// Values
// ---------------------------------------------------------------
const V = {
  int: (v) => ({ t: "int", v }),
  float: (v) => ({ t: "float", v }),
  str: (v) => ({ t: "str", v }),
  char: (v) => ({ t: "char", v }),
  bool: (v) => ({ t: "bool", v }),
  none: () => ({ t: "none", v: null }),
};

const isNum = (x) => x.t === "int" || x.t === "float";

function pyFloat(v) {
  if (Number.isInteger(v) && Math.abs(v) < 1e16) return `${v}.0`;
  return String(v);
}

function cppDouble(v) {
  if (Number.isInteger(v)) return String(v);
  return String(Number(v.toPrecision(6)));
}

// What print() shows for a value
function toText(x, lang) {
  switch (x.t) {
    case "str":
    case "char": return x.v;
    case "bool":
      if (lang === "python") return x.v ? "True" : "False";
      if (lang === "cpp" || lang === "c") return x.v ? "1" : "0";
      return x.v ? "true" : "false";
    case "none": return lang === "python" ? "None" : "null";
    case "int": return String(x.v);
    case "float":
      if (lang === "python") return pyFloat(x.v);
      if (lang === "java") return Number.isInteger(x.v) ? `${x.v}.0` : String(x.v);
      if (lang === "cpp" || lang === "c") return cppDouble(x.v);
      return String(x.v);
    default: return String(x.v);
  }
}

// What the jar label shows
function toLabel(x, lang) {
  if (x.t === "str") return `"${x.v}"`;
  if (x.t === "char") return `'${x.v}'`;
  if (x.t === "bool") return lang === "python" ? (x.v ? "True" : "False") : x.v ? "true" : "false";
  return toText(x, lang);
}

function typeName(x, lang, declared) {
  if (declared) return declared === "String" ? "String" : declared;
  if (lang === "javascript") return { int: "number", float: "number", str: "string", bool: "boolean", none: "null", char: "string" }[x.t];
  return { int: "int", float: "float", str: "str", bool: "bool", none: "None", char: "char" }[x.t];
}

function truthy(x) {
  if (x.t === "bool") return x.v;
  if (x.t === "none") return false;
  if (x.t === "str" || x.t === "char") return x.v.length > 0;
  return x.v !== 0;
}

function coerce(x, declared) {
  if (!declared) return x;
  const d = declared;
  if (["int", "long", "short", "byte", "size_t", "unsigned", "signed"].includes(d)) {
    if (x.t === "float") return V.int(Math.trunc(x.v));
    if (x.t === "bool") return V.int(x.v ? 1 : 0);
    if (x.t === "char") return V.int(x.v.charCodeAt(0));
    return x;
  }
  if (d === "float" || d === "double") return isNum(x) ? V.float(x.v) : x;
  if (d === "char") return x.t === "int" ? V.char(String.fromCharCode(x.v)) : x;
  if (d === "bool" || d === "boolean") return x.t === "bool" ? x : V.bool(truthy(x));
  return x;
}

function formatSpec(x, spec) {
  if (!spec) return null;
  const m = /^([<>^=]?)([+\- ]?)(0?)(\d*)(?:\.(\d+))?([dfsF%]?)$/.exec(spec);
  if (!m) return null;
  const [, align, , zero, width, prec, kind] = m;
  let s;
  if (kind === "f" || kind === "F" || (prec !== undefined && isNum(x))) s = Number(x.v).toFixed(prec === undefined ? 6 : Number(prec));
  else if (kind === "%") s = `${(Number(x.v) * 100).toFixed(prec === undefined ? 6 : Number(prec))}%`;
  else s = String(x.v);
  const w = Number(width || 0);
  if (w > s.length) {
    if (align === "<") s = s.padEnd(w);
    else if (align === "^") s = s.padStart(Math.floor((w + s.length) / 2)).padEnd(w);
    else s = s.padStart(w, zero ? "0" : " ");
  }
  return s;
}

function cFormat(fmt, args, lang, line) {
  let k = 0;
  return fmt.replace(/%([-+ 0#]*)(\d+)?(?:\.(\d+))?(?:hh|h|ll|l|L|z)?([diufsc%xXeEgG])/g, (all, flags, width, prec, conv) => {
    if (conv === "%") return "%";
    const a = args[k++];
    if (!a) fail(line, "printf needs more values than were given.");
    let s;
    if (conv === "d" || conv === "i" || conv === "u") s = String(Math.trunc(Number(a.t === "char" ? a.v.charCodeAt(0) : a.v)));
    else if (conv === "f" || conv === "e" || conv === "E") s = Number(a.v).toFixed(prec === undefined ? 6 : Number(prec));
    else if (conv === "g" || conv === "G") s = cppDouble(Number(a.v));
    else if (conv === "x") s = Math.trunc(Number(a.v)).toString(16);
    else if (conv === "X") s = Math.trunc(Number(a.v)).toString(16).toUpperCase();
    else if (conv === "c") s = a.t === "int" ? String.fromCharCode(a.v) : String(a.v);
    else s = toText(a, lang);
    if (conv === "s" && prec !== undefined) s = s.slice(0, Number(prec));
    if (flags.includes("+") && /^[0-9]/.test(s) && conv !== "s") s = `+${s}`;
    const w = Number(width || 0);
    if (w > s.length) s = flags.includes("-") ? s.padEnd(w) : s.padStart(w, flags.includes("0") && conv !== "s" ? "0" : " ");
    return s;
  });
}

// ---------------------------------------------------------------
// Expression evaluation
// ---------------------------------------------------------------
function evalExpr(node, ctx) {
  const { lang } = ctx;

  switch (node.n) {
    case "lit": return { t: node.t, v: node.v };

    case "var": {
      const cell = ctx.vars.get(node.name);
      if (!cell) fail(node.line || 0, `"${node.name}" has no value yet when it is used.`);
      return cell;
    }

    case "fmt": {
      let out = "";
      for (const part of node.parts) {
        if (part.lit !== undefined) out += part.lit;
        else {
          const x = evalExpr(part.expr, ctx);
          out += formatSpec(x, part.spec) ?? toText(x, lang);
        }
      }
      return V.str(out);
    }

    case "un": {
      const x = evalExpr(node.a, ctx);
      if (node.op === "!") return V.bool(!truthy(x));
      if (!isNum(x)) fail(0, "Only numbers can use this sign.");
      return node.op === "-" ? { t: x.t, v: -x.v } : x;
    }

    case "cast": {
      const x = evalExpr(node.a, ctx);
      return coerce(node.type === "int" || node.type === "long" ? (x.t === "float" ? V.int(Math.trunc(x.v)) : x) : x, node.type);
    }

    case "tern": return truthy(evalExpr(node.cond, ctx)) ? evalExpr(node.a, ctx) : evalExpr(node.b, ctx);

    case "logic": {
      const a = evalExpr(node.a, ctx);
      if (node.op === "&&") return truthy(a) ? V.bool(truthy(evalExpr(node.b, ctx))) : V.bool(false);
      return truthy(a) ? V.bool(true) : V.bool(truthy(evalExpr(node.b, ctx)));
    }

    case "bin": return evalBinary(node, ctx);
    case "call": return evalCall(node, ctx);
    default: fail(0, "This expression is not supported in movies yet.");
  }

  return V.none();
}

function evalBinary(node, ctx) {
  const { lang } = ctx;
  const a = evalExpr(node.a, ctx);
  const b = evalExpr(node.b, ctx);
  const op = node.op;
  const num = (x) => (x.t === "char" ? x.v.charCodeAt(0) : x.t === "bool" ? (x.v ? 1 : 0) : x.v);

  if (["==", "!=", "<", ">", "<=", ">="].includes(op)) {
    const bothText = (a.t === "str" || a.t === "char") && (b.t === "str" || b.t === "char");
    const x = bothText ? a.v : num(a);
    const y = bothText ? b.v : num(b);
    if (!bothText && (typeof x !== "number" || typeof y !== "number") && !["==", "!="].includes(op)) fail(0, "These two values cannot be compared.");
    return V.bool({ "==": x === y, "!=": x !== y, "<": x < y, ">": x > y, "<=": x <= y, ">=": x >= y }[op]);
  }

  if (op === "+" && (a.t === "str" || b.t === "str")) {
    if (lang === "python" && !(a.t === "str" && b.t === "str")) fail(0, "Python cannot add text and a number with +.");
    if (lang === "c" || lang === "cpp") {
      if (!(a.t === "str" && b.t === "str") && lang === "c") fail(0, "C cannot add text with +.");
    }
    return V.str(toText(a, lang) + toText(b, lang));
  }

  if (a.t === "str" || b.t === "str" || a.t === "none" || b.t === "none") fail(0, "This sign cannot be used with text here.");

  const x = num(a);
  const y = num(b);
  const bothInt = (a.t === "int" || a.t === "char" || a.t === "bool") && (b.t === "int" || b.t === "char" || b.t === "bool");
  const out = (v, int) => (int ? V.int(v) : V.float(v));

  switch (op) {
    case "+": return out(x + y, bothInt);
    case "-": return out(x - y, bothInt);
    case "*": return out(x * y, bothInt);
    case "**": return out(x ** y, bothInt && y >= 0);
    case "/":
      if (y === 0 && (bothInt && lang !== "javascript")) fail(0, "The program divides by zero.");
      if (lang === "python" || lang === "javascript") {
        if (y === 0) fail(0, "The program divides by zero.");
        return V.float(x / y);
      }
      return bothInt ? V.int(Math.trunc(x / y)) : V.float(x / y);
    case "//":
      if (y === 0) fail(0, "The program divides by zero.");
      return out(Math.floor(x / y), bothInt);
    case "%":
      if (y === 0) fail(0, "The program divides by zero.");
      if (lang === "python") return out(((x % y) + y) % y, bothInt);
      return out(x % y, bothInt);
    default: fail(0, "This sign is not supported in movies yet.");
  }

  return V.none();
}

function evalCall(node, ctx) {
  const { lang } = ctx;
  const args = node.args.map((a) => evalExpr(a, ctx));
  const n = (k) => Number(args[k].v);
  const name = node.name.replace(/^(std::|Math\.)/, "");
  const need = (c) => { if (args.length < c) fail(node.line, `${node.name}() needs more values.`); };

  switch (name) {
    case "len": need(1); return V.int(String(args[0].v).length);
    case "abs": case "fabs": need(1); return { t: args[0].t === "float" ? "float" : "int", v: Math.abs(n(0)) };
    case "sqrt": need(1); return V.float(Math.sqrt(n(0)));
    case "pow": need(2); return V.float(n(0) ** n(1));
    case "floor": need(1); return lang === "javascript" ? V.float(Math.floor(n(0))) : V.float(Math.floor(n(0)));
    case "ceil": need(1); return V.float(Math.ceil(n(0)));
    case "round": {
      need(1);
      if (lang === "python" && args[1]) { const d = 10 ** n(1); return V.float(Math.round(n(0) * d) / d); }
      return lang === "python" ? V.int(Math.round(n(0))) : V.float(Math.round(n(0)));
    }
    case "max": need(2); return args.reduce((m, x) => (x.v > m.v ? x : m));
    case "min": need(2); return args.reduce((m, x) => (x.v < m.v ? x : m));
    case "int": case "parseInt": need(1); return V.int(Math.trunc(Number(args[0].v)));
    case "float": case "Number": case "parseFloat": need(1); return V.float(Number(args[0].v));
    case "str": case "String": need(1); return V.str(toText(args[0], lang));
    case "input": case "scanf": case "gets": fail(node.line, "Programs that ask for input are not supported in movies yet.");
    // falls through
    default: fail(node.line, `The function "${node.name}" is not supported in movies yet.`);
  }

  return V.none();
}

// ---------------------------------------------------------------
// Statements: parse
// ---------------------------------------------------------------
const PRINT_NAMES = {
  python: ["print"],
  javascript: ["console.log"],
  c: ["printf", "puts"],
  cpp: ["printf", "puts"],
  java: ["System.out.println", "System.out.print", "System.out.printf"],
};

function collectVars(node, out = []) {
  if (!node || typeof node !== "object") return out;
  if (node.n === "var" && !out.includes(node.name)) out.push(node.name);
  for (const key of ["a", "b", "cond"]) collectVars(node[key], out);
  (node.args || []).forEach((x) => collectVars(x, out));
  (node.parts || []).forEach((p) => collectVars(p.expr, out));
  return out;
}

class Program {
  constructor(lang, src) {
    this.lang = lang;
    this.src = src;
    this.lines = src.split("\n");
  }

  lineText(n) { return (this.lines[n - 1] || "").trim(); }

  slice(toks) { return this.src.slice(toks[0].s, toks[toks.length - 1].e); }
}

// ----- brace languages (C, C++, Java, JavaScript) -----
function parseBrace(prog) {
  const { lang } = prog;
  const toks = tokenize(prog.src, lang);
  const P = new Parser(toks, lang, prog.src);

  const lineOf = () => P.lineNo();

  function skipTo(op) { while (!P.done() && !P.isOp(op)) P.next(); if (!P.done()) P.next(); }

  function exprWithRange() {
    const start = P.i;
    const node = P.parseExpr();
    return { node, toks: P.toks.slice(start, P.i) };
  }

  function parseCondition() {
    P.expectOp("(");
    const r = exprWithRange();
    P.expectOp(")");
    return r;
  }

  function parseBlockOrOne() {
    if (P.isOp("{")) {
      P.next();
      const body = [];
      while (!P.done() && !P.isOp("}")) { const s = parseStatement(); if (s) body.push(s); }
      P.expectOp("}");
      return body;
    }
    const s = parseStatement();
    return s ? [s] : [];
  }

  function parseDeclarators(type, line, srcLine) {
    const out = [];
    for (;;) {
      const nameTok = P.next();
      if (!nameTok || nameTok.t !== "id") fail(line, "This line could not be understood.");
      if (P.isOp("[")) fail(line, "Arrays are not supported in movies yet.");
      if (P.isOp("(")) fail(line, "Functions are not supported in movies yet.");
      let init = null;
      let initToks = null;
      if (P.isOp("=")) {
        P.next();
        const r = exprWithRange();
        init = r.node;
        initToks = r.toks;
      }
      out.push({ k: "decl", name: nameTok.v, vtype: type, init, initToks, line, src: srcLine });
      if (P.isOp(",")) { P.next(); continue; }
      break;
    }
    return out;
  }

  function parseSimple(allowDecl = true) {
    const line = lineOf();
    const t = P.peek();
    const srcLine = prog.lineText(line);

    // declarations
    if (allowDecl && t.t === "id" && (TYPE_WORDS.has(t.v) || MODIFIERS.has(t.v) || (lang === "javascript" && JS_DECL.has(t.v)))) {
      let type = null;
      while (P.peek() && P.peek().t === "id" && (TYPE_WORDS.has(P.peek().v) || MODIFIERS.has(P.peek().v) || (lang === "javascript" && JS_DECL.has(P.peek().v)))) {
        const w = P.next().v;
        if (TYPE_WORDS.has(w) && w !== "unsigned" && w !== "signed" && (!type || type === "long" || type === "short")) type = type === "long" && w === "long" ? "long" : w;
        else if (TYPE_WORDS.has(w) && !type) type = w;
      }
      if (type === "auto" || type === "var") type = null;
      if (lang === "cpp" && P.isOp("::")) fail(line, "This line is not supported in movies yet.");
      const decls = parseDeclarators(type, line, srcLine);
      return decls.length === 1 ? decls[0] : { k: "multi", list: decls };
    }

    // std::string etc.
    if (lang === "cpp" && t.t === "id" && t.v === "std" && P.isOp("::", 1) && P.peek(2) && P.peek(2).v === "string") {
      P.next(); P.next(); P.next();
      return parseDeclarators("string", line, srcLine);
    }

    // prefix ++x / --x
    if (t.t === "op" && (t.v === "++" || t.v === "--")) {
      P.next();
      const nameTok = P.next();
      return { k: "assign", name: nameTok.v, op: t.v === "++" ? "+=" : "-=", init: { n: "lit", t: "int", v: 1 }, initToks: null, line, src: srcLine, incr: true };
    }

    // print statements
    const printStmt = tryPrint(line, srcLine);
    if (printStmt) return printStmt;

    if (t.t === "id") {
      const nameTok = P.next();
      const n = P.peek();
      if (n && n.t === "op" && (n.v === "++" || n.v === "--")) {
        P.next();
        return { k: "assign", name: nameTok.v, op: n.v === "++" ? "+=" : "-=", init: { n: "lit", t: "int", v: 1 }, initToks: null, line, src: srcLine, incr: true };
      }
      if (n && n.t === "op" && ["=", "+=", "-=", "*=", "/=", "%="].includes(n.v)) {
        P.next();
        const r = exprWithRange();
        return { k: "assign", name: nameTok.v, op: n.v, init: r.node, initToks: r.toks, line, src: srcLine };
      }
      if (n && n.t === "op" && n.v === "(") fail(line, `The function "${nameTok.v}" is not supported in movies yet.`);
      if (n && n.t === "id") fail(line, "This kind of line is not supported in movies yet.");
    }

    fail(line, "This kind of line is not supported in movies yet.");
    return null;
  }

  function tryPrint(line, srcLine) {
    const t = P.peek();

    if (lang === "cpp" && ((t.t === "id" && t.v === "cout") || (t.t === "id" && t.v === "std" && P.isOp("::", 1) && P.peek(2) && P.peek(2).v === "cout"))) {
      if (t.v === "std") { P.next(); P.next(); }
      P.next();
      const pieces = [];
      while (P.isOp("<<")) {
        P.next();
        if (P.peek() && P.peek().t === "id" && (P.peek().v === "endl" || (P.peek().v === "std" && P.peek(2) && P.peek(2).v === "endl"))) {
          if (P.peek().v === "std") { P.next(); P.next(); }
          P.next();
          pieces.push({ endl: true });
        } else {
          // an operand ends at the next << (shift is not used in beginner programs)
          const start = P.i;
          let depth = 0;
          let j = P.i;
          while (j < P.toks.length) {
            const x = P.toks[j];
            if (x.t === "op" && (x.v === "(" )) depth += 1;
            if (x.t === "op" && x.v === ")") depth -= 1;
            if (depth === 0 && x.t === "op" && (x.v === "<<" || x.v === ";")) break;
            j += 1;
          }
          const sub = new Parser(P.toks.slice(start, j), lang, prog.src);
          pieces.push({ expr: sub.parseExpr() });
          P.i = j;
        }
      }
      return { k: "print", mode: "cout", pieces, line, src: srcLine };
    }

    // name( ... ) style
    let name = t.t === "id" ? t.v : "";
    let k = 1;
    while (P.isOp(".", k - 1 + 0) === false && false) k += 1;
    if (t.t === "id") {
      let j = 0;
      while (P.isOp(".", j + 1) && P.peek(j + 2) && P.peek(j + 2).t === "id") { name += `.${P.peek(j + 2).v}`; j += 2; }
      if (lang === "c" || lang === "cpp") { /* printf / puts */ }
      if (PRINT_NAMES[lang].includes(name) && P.isOp("(", j + 1)) {
        for (let q = 0; q < j + 2; q += 1) P.next();
        const args = [];
        const kwargs = {};
        if (!P.isOp(")")) {
          for (;;) {
            if (lang === "python" && P.peek().t === "id" && P.isOp("=", 1)) { const key = P.next().v; P.next(); kwargs[key] = P.parseExpr(); }
            else args.push(P.parseExpr());
            if (P.isOp(",")) P.next(); else break;
          }
        }
        P.expectOp(")");
        return { k: "print", mode: name, args, kwargs, line, src: srcLine };
      }
    }

    return null;
  }

  function parseStatement() {
    const t = P.peek();
    if (!t) return null;
    const line = t.line;
    const srcLine = prog.lineText(line);

    if (t.t === "op" && t.v === ";") { P.next(); return null; }
    if (t.t === "op" && t.v === "{") return { k: "block", body: parseBlockOrOne(), line };

    if (t.t === "id") {
      if (t.v === "if") {
        P.next();
        const branches = [];
        const c = parseCondition();
        branches.push({ cond: c.node, toks: c.toks, body: parseBlockOrOne(), line });
        let elseBody = null;
        let elseLine = null;
        while (P.isId("else")) {
          const elseTok = P.next();
          if (P.isId("if")) {
            const l2 = P.next().line;
            const c2 = parseCondition();
            branches.push({ cond: c2.node, toks: c2.toks, body: parseBlockOrOne(), line: l2 });
          } else {
            elseLine = elseTok.line;
            elseBody = parseBlockOrOne();
            break;
          }
        }
        return { k: "if", branches, elseBody, elseLine, line, src: srcLine };
      }

      if (t.v === "while") {
        P.next();
        const c = parseCondition();
        return { k: "while", cond: c.node, toks: c.toks, body: parseBlockOrOne(), line, src: srcLine };
      }

      if (t.v === "do") fail(line, "do-while loops are not supported in movies yet.");

      if (t.v === "for") {
        P.next();
        P.expectOp("(");
        if (lang === "java" || lang === "javascript" || lang === "cpp") {
          // for (x : list) / for (x of list) are not supported
          let j = P.i;
          while (j < P.toks.length && !(P.toks[j].t === "op" && (P.toks[j].v === ";" || P.toks[j].v === ")"))) {
            if ((P.toks[j].t === "op" && P.toks[j].v === ":") || (P.toks[j].t === "id" && (P.toks[j].v === "of" || P.toks[j].v === "in"))) fail(line, "Loops over lists are not supported in movies yet.");
            j += 1;
          }
        }
        let init = null;
        if (!P.isOp(";")) init = parseSimple(true);
        P.expectOp(";");
        let cond = null;
        let condToks = null;
        if (!P.isOp(";")) { const r = exprWithRange(); cond = r.node; condToks = r.toks; }
        P.expectOp(";");
        let update = null;
        if (!P.isOp(")")) update = parseSimple(false);
        P.expectOp(")");
        return { k: "for", init, cond, toks: condToks, update, body: parseBlockOrOne(), line, src: srcLine };
      }

      if (t.v === "break" || t.v === "continue") { P.next(); if (P.isOp(";")) P.next(); return { k: t.v, line }; }
      if (t.v === "return") { P.next(); while (!P.done() && !P.isOp(";")) P.next(); if (P.isOp(";")) P.next(); return null; }
      if (t.v === "function" || t.v === "def" || t.v === "class") fail(line, "Functions and classes are not supported in movies yet.");
      if (["scanf", "cin", "Scanner", "gets", "getchar", "prompt", "readline"].includes(t.v)) fail(line, "Programs that ask for input are not supported in movies yet.");
    }

    const stmt = parseSimple(true);
    if (P.isOp(";")) P.next();
    else if (!P.done() && !P.isOp("}")) fail(line, "A ';' is missing at the end of this line.");
    return stmt;
  }

  // top level: skip wrappers, find main()
  function parseTop() {
    const body = [];
    while (!P.done()) {
      const t = P.peek();

      if (t.t === "id" && (t.v === "import" || t.v === "package" || t.v === "using" || t.v === "namespace")) { skipTo(";"); continue; }

      let m = 0;
      while (P.peek(m) && P.peek(m).t === "id" && MODIFIERS.has(P.peek(m).v)) m += 1;

      if (P.peek(m) && P.peek(m).t === "id" && (P.peek(m).v === "class" || P.peek(m).v === "interface")) {
        while (!P.done() && !P.isOp("{")) P.next();
        P.next();
        body.push(...parseTop());
        if (P.isOp("}")) P.next();
        continue;
      }

      if (t.t === "op" && t.v === "}") return body;

      // main function in C / C++ / Java: [modifiers] type main ( ... ) {
      let j = 0;
      while (P.peek(j) && P.peek(j).t === "id" && P.peek(j).v !== "main" && j < 8 && !P.isOp("(", j)) j += 1;
      if (P.peek(j) && P.peek(j).t === "id" && P.peek(j).v === "main" && P.isOp("(", j + 1) && lang !== "javascript") {
        for (let q = 0; q <= j; q += 1) P.next();
        skipTo(")");
        while (!P.done() && !P.isOp("{")) P.next();
        body.push(...parseBlockOrOne());
        continue;
      }

      // other function definitions
      if (lang !== "javascript" && t.t === "id" && (TYPE_WORDS.has(t.v) || t.v === "void" || MODIFIERS.has(t.v))) {
        let q = 0;
        while (P.peek(q) && P.peek(q).t === "id") q += 1;
        if (P.isOp("(", q)) fail(t.line, "Functions are not supported in movies yet.");
      }

      const s = parseStatement();
      if (s) body.push(s);
    }
    return body;
  }

  return parseTop();
}

// ----- Python (indentation based) -----
function parsePython(prog) {
  const rawLines = prog.src.split("\n");
  let offset = 0;
  const lines = [];

  rawLines.forEach((text, idx) => {
    const start = offset;
    offset += text.length + 1;
    if (!text.trim() || text.trim().startsWith("#")) return;
    let indent = 0;
    for (const ch of text) { if (ch === " ") indent += 1; else if (ch === "\t") indent += 4; else break; }
    const content = text.slice(text.length - text.trimStart().length);
    lines.push({ indent, line: idx + 1, toks: tokenize(content, "python", idx + 1, start + (text.length - content.length)), src: text.trim() });
  });

  let pos = 0;

  function parseBlock(indent) {
    const body = [];
    while (pos < lines.length && lines[pos].indent >= indent) {
      if (lines[pos].indent > indent) fail(lines[pos].line, "The spaces at the start of this line do not match the lines above.");
      body.push(parseLine(indent));
    }
    return body;
  }

  function childBlock(parentIndent, line) {
    if (pos >= lines.length || lines[pos].indent <= parentIndent) fail(line, "This line needs an indented block under it.");
    return parseBlock(lines[pos].indent);
  }

  function lineParser(L) { return new Parser(L.toks, "python", prog.src); }

  function headerCondition(L, skipWords) {
    const P = lineParser(L);
    for (let k = 0; k < skipWords; k += 1) P.next();
    const start = P.i;
    const node = P.parseExpr();
    const toks = P.toks.slice(start, P.i);
    P.expectOp(":");
    if (!P.done()) fail(L.line, "This line has extra text after the ':'.");
    return { node, toks };
  }

  function parseLine(indent) {
    const L = lines[pos];
    pos += 1;
    const t = L.toks[0];
    const P = lineParser(L);

    if (t.t === "id") {
      if (t.v === "if") {
        const c = headerCondition(L, 1);
        const branches = [{ cond: c.node, toks: c.toks, body: childBlock(indent, L.line), line: L.line }];
        let elseBody = null;
        let elseLine = null;
        while (pos < lines.length && lines[pos].indent === indent && lines[pos].toks[0].t === "id" && ["elif", "else"].includes(lines[pos].toks[0].v)) {
          const E = lines[pos];
          pos += 1;
          if (E.toks[0].v === "elif") {
            const c2 = headerCondition(E, 1);
            branches.push({ cond: c2.node, toks: c2.toks, body: childBlock(indent, E.line), line: E.line });
          } else {
            elseLine = E.line;
            elseBody = childBlock(indent, E.line);
            break;
          }
        }
        return { k: "if", branches, elseBody, elseLine, line: L.line, src: L.src };
      }

      if (t.v === "while") {
        const c = headerCondition(L, 1);
        return { k: "while", cond: c.node, toks: c.toks, body: childBlock(indent, L.line), line: L.line, src: L.src };
      }

      if (t.v === "for") {
        P.next();
        const varTok = P.next();
        if (!varTok || varTok.t !== "id" || !P.isId("in")) fail(L.line, "This for loop is not supported in movies yet.");
        P.next();
        if (!P.isId("range") || !P.isOp("(", 1)) fail(L.line, "Only loops over range(...) are supported in movies yet.");
        P.next();
        P.next();
        const args = [];
        while (!P.isOp(")")) { args.push(P.parseExpr()); if (P.isOp(",")) P.next(); else break; }
        P.expectOp(")");
        P.expectOp(":");
        if (args.length < 1 || args.length > 3) fail(L.line, "range() needs 1 to 3 values.");
        return { k: "forrange", name: varTok.v, args, body: childBlock(indent, L.line), line: L.line, src: L.src, text: prog.src.slice(L.toks[1].s, L.toks[L.toks.length - 2].e) };
      }

      if (["pass"].includes(t.v)) return { k: "pass", line: L.line };
      if (t.v === "break" || t.v === "continue") return { k: t.v, line: L.line };
      if (t.v === "def" || t.v === "class" || t.v === "lambda") fail(L.line, "Functions and classes are not supported in movies yet.");
      if (["import", "from"].includes(t.v)) return { k: "pass", line: L.line };
      if (["return", "global", "del", "try", "with", "assert", "raise", "while", "elif", "else"].includes(t.v)) fail(L.line, `"${t.v}" is not supported in movies yet.`);
      if (t.v === "input") fail(L.line, "Programs that ask for input are not supported in movies yet.");

      if (t.v === "print" && P.isOp("(", 1)) {
        P.next();
        P.next();
        const args = [];
        const kwargs = {};
        while (!P.isOp(")")) {
          if (P.peek().t === "id" && P.isOp("=", 1)) { const key = P.next().v; P.next(); kwargs[key] = P.parseExpr(); }
          else args.push(P.parseExpr());
          if (P.isOp(",")) P.next(); else break;
        }
        P.expectOp(")");
        if (!P.done()) fail(L.line, "This line has extra text at the end.");
        return { k: "print", mode: "print", args, kwargs, line: L.line, src: L.src };
      }

      // assignment
      const second = L.toks[1];
      if (second && second.t === "op" && ["=", "+=", "-=", "*=", "/=", "%=", "//=", "**="].includes(second.v)) {
        P.next();
        P.next();
        const start = P.i;
        const node = P.parseExpr();
        const toks = P.toks.slice(start, P.i);
        if (!P.done()) fail(L.line, "This line has extra text at the end.");
        return { k: "assign", name: t.v, op: second.v, init: node, initToks: toks, line: L.line, src: L.src };
      }
      if (second && second.t === "op" && second.v === ",") fail(L.line, "Assigning several variables on one line is not supported in movies yet.");
    }

    fail(L.line, "This kind of line is not supported in movies yet.");
    return null;
  }

  const body = [];
  while (pos < lines.length) {
    if (lines[pos].indent !== lines[0].indent) fail(lines[pos].line, "The spaces at the start of this line do not match the lines above.");
    body.push(parseLine(lines[0].indent));
  }
  return body;
}

// ---------------------------------------------------------------
// Execution
// ---------------------------------------------------------------
function valsText(toks, ctx, prog) {
  if (!toks || toks.length === 0) return "";
  let out = "";
  let prevEnd = toks[0].s;

  toks.forEach((tok, k) => {
    out += prog.src.slice(prevEnd, tok.s);
    const prev = toks[k - 1];
    const next = toks[k + 1];
    if (tok.t === "id" && ctx.vars.has(tok.v) && !(prev && prev.t === "op" && prev.v === ".") && !(next && next.t === "op" && next.v === "(")) {
      out += toLabel(ctx.vars.get(tok.v), ctx.lang);
    } else out += prog.src.slice(tok.s, tok.e);
    prevEnd = tok.e;
  });

  return out;
}

function ensureRoom(ctx) {
  ctx.steps += 1;
  if (ctx.steps > LIMITS.steps) fail(0, "The program runs too long to make a movie.");
  if (ctx.events.length > LIMITS.events) fail(0, "This program has too many steps for a movie. Try fewer loop rounds.");
}

function setVar(ctx, prog, name, value, stmt, exprText, exprVals, oldCell) {
  const declared = ctx.types.get(name) || null;
  const final = coerce(value, declared);
  const first = !ctx.vars.has(name);
  const old = oldCell || ctx.vars.get(name);
  ctx.vars.set(name, final);
  const event = {
    type: first ? "assign" : "update",
    line: stmt.line,
    src: stmt.src || prog.lineText(stmt.line),
    name,
    value: toLabel(final, ctx.lang),
    vtype: typeName(final, ctx.lang, declared),
  };
  if (exprText) event.expr = exprText;
  if (exprVals && exprVals !== exprText) event.exprVals = exprVals;
  if (!first && old) event.old = toLabel(old, ctx.lang);
  ctx.events.push(event);
  return final;
}

function execDecl(stmt, ctx, prog) {
  if (stmt.vtype) ctx.types.set(stmt.name, stmt.vtype);
  if (!stmt.init) return;
  const v = evalExpr(stmt.init, ctx);
  const text = stmt.initToks ? prog.slice(stmt.initToks) : "";
  const isLit = stmt.init.n === "lit" || (stmt.init.n === "un" && stmt.init.a.n === "lit");
  setVar(ctx, prog, stmt.name, v, stmt, isLit ? "" : text, isLit ? "" : valsText(stmt.initToks, ctx, prog));
}

function execAssign(stmt, ctx, prog) {
  const rhs = evalExpr(stmt.init, ctx);
  const rhsText = stmt.initToks ? prog.slice(stmt.initToks) : "1";
  const rhsVals = stmt.initToks ? valsText(stmt.initToks, ctx, prog) : "1";
  let value = rhs;
  let exprText = "";
  let exprVals = "";

  if (stmt.op === "=") {
    const isLit = stmt.init.n === "lit" || (stmt.init.n === "un" && stmt.init.a.n === "lit");
    exprText = isLit ? "" : rhsText;
    exprVals = isLit ? "" : rhsVals;
  } else {
    if (!ctx.vars.has(stmt.name)) fail(stmt.line, `"${stmt.name}" has no value yet when it is used.`);
    const sign = stmt.op.slice(0, -1);
    value = evalBinary({ op: sign, a: { n: "var", name: stmt.name }, b: stmt.init }, ctx);
    const left = stmt.name;
    exprText = `${left} ${sign} ${rhsText}`;
    exprVals = `${toLabel(ctx.vars.get(stmt.name), ctx.lang)} ${sign} ${rhsVals}`;
  }

  setVar(ctx, prog, stmt.name, value, stmt, exprText, exprVals);
}

function execPrint(stmt, ctx, prog) {
  const { lang } = ctx;
  let text = "";
  let nl = true;
  let uses = [];

  if (stmt.mode === "cout") {
    nl = false;
    for (const p of stmt.pieces) {
      if (p.endl) { text += "\n"; nl = true; continue; }
      const x = evalExpr(p.expr, ctx);
      text += toText(x, lang);
      uses = uses.concat(collectVars(p.expr));
      nl = text.endsWith("\n");
    }
  } else {
    const args = stmt.args.map((a) => evalExpr(a, ctx));
    stmt.args.forEach((a) => { uses = uses.concat(collectVars(a)); });

    if (stmt.mode === "printf" || stmt.mode === "System.out.printf") {
      if (!args.length || args[0].t !== "str") fail(stmt.line, "printf needs a text with % signs first.");
      text = cFormat(args[0].v, args.slice(1), lang, stmt.line);
      nl = text.endsWith("\n");
    } else if (stmt.mode === "puts") {
      text = `${args.length ? toText(args[0], lang) : ""}\n`;
    } else if (stmt.mode === "System.out.print") {
      text = args.map((x) => toText(x, lang)).join("");
      nl = false;
    } else if (stmt.mode === "System.out.println") {
      text = `${args.map((x) => toText(x, lang)).join("")}\n`;
    } else {
      const sep = stmt.kwargs && stmt.kwargs.sep ? toText(evalExpr(stmt.kwargs.sep, ctx), lang) : " ";
      const end = stmt.kwargs && stmt.kwargs.end ? toText(evalExpr(stmt.kwargs.end, ctx), lang) : "\n";
      text = args.map((x) => toText(x, lang)).join(sep) + end;
    }
    if (stmt.mode !== "System.out.print") nl = text.endsWith("\n");
  }

  ctx.out += text;
  uses = [...new Set(uses)].filter((name) => ctx.vars.has(name));

  ctx.events.push({
    type: "print",
    line: stmt.line,
    src: stmt.src || prog.lineText(stmt.line),
    text: text.replace(/\n$/, ""),
    nl,
    uses,
  });
}

function runBlock(body, ctx, prog) {
  for (const stmt of body) {
    const flow = runStmt(stmt, ctx, prog);
    if (flow) return flow;
  }
  return null;
}

function condEvent(stmt, c, ctx, prog) {
  return {
    cond: prog.slice(c.toks),
    condVals: valsText(c.toks, ctx, prog),
  };
}

function runStmt(stmt, ctx, prog) {
  ensureRoom(ctx);

  switch (stmt.k) {
    case "decl": execDecl(stmt, ctx, prog); return null;
    case "multi": stmt.list.forEach((d) => execDecl(d, ctx, prog)); return null;
    case "assign": execAssign(stmt, ctx, prog); return null;
    case "print": execPrint(stmt, ctx, prog); return null;
    case "pass": return null;
    case "break": return "break";
    case "continue": return "continue";
    case "block": return runBlock(stmt.body, ctx, prog);

    case "if": {
      let taken = false;
      for (let b = 0; b < stmt.branches.length; b += 1) {
        const br = stmt.branches[b];
        const result = truthy(evalExpr(br.cond, ctx));
        ctx.events.push({
          type: "branch",
          line: br.line,
          src: prog.lineText(br.line),
          kind: b === 0 ? "if" : "elif",
          ...condEvent(stmt, br, ctx, prog),
          result,
        });
        if (result) {
          taken = true;
          const flow = runBlock(br.body, ctx, prog);
          if (flow) return flow;
          break;
        }
      }
      if (!taken && stmt.elseBody) {
        ctx.events.push({ type: "branch", line: stmt.elseLine, src: prog.lineText(stmt.elseLine), kind: "else", cond: "else", condVals: "", result: true });
        const flow = runBlock(stmt.elseBody, ctx, prog);
        if (flow) return flow;
      }
      return null;
    }

    case "while":
    case "for": {
      const isFor = stmt.k === "for";
      if (isFor && stmt.init) runStmt(stmt.init, ctx, prog);
      let round = 0;

      for (;;) {
        ensureRoom(ctx);
        const result = stmt.cond ? truthy(evalExpr(stmt.cond, ctx)) : true;
        const info = stmt.toks ? condEvent(stmt, stmt, ctx, prog) : { cond: "forever", condVals: "" };
        round += 1;
        if (round > LIMITS.loopRounds) fail(stmt.line, "This loop runs too many rounds for a movie.");
        ctx.events.push({ type: "loop", line: stmt.line, src: stmt.src, op: isFor ? "for" : "while", ...info, result, round });
        if (!result) break;

        const flow = runBlock(stmt.body, ctx, prog);
        if (flow === "break") {
          ctx.events.push({ type: "loop", line: stmt.line, src: stmt.src, op: isFor ? "for" : "while", ...info, result: false, round: round + 1, broke: true });
          return null;
        }
        if (isFor && stmt.update) runStmt(stmt.update, ctx, prog);
      }
      return null;
    }

    case "forrange": {
      const nums = stmt.args.map((a) => Number(evalExpr(a, ctx).v));
      const [start, stop, step] = nums.length === 1 ? [0, nums[0], 1] : [nums[0], nums[1], nums[2] ?? 1];
      if (step === 0) fail(stmt.line, "range() step cannot be 0.");
      const label = `range(${nums.join(", ")})`;
      let round = 0;

      for (let x = start; step > 0 ? x < stop : x > stop; x += step) {
        round += 1;
        if (round > LIMITS.loopRounds) fail(stmt.line, "This loop runs too many rounds for a movie.");
        ensureRoom(ctx);
        ctx.vars.set(stmt.name, V.int(x));
        ctx.events.push({
          type: "loop", line: stmt.line, src: stmt.src, op: "for", cond: label, condVals: label, result: true, round,
          name: stmt.name, value: String(x), vtype: "int", first: round === 1 && !ctx.seen?.has(stmt.name),
        });
        const flow = runBlock(stmt.body, ctx, prog);
        if (flow === "break") {
          ctx.events.push({ type: "loop", line: stmt.line, src: stmt.src, op: "for", cond: label, condVals: label, result: false, round: round + 1, broke: true });
          return null;
        }
      }
      ctx.events.push({ type: "loop", line: stmt.line, src: stmt.src, op: "for", cond: label, condVals: label, result: false, round: round + 1 });
      return null;
    }

    default:
      fail(stmt.line || 0, "This kind of line is not supported in movies yet.");
  }

  return null;
}

// ---------------------------------------------------------------
// Public function
// ---------------------------------------------------------------
export function traceSimple(language, code) {
  if (!SUPPORTED_LANGUAGES.includes(language)) return { ok: false, timeline: [], output: "", reason: "This language is not supported." };
  if (typeof code !== "string" || !code.trim()) return { ok: false, timeline: [], output: "", reason: "Please write some code first." };

  const src = code.replace(/\r\n/g, "\n");
  const prog = new Program(language, src);
  const ctx = { lang: language, vars: new Map(), types: new Map(), events: [], out: "", steps: 0 };

  try {
    const ast = language === "python" ? parsePython(prog) : parseBrace(prog);
    runBlock(ast, ctx, prog);
  } catch (error) {
    if (error instanceof Unsupported) {
      return { ok: false, timeline: [], output: ctx.out, reason: error.line ? `Line ${error.line}: ${error.reason}` : error.reason };
    }
    return { ok: false, timeline: [], output: ctx.out, reason: "This program could not be turned into a movie." };
  }

  if (ctx.events.length === 0) return { ok: false, timeline: [], output: ctx.out, reason: "This program has nothing a movie can show yet." };

  return { ok: true, timeline: ctx.events.map((event, i) => ({ i, ...event })), output: ctx.out, reason: "" };
}
