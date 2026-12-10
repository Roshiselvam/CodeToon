// Makes a Tamil voice pronounce English words (variable names, keywords) correctly.
//
// WHY THIS EXISTS
// A Tamil text-to-speech voice reads Latin letters with Tamil sound rules, so
// "age" becomes "Aagey". The fix is to hand the voice the word written in Tamil
// script ("ஏஜ்"). The screen keeps showing `age` - only the voice text changes.
//
// Order of attempts for every English word:
//   1. the WORDS dictionary (exact, hand-checked)
//   2. a plural of a dictionary word (apples -> apple + s)
//   3. a single letter -> its letter name (x -> எக்ஸ்)
//   4. a rule-based guess for everything else (best effort)
//
// No React and no browser code, so it can be tested in Node.

const LETTER_NAMES = {
  a: "ஏ", b: "பி", c: "சி", d: "டி", e: "ஈ", f: "எஃப்", g: "ஜி", h: "ஹெச்",
  i: "ஐ", j: "ஜே", k: "கே", l: "எல்", m: "எம்", n: "என்", o: "ஓ", p: "பி",
  q: "க்யூ", r: "ஆர்", s: "எஸ்", t: "டி", u: "யூ", v: "வி", w: "டபிள்யூ",
  x: "எக்ஸ்", y: "வை", z: "ஸீ",
};

// Add words here whenever you hear one pronounced badly.
const WORDS = {
  // common variable names
  age: "ஏஜ்", name: "நேம்", names: "நேம்ஸ்", count: "கவுண்ட்", total: "டோட்டல்",
  sum: "சம்", result: "ரிசல்ட்", value: "வேல்யூ", values: "வேல்யூஸ்",
  number: "நம்பர்", numbers: "நம்பர்ஸ்", num: "நம்", price: "ப்ரைஸ்",
  marks: "மார்க்ஸ்", mark: "மார்க்", score: "ஸ்கோர்", scores: "ஸ்கோர்ஸ்",
  speed: "ஸ்பீடு", balance: "பேலன்ஸ்", salary: "சாலரி", student: "ஸ்டூடன்ட்",
  students: "ஸ்டூடன்ட்ஸ்", city: "சிட்டி", item: "ஐட்டம்", items: "ஐட்டம்ஸ்",
  data: "டேட்டா", text: "டெக்ஸ்ட்", msg: "மெசேஜ்", message: "மெசேஜ்",
  key: "கீ", index: "இண்டெக்ஸ்", temp: "டெம்ப்", average: "ஆவரேஜ்", avg: "ஆவரேஜ்",
  max: "மேக்ஸ்", min: "மின்", area: "ஏரியா", length: "லெங்த்", width: "விட்த்",
  height: "ஹைட்", radius: "ரேடியஸ்", apple: "ஆப்பிள்", apples: "ஆப்பிள்ஸ்",
  mango: "மாங்கோ", mangoes: "மாங்கோஸ்", banana: "பனானா", bananas: "பனானாஸ்",
  fruit: "ஃப்ரூட்", fruits: "ஃப்ரூட்ஸ்", book: "புக்", books: "புக்ஸ்",
  money: "மணி", amount: "அமவுண்ட்", cost: "காஸ்ட்", discount: "டிஸ்கவுண்ட்",
  tax: "டாக்ஸ்", bill: "பில்", first: "ஃபர்ஸ்ட்", second: "செகண்ட்",
  last: "லாஸ்ட்", step: "ஸ்டெப்", temperature: "டெம்பரேச்சர்", user: "யூசர்",
  password: "பாஸ்வேர்ட்", email: "ஈமெயில்", file: "ஃபைல்", file1: "ஃபைல்",
  new: "நியூ", old: "ஓல்ட்", big: "பிக்", small: "ஸ்மால்", even: "ஈவன்",
  odd: "ஆட்", prime: "ப்ரைம்", square: "ஸ்கொயர்", cube: "கியூப்",
  add: "ஆட்", fact: "ஃபேக்ட்", factorial: "ஃபேக்டோரியல்", fib: "ஃபிப்",
  fibonacci: "ஃபிபனாச்சி", my: "மை", me: "மீ", you: "யூ", your: "யுவர்", the: "த",
  program: "ப்ரோகிராம்", code: "கோட்", variable: "வேரியபிள்", box: "பாக்ஸ்",

  // programming words
  print: "பிரிண்ட்", println: "பிரிண்ட்லைன்", printf: "பிரிண்ட்எஃப்",
  scanf: "ஸ்கேன்எஃப்", input: "இன்புட்", output: "அவுட்புட்", int: "இன்ட்",
  integer: "இன்டிஜர்", float: "ஃபிளோட்", double: "டபுள்", string: "ஸ்ட்ரிங்",
  str: "ஸ்ட்ரிங்", bool: "பூல்", boolean: "பூலியன்", char: "கேரக்டர்",
  list: "லிஸ்ட்", array: "அரே", dict: "டிக்ஷனரி", set: "செட்", tuple: "டப்புள்",
  if: "இஃப்", else: "எல்ஸ்", elif: "எல்ஸ் இஃப்", for: "ஃபார்", while: "வொயில்",
  loop: "லூப்", function: "ஃபங்ஷன்", def: "டெஃப்", return: "ரிட்டர்ன்",
  true: "ட்ரூ", false: "ஃபால்ஸ்", none: "நன்", null: "நல்", var: "வேர்",
  let: "லெட்", const: "கான்ஸ்ட்", main: "மெயின்", void: "வாய்டு",
  public: "பப்ளிக்", static: "ஸ்டாட்டிக்", class: "கிளாஸ்", system: "சிஸ்டம்",
  out: "அவுட்", console: "கன்சோல்", log: "லாக்", range: "ரேஞ்ச்", len: "லென்",
  append: "அப்பெண்ட்", import: "இம்போர்ட்", and: "ஆண்ட்", or: "ஆர்", not: "நாட்",
  in: "இன்", is: "இஸ்", cout: "சி அவுட்", cin: "சி இன்", std: "ஸ்டி",
  include: "இன்க்ளூட்", break: "பிரேக்", continue: "கன்டினியூ", try: "ட்ரை",
  except: "எக்ஸெப்ட்", catch: "கேட்ச்", switch: "ஸ்விட்ச்", case: "கேஸ்",
  python: "பைதான்", java: "ஜாவா", javascript: "ஜாவாஸ்கிரிப்ட்",
};

// ---------------------------------------------------------------
// Rule-based guess for words that are not in the dictionary
// ---------------------------------------------------------------
const CONS = {
  b: "ப", c: "க", d: "ட", f: "ஃப", g: "க", h: "ஹ", j: "ஜ", k: "க", l: "ல",
  m: "ம", n: "ன", p: "ப", q: "க", r: "ர", s: "ஸ", t: "ட", v: "வ", w: "வ",
  y: "ய", z: "ஸ",
};

const SHORT = {
  a: { sign: "", alone: "அ" },
  e: { sign: "ெ", alone: "எ" },
  i: { sign: "ி", alone: "இ" },
  o: { sign: "ொ", alone: "ஒ" },
  u: { sign: "ு", alone: "உ" },
};

const LONG = {
  a: { sign: "ே", alone: "ஏ" },
  e: { sign: "ீ", alone: "ஈ" },
  i: { sign: "ை", alone: "ஐ" },
  o: { sign: "ோ", alone: "ஓ" },
  u: { sign: "ூ", alone: "ஊ" },
};

const PULLI = "்";

const CONSONANT_GROUPS = {
  tch: ["ச"], sh: ["ஷ"], ch: ["ச"], th: ["த"], ph: ["ஃப"], ck: ["க"],
  kn: ["ன"], wr: ["ர"], wh: ["வ"], ng: ["ங"], gh: [], qu: ["க", "வ"],
};

const VOWEL_GROUPS = {
  ee: LONG.e, ea: LONG.e, oo: LONG.u, ai: LONG.a, ay: LONG.a, oa: LONG.o,
  ou: { sign: "ௌ", alone: "அவ்" }, ow: { sign: "ௌ", alone: "அவ்" },
};

function guessTamil(word) {
  let w = word;
  let longAt = -1;

  // "age", "cake", "note": a vowel + consonant + silent e makes the vowel long
  const magic = w.match(/^[a-z]*([aeiou])[^aeiou]{1,2}e$/);
  if (magic && w.length >= 3) {
    longAt = w.slice(0, -1).search(/[aeiou][^aeiou]{1,2}$/);
  }

  const softNextAtEnd = longAt >= 0; // the dropped "e" still makes c and g soft
  if (longAt >= 0) w = w.slice(0, -1);

  let out = "";
  let pending = null;

  const addConsonant = (base) => {
    if (pending) out += pending + PULLI;
    pending = base;
  };

  const addVowel = (vowel) => {
    if (pending) {
      out += pending + vowel.sign;
      pending = null;
    } else {
      out += vowel.alone;
    }
  };

  let i = 0;

  while (i < w.length) {
    const three = w.slice(i, i + 3);
    const two = w.slice(i, i + 2);
    const ch = w[i];

    if (CONSONANT_GROUPS[three]) {
      CONSONANT_GROUPS[three].forEach(addConsonant);
      i += 3;
      continue;
    }

    if (CONSONANT_GROUPS[two]) {
      CONSONANT_GROUPS[two].forEach(addConsonant);
      i += 2;
      continue;
    }

    if (VOWEL_GROUPS[two]) {
      addVowel(VOWEL_GROUPS[two]);
      i += 2;
      continue;
    }

    if (ch === "x") {
      addConsonant("க");
      addConsonant("ஸ");
      i += 1;
      continue;
    }

    if ("aeiou".includes(ch)) {
      addVowel(i === longAt ? LONG[ch] : SHORT[ch]);
      i += 1;
      continue;
    }

    if (ch === "y" && i > 0 && i === w.length - 1) {
      addVowel(LONG.e); // "city", "happy"
      i += 1;
      continue;
    }

    if (CONS[ch]) {
      const next = w[i + 1] ?? (softNextAtEnd ? "e" : "");
      let base = CONS[ch];

      if (ch === "c" && "eiy".includes(next) && next) base = "ஸ";
      if (ch === "g" && "eiy".includes(next) && next) base = "ஜ";

      // doubled letters sound like one ("ll", "tt", "pp")
      if (w[i + 1] === ch) i += 1;

      addConsonant(base);
      i += 1;
      continue;
    }

    i += 1; // anything unknown is skipped
  }

  if (pending) out += pending + PULLI;

  return out;
}

// ---------------------------------------------------------------
// public API
// ---------------------------------------------------------------
function wordToTamil(raw) {
  const word = raw.toLowerCase();

  if (WORDS[word]) return WORDS[word];

  if (word.length > 2 && word.endsWith("s") && WORDS[word.slice(0, -1)]) {
    return `${WORDS[word.slice(0, -1)]}ஸ்`;
  }

  if (word.length === 1) return LETTER_NAMES[word] || "";

  return guessTamil(word);
}

// "total_marks" and "totalMarks" both become two words: total + marks
function identifierToTamil(token) {
  return token
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/([A-Za-z])(\d)/g, "$1 $2")
    .replace(/(\d)([A-Za-z])/g, "$1 $2")
    .split(/[_\s]+/)
    .filter(Boolean)
    .map((part) => (/^\d+$/.test(part) ? part : wordToTamil(part)))
    .join(" ");
}

// Turns every run of English letters in `text` into Tamil script.
// Tamil text, digits and punctuation are left untouched.
export function tamilizeEnglish(text) {
  return String(text ?? "")
    .replace(/`/g, "")
    .replace(/\bc\+\+/gi, " சி பிளஸ் பிளஸ் ")
    .replace(/[A-Za-z][A-Za-z0-9_]*/g, (token) => ` ${identifierToTamil(token)} `)
    // "age-ல" : glue a Tamil ending onto the word, keep a space before a vowel ending
    .replace(/\s+-(?=[\u0B95-\u0BB9])/g, "")
    .replace(/\s+-(?=[\u0B85-\u0B94])/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Only a Tamil voice needs this; English voices read English words correctly.
export function isTamilVoice(voice) {
  return /^ta([-_]|$)/i.test(String(voice?.lang || ""));
}
