// The "director": turns the events from miniTracer.js into a movie script.
// Every scene has:
//   line   the code line to highlight
//   who    who is talking: "teacher" or a variable name
//   text   { en, tg, tv }  English, Tanglish (shown), Tamil-script (read by the Tamil voice)
//   acts   instructions for the 3D engine (see movieEngine.js)
//
// Long loops are shortened: rounds 1, 2 and the last one are played fully and
// the rounds in between are fast-forwarded in one scene.

const LANG_NAMES = { python: "Python", c: "C", cpp: "C plus plus", java: "Java", javascript: "JavaScript" };
const MAX_FULL_ROUNDS = 4;

// ---------- small text helpers ----------
const plain = (v) => String(v ?? "").replace(/^(["'])([\s\S]*)\1$/, "$2");

const kindOf = (vtype) => {
  const t = String(vtype || "").toLowerCase();
  if (["int", "long", "short", "byte", "size_t", "unsigned"].includes(t)) return { en: "a whole number", tg: "oru muzhu ennu (whole number)", tv: "ஒரு முழு எண்" };
  if (["float", "double", "number"].includes(t)) return { en: "a number", tg: "oru number", tv: "ஒரு நம்பர்" };
  if (["str", "string"].includes(t)) return { en: "text", tg: "text (vaarthai)", tv: "ஒரு டெக்ஸ்ட்" };
  if (["bool", "boolean"].includes(t)) return { en: "a true or false value", tg: "true / false value", tv: "ட்ரூ ஆர் ஃபால்ஸ் வேல்யூ" };
  if (t === "char") return { en: "a single letter", tg: "oru ezhuthu", tv: "ஒரு எழுத்து" };
  return { en: "a value", tg: "oru value", tv: "ஒரு வேல்யூ" };
};

const EN_OPS = [
  [/>=/g, " is greater than or equal to "], [/<=/g, " is less than or equal to "],
  [/!=/g, " is not equal to "], [/===|==/g, " is equal to "],
  [/&&|\band\b/g, " and "], [/\|\||\bor\b/g, " or "],
  [/>/g, " is greater than "], [/</g, " is less than "],
  [/(\d|\)|["'\w])\s*\+\s*(?=[\w("'-])/g, "$1 plus "], [/(\d|\)|["'\w])\s*-\s*(?=[\w("'])/g, "$1 minus "],
  [/\*\*/g, " to the power "], [/\*/g, " times "], [/\/\//g, " divided by "], [/\//g, " divided by "], [/%/g, " remainder "],
];
const TV_OPS = [
  [/>=/g, " பெரியது அல்லது சமம் "], [/<=/g, " சிறியது அல்லது சமம் "],
  [/!=/g, " சமம் இல்லை "], [/===|==/g, " சமம் "],
  [/&&|\band\b/g, " மற்றும் "], [/\|\||\bor\b/g, " அல்லது "],
  [/>/g, " பெரியது "], [/</g, " சிறியது "],
  [/(\d|\)|["'\w])\s*\+\s*(?=[\w("'-])/g, "$1 ப்ளஸ் "], [/(\d|\)|["'\w])\s*-\s*(?=[\w("'])/g, "$1 மைனஸ் "],
  [/\*\*/g, " பவர் "], [/\*/g, " மல்டிப்ளை "], [/\/\//g, " டிவைட் "], [/\//g, " டிவைட் "], [/%/g, " மாடுலோ "],
];

function words(text, table) {
  let out = plain(String(text ?? ""));
  table.forEach(([re, to]) => { out = out.replace(re, to); });
  return out.replace(/["']/g, "").replace(/\s+/g, " ").trim();
}

const speakEn = (t) => words(t, EN_OPS);
const speakTv = (t) => words(t, TV_OPS);
const clip = (t, n = 40) => (String(t).length > n ? `${String(t).slice(0, n - 1)}…` : String(t));

const list = (names) => names.join(", ");
const listEn = (names) => (names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0] || "");

// ---------- how each language's "output command" is explained ----------
// Finds which output command a line really uses (from the source text of that line).
function printKind(src, language) {
  const s = String(src || "");
  if (/\bcout\b/.test(s)) return "cout";
  if (/System\.out\.printf\b/.test(s)) return "javaPrintf";
  if (/System\.out\.println\b/.test(s)) return "javaPrintln";
  if (/System\.out\.print\b/.test(s)) return "javaPrint";
  if (/console\.log\b/.test(s)) return "consoleLog";
  if (/\bputs\s*\(/.test(s)) return "puts";
  if (/\bprintf\s*\(/.test(s)) return "printf";
  if (/\bprint\s*\(/.test(s)) return "pyPrint";
  return { c: "printf", cpp: "cout", java: "javaPrintln", javascript: "consoleLog" }[language] || "pyPrint";
}

// Explains THAT command in English (en), Tanglish (tg) and Tamil script (tv).
function printExplain(src, language) {
  const s = String(src || "");
  const kind = printKind(s, language);
  const nl = /\bendl\b|\\n/.test(s);
  const pct = /%[-\d.]*[a-zA-Z]/.test(s);
  const fstr = /\bf["']/.test(s);
  const cppNote = language === "cpp" && (kind === "printf" || kind === "puts");

  switch (kind) {
    case "cout":
      return {
        en: `cout is how C plus plus shows things on the screen. The << arrows push each piece into cout, one after another.${nl ? " endl, or a backslash n, means go to the next line." : ""}`,
        tg: `cout na C++ la screen la kaattura command. << arrow ovvoru piece ayum onnu appuram onnu-nu cout kulla thalli vidum.${nl ? " endl illa \\n na adutha line ku po nu artham." : ""}`,
        tv: `சிஅவுட்னா சி பிளஸ் பிளஸ்ல ஸ்கிரீன்ல காட்டுற கமாண்ட். << அம்புக்குறி ஒவ்வொரு பீஸையும் ஒண்ணுக்கப்புறம் ஒண்ணா சிஅவுட்டுக்குள்ள தள்ளி விடும்.${nl ? " எண்ட்எல் னா அடுத்த லைனுக்கு போன்னு அர்த்தம்." : ""}`,
      };
    case "printf":
      return {
        en: `printf is the C command to show things on the screen.${pct ? " The percent signs, like percent d for a whole number, are blanks. The computer fills them with the values written after the text, in order." : ""}${nl ? " A backslash n means go to the next line." : ""}${cppNote ? " C plus plus can use printf too, because it comes from C." : ""}`,
        tg: `printf na C la screen la kaattura command.${pct ? " %d maadhiri % sign ellaam khaali idam. Text ku apram ezhudhura values order-a adhula nirambum." : ""}${nl ? " \\n na adutha line ku po nu artham." : ""}${cppNote ? " C++ layum printf use pannalaam, adhu C la irundhu vandhadhu." : ""}`,
        tv: `பிரிண்ட்எஃப்னா சி-ல ஸ்கிரீன்ல காட்டுற கமாண்ட்.${pct ? " பர்சன்ட் டி மாதிரி குறிகள் எல்லாம் காலி இடங்கள். டெக்ஸ்ட்டுக்கு அப்புறம் எழுதுற வேல்யூஸ் வரிசையா அதுல நிரம்பும்." : ""}${nl ? " பேக்ஸ்லாஷ் என்னா அடுத்த லைனுக்கு போன்னு அர்த்தம்." : ""}${cppNote ? " சி பிளஸ் பிளஸ்லயும் பிரிண்ட்எஃப் யூஸ் பண்ணலாம்." : ""}`,
      };
    case "puts":
      return {
        en: `puts shows a piece of text and then moves to the next line by itself.${cppNote ? " It comes from C, and C plus plus can use it too." : ""}`,
        tg: `puts na text ah kaattitu thaana adutha line ku pogum.`,
        tv: `புட்ஸ்னா டெக்ஸ்ட்ட காட்டிட்டு தானா அடுத்த லைனுக்கு போகும்.`,
      };
    case "javaPrintln":
      return {
        en: `System dot out dot println is how Java shows something on the screen. System is a built-in class, out means the screen, and println means print and then go to the next line.`,
        tg: `System.out.println na Java la screen la kaattura vazhi. System na ulle irukkura oru class, out na screen, println na kaattitu adutha line ku po nu artham.`,
        tv: `சிஸ்டம் டாட் அவுட் டாட் பிரிண்ட்எல்என்னா ஜாவால ஸ்கிரீன்ல காட்டுற வழி. சிஸ்டம்னா உள்ளேயே இருக்கற ஒரு கிளாஸ், அவுட்னா ஸ்கிரீன், பிரிண்ட்எல்என்னா காட்டிட்டு அடுத்த லைனுக்கு போன்னு அர்த்தம்.`,
      };
    case "javaPrint":
      return {
        en: `System dot out dot print shows something on the screen in Java, but it stays on the same line. The next output continues right after it.`,
        tg: `System.out.print Java la screen la kaattum, aana adutha line ku pogaadhu. Adutha output adhe line la thodarum.`,
        tv: `சிஸ்டம் டாட் அவுட் டாட் பிரிண்ட் ஜாவால ஸ்கிரீன்ல காட்டும், ஆனா அடுத்த லைனுக்கு போகாது. அடுத்த அவுட்புட் அதே லைன்லயே தொடரும்.`,
      };
    case "javaPrintf":
      return {
        en: `System dot out dot printf shows text with blanks in Java. The percent signs, like percent d, are filled with the values written after the text, in order.`,
        tg: `System.out.printf Java la text la khaali idam (% sign) vachirukkum. Text ku apram ezhudhura values order-a adhula nirambum.`,
        tv: `சிஸ்டம் டாட் அவுட் டாட் பிரிண்ட்எஃப் ஜாவால காலி இடங்களோட டெக்ஸ்ட் காட்டும். பர்சன்ட் டி மாதிரி குறிகள்ல, டெக்ஸ்ட்டுக்கு அப்புறம் எழுதுற வேல்யூஸ் வரிசையா நிரம்பும்.`,
      };
    case "consoleLog":
      return {
        en: `console dot log is how JavaScript shows something. It writes to the console, and every console dot log goes on a new line.`,
        tg: `console.log na JavaScript la kaattura command. Adhu console la varum, ovvoru thadavayum pudhu line la varum.`,
        tv: `கன்சோல் டாட் லாக்னா ஜாவாஸ்கிரிப்ட்ல காட்டுற கமாண்ட். அது கன்சோல்ல வரும், ஒவ்வொரு தடவையும் புது லைன்ல வரும்.`,
      };
    default: // Python
      return {
        en: `print is Python's command to show something on the screen, and it goes to the next line when it finishes.${fstr ? " The f before the quotes lets you put variables inside curly brackets." : ""}`,
        tg: `print na Python la screen la kaattura command, mudinjadhum adutha line ku pogum.${fstr ? " Quote ku munnaadi f potta, { } kulla variable podalaam." : ""}`,
        tv: `பிரிண்ட்னா பைத்தான்ல ஸ்கிரீன்ல காட்டுற கமாண்ட், முடிஞ்சதும் அடுத்த லைனுக்கு போகும்.${fstr ? " கொட்டேஷனுக்கு முன்னாடி எஃப் போட்டா, கர்லி பிராக்கெட்டுக்குள்ள வேரியபிள் போடலாம்." : ""}`,
      };
  }
}

// ---------- program structure: header files, imports, main, class ----------
// Explains the lines the tracer skips (#include, using namespace, import, class, main).
const C_HEADERS = {
  "stdio.h": {
    en: "stdio dot h is the standard input output toolbox. It gives you printf to show things on the screen and scanf to read what the user types.",
    tg: "stdio.h na standard input output toolbox. Idhula printf (screen la kaattum), scanf (user type pannadha padikkum) irukku.",
    tv: "ஸ்டிடியோ டாட் ஹெச்னா ஸ்டாண்டர்ட் இன்புட் அவுட்புட் டூல்பாக்ஸ். இதுல பிரிண்ட்எஃப் ஸ்கிரீன்ல காட்டும், ஸ்கேன்எஃப் யூசர் டைப் பண்றத படிக்கும்.",
  },
  "stdlib.h": {
    en: "stdlib dot h has general helpers, like rand for random numbers, exit to stop the program, and malloc to ask for memory.",
    tg: "stdlib.h la general helpers irukku, rand (random number), exit (program ah nirutha), malloc (memory kekka).",
    tv: "ஸ்டிடிலிப் டாட் ஹெச்ல பொதுவான உதவி ஃபங்ஷன்ஸ் இருக்கு. ராண்ட் ரேண்டம் நம்பர் தரும், எக்ஸிட் ப்ரோகிராமை நிறுத்தும், மால்லாக் மெமரி கேக்கும்.",
  },
  "string.h": {
    en: "string dot h has functions for text, like strlen to count the letters and strcpy to copy text.",
    tg: "string.h la text ku functions irukku, strlen (ezhuthukkal ennum) and strcpy (text ah copy panna).",
    tv: "ஸ்ட்ரிங் டாட் ஹெச்ல டெக்ஸ்ட்டுக்கான ஃபங்ஷன்ஸ் இருக்கு. ஸ்ட்ரிலன் எழுத்துக்களை எண்ணும், ஸ்ட்ரிகாபி டெக்ஸ்ட்ட காபி பண்ணும்.",
  },
  "math.h": {
    en: "math dot h has maths functions, like sqrt for square root and pow for power.",
    tg: "math.h la maths functions irukku, sqrt (square root) and pow (power).",
    tv: "மேத் டாட் ஹெச்ல கணக்கு ஃபங்ஷன்ஸ் இருக்கு. ஸ்கொயர் ரூட்டுக்கு எஸ்க்யூஆர்டி, பவருக்கு பவ்.",
  },
  "time.h": {
    en: "time dot h has functions to work with time and dates.",
    tg: "time.h la neram, thethi (date) kooda velai seiya functions irukku.",
    tv: "டைம் டாட் ஹெச்ல நேரம், தேதியோட வேலை செய்ய ஃபங்ஷன்ஸ் இருக்கு.",
  },
  "ctype.h": {
    en: "ctype dot h has functions to check letters, like isdigit to check for a digit and toupper to make a capital letter.",
    tg: "ctype.h la ezhuthukkalai check panna functions irukku, isdigit (number a nu paakka), toupper (periya ezhuthu aakka).",
    tv: "சிடைப் டாட் ஹெச்ல எழுத்துக்களை செக் பண்ற ஃபங்ஷன்ஸ் இருக்கு. இஸ்டிஜிட் நம்பரான்னு பாக்கும், டூஅப்பர் பெரிய எழுத்தா மாத்தும்.",
  },
  "stdbool.h": {
    en: "stdbool dot h gives C the bool type, with true and false.",
    tg: "stdbool.h C ku bool type ah tharum, adhula true and false irukku.",
    tv: "ஸ்டிடிபூல் டாட் ஹெச் சி-க்கு பூல் டைப்ப தரும், அதுல ட்ரூ ஃபால்ஸ் இருக்கு.",
  },
};

const CPP_HEADERS = {
  iostream: {
    en: "iostream means input output stream. It gives you cout to show things on the screen, cin to read what the user types, and endl to move to the next line.",
    tg: "iostream na input output stream. Idhula cout (screen la kaattum), cin (user type pannadha padikkum), endl (adutha line ku pogum) irukku.",
    tv: "ஐஓஸ்ட்ரீம்னா இன்புட் அவுட்புட் ஸ்ட்ரீம். இதுல சிஅவுட் ஸ்கிரீன்ல காட்டும், சிஇன் யூசர் டைப் பண்றத படிக்கும், எண்ட்எல் அடுத்த லைனுக்கு போகும்.",
  },
  string: {
    en: "string gives you the string type, which stores text.",
    tg: "string header string type ah tharum, adhu text ah store pannum.",
    tv: "ஸ்ட்ரிங் ஹெடர் ஸ்ட்ரிங் டைப்ப தரும், அது டெக்ஸ்ட்ட ஸ்டோர் பண்ணும்.",
  },
  vector: {
    en: "vector gives you the vector type, a list that can grow when you add more items.",
    tg: "vector header vector ah tharum, adhu items serkka serkka valarura list.",
    tv: "வெக்டர் ஹெடர் வெக்டர்ன்ற லிஸ்ட்ட தரும், அது ஐட்டம்ஸ் சேர்க்க சேர்க்க வளரும்.",
  },
  cmath: {
    en: "cmath has maths functions, like sqrt for square root and pow for power.",
    tg: "cmath la maths functions irukku, sqrt (square root) and pow (power).",
    tv: "சிமேத்ல கணக்கு ஃபங்ஷன்ஸ் இருக்கு. ஸ்கொயர் ரூட்டுக்கு எஸ்க்யூஆர்டி, பவருக்கு பவ்.",
  },
  algorithm: {
    en: "algorithm has ready-made helpers like sort, min and max.",
    tg: "algorithm la ready-made helpers irukku, sort, min, max maadhiri.",
    tv: "அல்காரிதம்ல ரெடிமேட் உதவி ஃபங்ஷன்ஸ் இருக்கு, சார்ட், மின், மேக்ஸ் மாதிரி.",
  },
  iomanip: {
    en: "iomanip has tools to format the output, like setprecision to control decimal places.",
    tg: "iomanip la output ah format panna tools irukku, setprecision (decimal ennikkai).",
    tv: "ஐஓமேனிப்ல அவுட்புட்ட ஃபார்மேட் பண்ற டூல்ஸ் இருக்கு, செட்ப்ரிசிஷன் டெசிமல் எண்ணிக்கைய கட்டுப்படுத்தும்.",
  },
  cstdio: {
    en: "cstdio brings C's printf and scanf into C plus plus.",
    tg: "cstdio C oda printf, scanf ah C++ ku kondu varum.",
    tv: "சிஸ்டிடியோ சி-யோட பிரிண்ட்எஃப், ஸ்கேன்எஃப்ப சி பிளஸ் பிளஸ்க்கு கொண்டு வரும்.",
  },
  cstdlib: {
    en: "cstdlib has general helpers, like rand for random numbers and exit to stop the program.",
    tg: "cstdlib la general helpers irukku, rand (random number), exit (program ah nirutha).",
    tv: "சிஸ்டிடிலிப்ல பொதுவான உதவி ஃபங்ஷன்ஸ் இருக்கு, ராண்ட் ரேண்டம் நம்பர், எக்ஸிட் ப்ரோகிராமை நிறுத்தும்.",
  },
  cstring: {
    en: "cstring has C style text functions, like strlen and strcpy.",
    tg: "cstring la C style text functions irukku, strlen, strcpy maadhiri.",
    tv: "சிஸ்ட்ரிங்ல சி ஸ்டைல் டெக்ஸ்ட் ஃபங்ஷன்ஸ் இருக்கு, ஸ்ட்ரிலன், ஸ்ட்ரிகாபி மாதிரி.",
  },
  "bits/stdc++.h": {
    en: "bits slash stdc plus plus dot h is a shortcut that includes almost every C plus plus header at once. It works in some compilers like GCC, but it is not standard, so real projects include only the headers they need.",
    tg: "bits/stdc++.h oru shortcut, adhu kittathatta ellaa C++ headers ah oree thadavai include pannum. GCC maadhiri sila compilers la work aagum, aana adhu standard illa. Real projects ku thevaiyaana headers mattum include pannuvaanga.",
    tv: "பிட்ஸ் ஸ்லாஷ் ஸ்டிடிசி பிளஸ் பிளஸ் டாட் ஹெச் ஒரு ஷார்ட்கட், கிட்டத்தட்ட எல்லா சி பிளஸ் பிளஸ் ஹெடர்ஸையும் ஒரே தடவையில சேர்க்கும். ஜிசிசி மாதிரி சில கம்பைலர்ல வேலை செய்யும், ஆனா இது ஸ்டாண்டர்ட் இல்ல. ரியல் ப்ராஜெக்ட்ஸ்ல தேவையான ஹெடர்ஸ் மட்டும் சேர்ப்பாங்க.",
  },
};

const JAVA_CLASSES = {
  Scanner: {
    en: "Scanner is the class that reads what the user types.",
    tg: "Scanner na user type pannadha padikkura class.",
    tv: "ஸ்கேனர்னா யூசர் டைப் பண்றத படிக்கற கிளாஸ்.",
  },
  ArrayList: {
    en: "ArrayList is a list that can grow when you add more items.",
    tg: "ArrayList na items serkka serkka valarura list.",
    tv: "அரேலிஸ்ட்னா ஐட்டம்ஸ் சேர்க்க சேர்க்க வளரும் லிஸ்ட்.",
  },
  Arrays: {
    en: "Arrays has helpers for arrays, like sort and toString.",
    tg: "Arrays la array ku helpers irukku, sort, toString maadhiri.",
    tv: "அரேஸ்ல அரே-க்கான உதவி ஃபங்ஷன்ஸ் இருக்கு, சார்ட், டூஸ்ட்ரிங் மாதிரி.",
  },
  Random: {
    en: "Random is the class that gives random numbers.",
    tg: "Random na random numbers tharura class.",
    tv: "ராண்டம்னா ரேண்டம் நம்பர்ஸ் தர்ற கிளாஸ்.",
  },
};

const PY_MODULES = {
  math: {
    en: "math has maths tools, like sqrt for square root, pow for power, and pi.",
    tg: "math la maths tools irukku, sqrt (square root), pow (power), pi.",
    tv: "மேத்ல கணக்கு டூல்ஸ் இருக்கு, ஸ்கொயர் ரூட்டுக்கு எஸ்க்யூஆர்டி, பவர், பை.",
  },
  random: {
    en: "random gives you random numbers and random choices.",
    tg: "random la random numbers, random choices kidaikkum.",
    tv: "ராண்டம்ல ரேண்டம் நம்பர்ஸ், ரேண்டம் சாய்சஸ் கிடைக்கும்.",
  },
  time: {
    en: "time lets your program work with time, like waiting for a few seconds.",
    tg: "time la neram kooda velai seiyalaam, konjam second wait panna maadhiri.",
    tv: "டைம்ல நேரத்தோட வேலை செய்யலாம், கொஞ்ச செகண்ட் வெயிட் பண்ற மாதிரி.",
  },
  datetime: {
    en: "datetime lets your program work with dates and times.",
    tg: "datetime la thethi, neram kooda velai seiyalaam.",
    tv: "டேட்டைம்ல தேதி, நேரத்தோட வேலை செய்யலாம்.",
  },
  os: {
    en: "os lets your program talk to the operating system, like files and folders.",
    tg: "os la operating system kooda pesalaam, files, folders maadhiri.",
    tv: "ஓஎஸ்ல ஆபரேட்டிங் சிஸ்டத்தோட பேசலாம், ஃபைல்ஸ், ஃபோல்டர்ஸ் மாதிரி.",
  },
  sys: {
    en: "sys gives information about Python itself, like the command line arguments.",
    tg: "sys la Python pathi information kidaikkum, command line arguments maadhiri.",
    tv: "சிஸ்ல பைத்தான் பத்தின தகவல் கிடைக்கும், கமாண்ட் லைன் ஆர்குமெண்ட்ஸ் மாதிரி.",
  },
};

function structureScenes(code, language) {
  const lines = String(code || "").split("\n");
  const scenes = [];
  const add = (line, en, tg, tv) => scenes.push({ line, who: "teacher", acts: [], text: { en, tg, tv } });
  const srcOf = (i) => lines[i - 1].trim();
  const langEn = language === "cpp" ? "C plus plus" : LANG_NAMES[language] || language;

  if (language === "c" || language === "cpp") {
    const table = language === "cpp" ? CPP_HEADERS : C_HEADERS;
    const incs = [];
    lines.forEach((l, i) => {
      const m = l.match(/^\s*#\s*include\s*[<"]([^>"]+)[>"]/);
      if (m) incs.push({ name: m[1].trim(), line: i + 1 });
    });

    incs.slice(0, 4).forEach((h, k) => {
      const info = table[h.name] || {
        en: `${h.name} is another header file. It brings in more ready-made commands.`,
        tg: `${h.name} innoru header file. Adhu innum konjam ready-made commands ah kondu varum.`,
        tv: `${h.name} இன்னொரு ஹெடர் ஃபைல். அது இன்னும் கொஞ்சம் ரெடிமேட் கமாண்ட்ஸ கொண்டு வரும்.`,
      };
      const intro = k === 0;
      add(
        h.line,
        `Line ${h.line}: ${srcOf(h.line)}. ${intro ? "A header file is a ready-made toolbox of commands that other programmers wrote. The include line copies that toolbox into your program before it runs, so you can use its commands. " : ""}${info.en}`,
        `Line ${h.line}: ${srcOf(h.line)}. ${intro ? "Header file na vera programmers ezhudhi vechirukkura ready-made commands toolbox. #include potta adhu unga program run aagarathukku munnaadi ulle serndhuduum, appo adhoda commands ah nee use pannalaam. " : ""}${info.tg}`,
        `லைன் ${h.line}. ${intro ? "ஹெடர் ஃபைல்னா மத்த ப்ரோகிராமர்ஸ் எழுதி வச்சிருக்கற ரெடிமேட் கமாண்ட்ஸ் டூல்பாக்ஸ். இன்க்ளூட் போட்டா அது உங்க ப்ரோகிராம் ரன் ஆகறதுக்கு முன்னாடியே உள்ள சேர்ந்துடும், அப்போ அதோட கமாண்ட்ஸ யூஸ் பண்ணலாம். " : ""}${info.tv}`
      );
    });
    if (incs.length > 4) {
      const rest = incs.length - 4;
      add(
        incs[4].line,
        `The other ${rest} include ${rest > 1 ? "lines bring" : "line brings"} in more ready-made toolboxes in the same way.`,
        `Meedhi irukkura ${rest} include ${rest > 1 ? "lines um" : "line um"} adhe maadhiri innum ready-made toolboxes ah kondu varum.`,
        `மீதி இருக்கற ${rest} இன்க்ளூட் லைன்ஸும் அதே மாதிரி இன்னும் ரெடிமேட் டூல்பாக்ஸ கொண்டு வரும்.`
      );
    }

    const us = lines.findIndex((l) => /^\s*using\s+namespace\s+std\s*;/.test(l)) + 1;
    if (language === "cpp" && us > 0) {
      add(
        us,
        `Line ${us}: ${srcOf(us)}. Everything in the C plus plus standard toolbox lives inside a group called std. This line says: I will use that group directly. Because of it, you can write cout instead of std colon colon cout.`,
        `Line ${us}: ${srcOf(us)}. C++ standard toolbox la irukkura ellaam "std" nu oru group kulla irukku. Indha line "andha group ah direct ah use panren" nu solludhu. Adhunaala std::cout ku badhila cout nu ezhudhalaam.`,
        `லைன் ${us}. சி பிளஸ் பிளஸ் ஸ்டாண்டர்ட் டூல்பாக்ஸ்ல இருக்கறது எல்லாமே ஸ்டிடி னு ஒரு குரூப்புக்குள்ள இருக்கு. இந்த லைன், அந்த குரூப்ப நேரடியா யூஸ் பண்றேன்னு சொல்லுது. அதனால ஸ்டிடி கோலன் கோலன் சிஅவுட்னு எழுதாம சிஅவுட்னு மட்டும் எழுதலாம்.`
      );
    }

    const mn = lines.findIndex((l) => /\bmain\s*\(/.test(l)) + 1;
    if (mn > 0) {
      const ret = /\breturn\s+0\s*;/.test(code);
      add(
        mn,
        `Line ${mn}: ${srcOf(mn).replace(/\s*\{\s*$/, "")}. Every ${langEn} program starts running from main. The computer finds main and runs the lines inside the curly brackets, from top to bottom. The int before main means main gives back a whole number when it finishes.${ret ? " The return 0 at the end means: everything went fine." : ""}`,
        `Line ${mn}: ${srcOf(mn).replace(/\s*\{\s*$/, "")}. Ovvoru ${langEn} program um main la irundhu thaan run aagum. Computer main ah kandupidichu, { } kulla irukkura lines ah mela irundhu keezha run pannum. main munnaadi irukkura int na, main mudinjadhum oru muzhu ennai thirumba tharum nu artham.${ret ? " Kadaisila return 0 na, ellaam sariyaa mudinjuchu nu artham." : ""}`,
        `லைன் ${mn}. ஒவ்வொரு ${language === "cpp" ? "சி பிளஸ் பிளஸ்" : "சி"} ப்ரோகிராமும் மெயின்ல இருந்துதான் ரன் ஆகும். கம்ப்யூட்டர் மெயின கண்டுபிடிச்சு, கர்லி பிராக்கெட்டுக்குள்ள இருக்கற லைன்ஸ மேலேர்ந்து கீழே ரன் பண்ணும். மெயினுக்கு முன்னாடி இருக்கற இன்ட்னா, மெயின் முடிஞ்சதும் ஒரு முழு எண்ண திருப்பி தரும்னு அர்த்தம்.${ret ? " கடைசில ரிட்டர்ன் ஜீரோனா, எல்லாம் சரியா முடிஞ்சுதுன்னு அர்த்தம்." : ""}`
      );
    }
  }

  if (language === "java") {
    const imps = [];
    lines.forEach((l, i) => {
      const m = l.match(/^\s*import\s+(?:static\s+)?([\w.]+?)(\.\*)?\s*;/);
      if (m) imps.push({ full: m[1], star: Boolean(m[2]), line: i + 1 });
    });
    imps.slice(0, 3).forEach((im, k) => {
      const shortName = im.full.split(".").pop();
      const info = JAVA_CLASSES[shortName];
      const intro = k === 0;
      add(
        im.line,
        `Line ${im.line}: ${srcOf(im.line)}. ${intro ? "An import line brings a ready-made class from Java's library into your program. Think of it as taking a tool out of a big toolbox. " : ""}${im.star ? `The star means every class inside ${im.full}.` : info ? `${im.full.replace(/\./g, " dot ")} is where it lives. ${info.en}` : `${shortName} is a ready-made class from ${im.full.split(".").slice(0, -1).join(" dot ") || "Java"}.`}`,
        `Line ${im.line}: ${srcOf(im.line)}. ${intro ? "import line Java library la irundhu ready-made class ah unga program ku kondu varum. Periya toolbox la irundhu oru tool edukkura maadhiri. " : ""}${im.star ? `Star na ${im.full} kulla irukkura ellaa class um nu artham.` : info ? `Adhu ${im.full} la irukku. ${info.tg}` : `${shortName} na ${im.full.split(".").slice(0, -1).join(".") || "Java"} la irukkura ready-made class.`}`,
        `லைன் ${im.line}. ${intro ? "இம்போர்ட் லைன் ஜாவா லைப்ரரில இருந்து ரெடிமேட் கிளாஸ உங்க ப்ரோகிராமுக்கு கொண்டு வரும். பெரிய டூல்பாக்ஸ்ல இருந்து ஒரு டூல் எடுக்கற மாதிரி. " : ""}${im.star ? `ஸ்டார்னா ${im.full.replace(/\./g, " டாட் ")} உள்ள இருக்கற எல்லா கிளாஸும்னு அர்த்தம்.` : info ? info.tv : `${shortName} ஒரு ரெடிமேட் கிளாஸ்.`}`
      );
    });

    const cl = lines.findIndex((l) => /^\s*(public\s+)?(final\s+)?class\s+\w+/.test(l)) + 1;
    if (cl > 0) {
      const name = (lines[cl - 1].match(/class\s+(\w+)/) || [])[1];
      add(
        cl,
        `Line ${cl}: ${srcOf(cl).replace(/\s*\{\s*$/, "")}. In Java, all code lives inside a class. This class is called ${name}. The word public means any other code can use it.`,
        `Line ${cl}: ${srcOf(cl).replace(/\s*\{\s*$/, "")}. Java la ellaa code um oru class kulla thaan irukkanum. Indha class oda peyar ${name}. public na vera edhu venumnaalum idha use pannalaam nu artham.`,
        `லைன் ${cl}. ஜாவால எல்லா கோடும் ஒரு கிளாஸ்க்குள்ளதான் இருக்கணும். இந்த கிளாஸோட பேர் ${name}. பப்ளிக்னா வேற எதுவும் இத யூஸ் பண்ணலாம்னு அர்த்தம்.`
      );
    }

    const mn = lines.findIndex((l) => /\bmain\s*\(/.test(l)) + 1;
    if (mn > 0) {
      add(
        mn,
        `Line ${mn}: ${srcOf(mn).replace(/\s*\{\s*$/, "")}. main is the place where Java starts running. public means the Java system can call it from outside. static means it can run without making an object first. void means it gives nothing back. String array args holds any extra words typed when the program starts.`,
        `Line ${mn}: ${srcOf(mn).replace(/\s*\{\s*$/, "")}. main thaan Java run aaga aarambikkura idam. public na Java system veliya irundhu idha call pannalaam. static na object create pannaama run aagum. void na edhuvum thirumba tharaadhu. String[] args na program start pannum bodhu type panna extra vaarthaigal.`,
        `லைன் ${mn}. மெயின்தான் ஜாவா ரன் ஆக ஆரம்பிக்கற இடம். பப்ளிக்னா ஜாவா சிஸ்டம் வெளிய இருந்து இத கூப்பிடலாம். ஸ்டாட்டிக்னா ஆப்ஜெக்ட் உருவாக்காமலே ரன் ஆகும். வாய்டுனா எதுவும் திருப்பி தராது. ஸ்ட்ரிங் அரே ஆர்க்ஸ்னா ப்ரோகிராம் ஸ்டார்ட் பண்ணும்போது டைப் பண்ற கூடுதல் வார்த்தைகள்.`
      );
    }
  }

  if (language === "python") {
    const imps = [];
    lines.forEach((l, i) => {
      const m = l.match(/^\s*(?:from\s+([\w.]+)\s+import\s+.+|import\s+([\w.]+))/);
      if (m) imps.push({ mod: (m[1] || m[2]).split(".")[0], line: i + 1 });
    });
    imps.slice(0, 3).forEach((im, k) => {
      const info = PY_MODULES[im.mod];
      const intro = k === 0;
      add(
        im.line,
        `Line ${im.line}: ${srcOf(im.line)}. ${intro ? "An import line brings a ready-made module into your program. A module is a file of tools that other people wrote. " : ""}${info ? info.en : `${im.mod} is another ready-made module with more tools.`}`,
        `Line ${im.line}: ${srcOf(im.line)}. ${intro ? "import line oru ready-made module ah unga program ku kondu varum. Module na vera aalungal ezhudhi vechirukkura tools file. " : ""}${info ? info.tg : `${im.mod} innoru ready-made module, adhula innum tools irukku.`}`,
        `லைன் ${im.line}. ${intro ? "இம்போர்ட் லைன் ஒரு ரெடிமேட் மாட்யூல உங்க ப்ரோகிராமுக்கு கொண்டு வரும். மாட்யூல்னா மத்தவங்க எழுதி வச்சிருக்கற டூல்ஸ் ஃபைல். " : ""}${info ? info.tv : `${im.mod} இன்னொரு ரெடிமேட் மாட்யூல், அதுல இன்னும் டூல்ஸ் இருக்கு.`}`
      );
    });
  }

  return scenes;
}

// ---------- per-language concepts: types, for-loop parts, range, branch syntax, summary ----------
const joinNote = (a, b) => {
  if (!a) return b || null;
  if (!b) return a;
  return { en: `${a.en} ${b.en}`, tg: `${a.tg} ${b.tg}`, tv: `${a.tv} ${b.tv}` };
};

const TYPE_NOTES = {
  int: { en: "a whole number, like 5 or minus 2", tg: "muzhu ennai, 5 illa -2 maadhiri", tv: "முழு எண், 5 இல்ல மைனஸ் 2 மாதிரி" },
  long: { en: "a big whole number", tg: "periya muzhu ennai", tv: "பெரிய முழு எண்" },
  short: { en: "a small whole number", tg: "chinna muzhu ennai", tv: "சின்ன முழு எண்" },
  float: { en: "a number with a decimal point, like 3.5", tg: "decimal point ulla ennai, 3.5 maadhiri", tv: "டெசிமல் பாயிண்ட் இருக்கற எண், 3.5 மாதிரி" },
  double: { en: "a decimal number with more precision than float", tg: "float ah vida thuliyamaana decimal ennai", tv: "ஃப்ளோட்டவிட துல்லியமான டெசிமல் எண்" },
  char: { en: "a single character, written in single quotes like the letter A", tg: "oru ezhuthu mattum, single quotes kulla ezhudhuvom, 'A' maadhiri", tv: "ஒரே ஒரு எழுத்து, சிங்கிள் கொட்டேஷன்ல எழுதுவோம், 'ஏ' மாதிரி" },
  bool: { en: "True or False", tg: "True illa False", tv: "ட்ரூ இல்ல ஃபால்ஸ்" },
  boolean: { en: "True or False", tg: "true illa false", tv: "ட்ரூ இல்ல ஃபால்ஸ்" },
  string: { en: "text, written in double quotes", tg: "text, double quotes kulla ezhudhuvom", tv: "டெக்ஸ்ட், டபுள் கொட்டேஷன்ல எழுதுவோம்" },
  String: { en: "text, written in double quotes. In Java, String starts with a capital S, because it is a class", tg: "text, double quotes kulla ezhudhuvom. Java la String periya S la aarambikkum, adhu oru class", tv: "டெக்ஸ்ட், டபுள் கொட்டேஷன்ல எழுதுவோம். ஜாவால ஸ்ட்ரிங் பெரிய எஸ்ல ஆரம்பிக்கும், ஏன்னா அது ஒரு கிளாஸ்" },
  auto: { en: "the computer works out the type by itself from the value", tg: "value paathu computer thaanaave type ah kandupidikkum", tv: "வேல்யூவ பாத்து கம்ப்யூட்டரே டைப்ப கண்டுபிடிக்கும்" },
};

// Explains the declaration keyword of a line, the first time each one appears.
function declNote(src, language, noteOnce) {
  const s = String(src || "");
  const semi = /;\s*$/.test(s) && noteOnce("semicolon");
  const semiNote = { en: "The semicolon at the end finishes the statement.", tg: "Kadaisila irukkura semicolon indha statement mudinjadhu nu solludhu.", tv: "கடைசில இருக்கற செமிகோலன் இந்த ஸ்டேட்மென்ட் முடிஞ்சதுன்னு சொல்லுது." };
  let note = null;

  if (language === "python") {
    if (noteOnce("pytype")) {
      note = {
        en: "Python does not need a type word. It looks at the value and understands the type by itself.",
        tg: "Python ku type word thevai illa. Value paathu adhe type ah purinjukkum.",
        tv: "பைத்தானுக்கு டைப் வார்த்தை தேவையில்ல. வேல்யூவ பாத்து அதுவே டைப்ப புரிஞ்சுக்கும்.",
      };
    }
    return note;
  }

  if (language === "javascript") {
    const m = s.match(/^\s*(let|const|var)\b/);
    if (m && noteOnce(`kw:${m[1]}`)) {
      const kw = {
        let: { en: "let creates a variable whose value can change later.", tg: "let oru variable create pannum, adhoda value pinnaadi maarum.", tv: "லெட் ஒரு வேரியபிள உருவாக்கும், அதோட வேல்யூ பின்னாடி மாறலாம்." },
        const: { en: "const creates a variable whose value can never change.", tg: "const oru variable create pannum, adhoda value eppavum maaraadhu.", tv: "கான்ஸ்ட் ஒரு வேரியபிள உருவாக்கும், அதோட வேல்யூ எப்பவும் மாறாது." },
        var: { en: "var is the old way to create a variable. Today most people use let and const.", tg: "var na variable create panna pazhaya vazhi. Ippo pala per let, const use pannuvaanga.", tv: "வார்னா வேரியபிள் உருவாக்கற பழைய வழி. இப்ப நிறைய பேர் லெட், கான்ஸ்ட் யூஸ் பண்றாங்க." },
      }[m[1]];
      note = kw;
    }
    return semi ? joinNote(note, semiNote) : note;
  }

  // C, C plus plus, Java
  const m = s.match(/^\s*((?:const|final|static)\s+)*(?:unsigned\s+)?(int|long|short|float|double|char|bool|boolean|string|String|auto)\b/);
  if (m && noteOnce(`type:${m[2]}`)) {
    const d = TYPE_NOTES[m[2]];
    note = {
      en: `The word ${m[2]} is the type. It tells the computer what kind of value this jar holds: ${d.en}.`,
      tg: `${m[2]} na type. Indha dabba la enna maadhiri value irukkum nu computer ku solludhu: ${d.tg}.`,
      tv: `இந்த டைப் வார்த்தை, இந்த டப்பாவுல என்ன மாதிரி வேல்யூ இருக்கும்னு கம்ப்யூட்டருக்கு சொல்லுது: ${d.tv}.`,
    };
  }
  if (m && /^\s*(const|final)\b/.test(s) && noteOnce("constword")) {
    const java = language === "java";
    note = joinNote(note, {
      en: `The word ${java ? "final" : "const"} means the value can never change.`,
      tg: `${java ? "final" : "const"} na indha value eppavum maaraadhu nu artham.`,
      tv: `${java ? "ஃபைனல்" : "கான்ஸ்ட்"}னா இந்த வேல்யூ எப்பவும் மாறாதுன்னு அர்த்தம்.`,
    });
  }
  return semi ? joinNote(note, semiNote) : note;
}

// The three parts of a C style for loop: start; condition; step
function forAnatomy(src, language, noteOnce) {
  const m = String(src || "").match(/^\s*for\s*\(\s*([^;]*);([^;]*);([^)]*)\)/);
  if (!m || !noteOnce("foranatomy")) return null;
  const [init, cond, step] = [m[1].trim(), m[2].trim(), m[3].trim()];
  return {
    init,
    note: {
      en: `This is a for loop. Inside the round brackets there are three parts, separated by semicolons. First, the start: ${init}. It runs only once. Second, the condition: ${cond}. It is checked before every round. Third, the step: ${step}. It runs after every round.`,
      tg: `Idhu oru for loop. Round bracket kulla moonu parts irukku, semicolon vechu pirichirukku. Mudhalaavadhu start: ${init}, adhu oru thadavai mattum run aagum. Rendaavadhu condition: ${cond}, ovvoru round ku munnaadiyum check aagum. Moondraavadhu step: ${step}, ovvoru round mudinjadhum run aagum.`,
      tv: `இது ஒரு ஃபார் லூப். ரவுண்ட் பிராக்கெட்டுக்குள்ள மூணு பார்ட் இருக்கு, செமிகோலன் வச்சு பிரிச்சிருக்கு. முதலாவது ஸ்டார்ட், அது ஒரு தடவை மட்டும் ரன் ஆகும். ரெண்டாவது கண்டிஷன், ஒவ்வொரு ரவுண்டுக்கு முன்னாடியும் செக் ஆகும். மூணாவது ஸ்டெப், ஒவ்வொரு ரவுண்ட் முடிஞ்சதும் ரன் ஆகும்.`,
    },
  };
}

// Explains the step part, like i++, the first time it runs
function forStepNote(src) {
  const m = String(src || "").match(/^\s*for\s*\([^;]*;[^;]*;([^)]*)\)/);
  if (!m) return null;
  const step = m[1].trim();
  let v;
  let en = "";
  let tg = "";
  let tv = "";

  if ((v = step.match(/^(\w+)\s*\+\+$|^\+\+\s*(\w+)$/))) {
    const n = v[1] || v[2];
    en = `${step} means add one to ${n}.`; tg = `${step} na ${n} oda value la ondru serkkum.`; tv = `${n} வேல்யூ ஒண்ணு கூடும்.`;
  } else if ((v = step.match(/^(\w+)\s*--$|^--\s*(\w+)$/))) {
    const n = v[1] || v[2];
    en = `${step} means take one away from ${n}.`; tg = `${step} na ${n} oda value la ondru kurakkum.`; tv = `${n} வேல்யூ ஒண்ணு குறையும்.`;
  } else if ((v = step.match(/^(\w+)\s*\+=\s*(.+)$/))) {
    en = `${step} means add ${v[2]} to ${v[1]}.`; tg = `${step} na ${v[1]} la ${v[2]} serkkum.`; tv = `${v[1]} கூட ${v[2]} கூடும்.`;
  } else if ((v = step.match(/^(\w+)\s*-=\s*(.+)$/))) {
    en = `${step} means take ${v[2]} away from ${v[1]}.`; tg = `${step} na ${v[1]} la irundhu ${v[2]} kurakkum.`; tv = `${v[1]} லிருந்து ${v[2]} குறையும்.`;
  }
  return {
    en: `This is the step part of the for loop, and it runs after every round. ${en}`.trim(),
    tg: `Idhu for loop oda step part, ovvoru round mudinjadhum run aagum. ${tg}`.trim(),
    tv: `இது ஃபார் லூப்போட ஸ்டெப் பார்ட், ஒவ்வொரு ரவுண்ட் முடிஞ்சதும் ரன் ஆகும். ${tv}`.trim(),
  };
}

// Python: what range(...) really gives
function rangeNote(cond) {
  const m = String(cond || "").match(/^range\s*\(\s*([^)]*)\)/);
  if (!m) return null;
  const args = m[1].split(",").map((x) => x.trim());
  const nums = args.map(Number);
  if (args.length < 1 || args.length > 3 || nums.some((n) => !Number.isInteger(n))) {
    return {
      en: "range gives a series of numbers. The last number you give is never included.",
      tg: "range oru number series tharum. Kadaisiyaa kuduththa number serkka maattaanga.",
      tv: "ரேஞ்ச் ஒரு நம்பர் சீரீஸ் தரும். கடைசியா கொடுக்கற நம்பர் சேராது.",
    };
  }
  const start = nums.length === 1 ? 0 : nums[0];
  const stop = nums.length === 1 ? nums[0] : nums[1];
  const step = nums.length === 3 ? nums[2] : 1;
  const stepEn = step === 1 ? "" : step > 0 ? `, going up by ${step}` : `, going down by ${-step}`;
  const stepTg = step === 1 ? "" : step > 0 ? `, ovvoru thadavayum ${step} koodum` : `, ovvoru thadavayum ${-step} kuraiyum`;
  const stepTv = step === 1 ? "" : step > 0 ? `, ஒவ்வொரு தடவையும் ${step} கூடும்` : `, ஒவ்வொரு தடவையும் ${-step} குறையும்`;
  return {
    en: `range(${args.join(", ")}) starts at ${start}${stepEn}, and stops just before ${stop}. So ${stop} itself is not included.`,
    tg: `range(${args.join(", ")}) ${start} la irundhu aarambikkum${stepTg}, ${stop} ku munnaadi nirukkum. Adhunaala ${stop} serkka maattaanga.`,
    tv: `ரேஞ்ச் ${start} ல இருந்து ஆரம்பிக்கும்${stepTv}, ${stop} க்கு முன்னாடி நின்னுடும். அதனால ${stop} சேராது.`,
  };
}

// if / else if / elif syntax of each language
function branchNote(language, kind, noteOnce) {
  let note = null;
  if (noteOnce("branchsyntax")) {
    note = language === "python"
      ? {
          en: "In Python, the line ends with a colon, and the lines to run are moved inward with spaces. That is called indentation.",
          tg: "Python la line mudivula colon varum, run aaga vendiya lines ah konjam ulle thalli (spaces) ezhudhanum. Adhuku indentation nu peyar.",
          tv: "பைத்தான்ல லைன் கடைசில கோலன் வரும், ரன் ஆக வேண்டிய லைன்ஸ கொஞ்சம் உள்ள தள்ளி எழுதணும். அதுக்கு இண்டென்டேஷன்னு பேரு.",
        }
      : {
          en: "Here the question goes inside round brackets, and the lines to run go inside curly brackets.",
          tg: "Inga question round bracket kulla varum, run aaga vendiya lines curly bracket { } kulla varum.",
          tv: "இங்க கேள்வி ரவுண்ட் பிராக்கெட்டுக்குள்ள வரும், ரன் ஆக வேண்டிய லைன்ஸ் கர்லி பிராக்கெட்டுக்குள்ள வரும்.",
        };
  }
  if (kind === "elif" && noteOnce("elifword")) {
    const py = language === "python";
    note = joinNote(note, {
      en: `This line is written ${py ? "elif" : "else if"}. It is a short way of saying: otherwise, if this other thing is true.`,
      tg: `Indha line ah ${py ? "elif" : "else if"} nu ezhudhuvom. "Illa na, idhu sariyaa irundha" nu solra short vazhi.`,
      tv: `இந்த லைன ${py ? "எல்இஃப்" : "எல்ஸ் இஃப்"}னு எழுதுவோம். இல்லன்னா, இது சரியா இருந்தான்னு சொல்ற ஷார்ட் வழி.`,
    });
  }
  return note;
}

// The closing summary: only the ideas this program really used
function outroText(language, seen, finals) {
  const OUT = {
    python: { en: "print", tv: "பிரிண்ட்" },
    c: { en: "printf", tv: "பிரிண்ட்எஃப்" },
    cpp: { en: "cout", tv: "சிஅவுட்" },
    java: { en: "System dot out dot println", tv: "சிஸ்டம் டாட் அவுட் டாட் பிரிண்ட்எல்என்" },
    javascript: { en: "console dot log", tv: "கன்சோல் டாட் லாக்" },
  }[language] || { en: "the output command", tv: "அவுட்புட் கமாண்ட்" };
  const outTg = OUT.en.replace(/ dot /g, ".");
  const en = [];
  const tg = [];
  const tv = [];
  const add = (a, b, c) => { en.push(a); tg.push(b); tv.push(c); };

  if (seen.has("assign") || seen.has("update")) add("Variables are labelled jars that hold values.", "Variable na peyar ottina dabba, adhula value irukkum.", "வேரியபிள்னா பேர் ஒட்டின டப்பா, அதுல வேல்யூ இருக்கும்.");
  if (seen.has("print")) add(`${OUT.en} shows what is inside on the screen.`, `${outTg} ulla irukkurathai screen la kaattum.`, `${OUT.tv} உள்ள இருக்கறத ஸ்கிரீன்ல காட்டும்.`);
  if (seen.has("branch")) add("An if asks a question, and its block runs only when the answer is True.", "if oru question kekkum, answer True na mattum adhoda block run aagum.", "இஃப் ஒரு கேள்வி கேக்கும், பதில் ட்ரூன்னா மட்டும் அதோட பிளாக் ரன் ஆகும்.");
  if (seen.has("loop")) add("A loop repeats lines again and again.", "loop lines ah thirumba thirumba run pannum.", "லூப் லைன்ஸ திரும்ப திரும்ப ரன் பண்ணும்.");

  const fin = finals.map(([n, v]) => ({ n, v: plain(v) }));
  return {
    en: `Done! The program has finished.${fin.length ? ` In the end, ${fin.map((f) => `${f.n} holds ${f.v}`).join(", ")}.` : ""} ${en.join(" ")} Great job!`,
    tg: `Mudinjadhu! Program finish aachu.${fin.length ? ` Kadaisila ${fin.map((f) => `${f.n} = ${f.v}`).join(", ")}.` : ""} ${tg.join(" ")} Super!`,
    tv: `முடிஞ்சுது! ப்ரோகிராம் முடிஞ்சுது.${fin.length ? ` கடைசியில ${fin.map((f) => `${f.n} ${f.v}`).join(", ")}.` : ""} ${tv.join(" ")} சூப்பர்!`,
  };
}

// ---------- explaining a condition like i < limit, with the real values ----------
// Tiny safe calculator for things like "5 % 2" (no division: C and Python divide differently).
function calcNum(text) {
  const raw = String(text).replace(/\s+/g, "");
  if (raw.includes("/")) return null;
  const t = raw.match(/\d+\.?\d*|[()+\-*%]/g);
  if (!t || t.join("") !== raw) return null;
  let i = 0;
  const peek = () => t[i];
  function factor() {
    const x = t[i++];
    if (x === "(") { const v = expr(); if (t[i++] !== ")") throw new Error("paren"); return v; }
    if (x === "-") return -factor();
    if (/^\d/.test(x)) return Number(x);
    throw new Error("bad");
  }
  function term() {
    let v = factor();
    while (peek() === "*" || peek() === "%") { const o = t[i++]; const r = factor(); v = o === "*" ? v * r : v % r; }
    return v;
  }
  function expr() {
    let v = term();
    while (peek() === "+" || peek() === "-") { const o = t[i++]; const r = term(); v = o === "+" ? v + r : v - r; }
    return v;
  }
  try {
    const v = expr();
    return i === t.length && Number.isFinite(v) ? Math.round(v * 1e6) / 1e6 : null;
  } catch {
    return null;
  }
}

// Split on top level && || and or (not inside brackets or quotes). Returns { parts, joins } or null.
function splitLogic(s) {
  const parts = [];
  const joins = [];
  let depth = 0;
  let quote = "";
  let start = 0;
  const str = String(s);

  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (quote) { if (ch === quote) quote = ""; continue; }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === "(") depth += 1;
    if (ch === ")") depth -= 1;
    if (depth !== 0) continue;
    const two = str.slice(i, i + 2);
    const rest = str.slice(i);
    let join = null;
    let len = 0;
    if (two === "&&") { join = "and"; len = 2; }
    else if (two === "||") { join = "or"; len = 2; }
    else if (/^\s+and\s+/.test(rest)) { join = "and"; len = rest.match(/^\s+and\s+/)[0].length; }
    else if (/^\s+or\s+/.test(rest)) { join = "or"; len = rest.match(/^\s+or\s+/)[0].length; }
    if (join) { parts.push(str.slice(start, i).trim()); joins.push(join); i += len - 1; start = i + 1; }
  }
  parts.push(str.slice(start).trim());
  return { parts, joins };
}

function stripParens(s) {
  let t = String(s).trim();
  while (t.startsWith("(") && t.endsWith(")")) {
    let depth = 0;
    let wraps = true;
    for (let i = 0; i < t.length; i += 1) {
      if (t[i] === "(") depth += 1;
      if (t[i] === ")") depth -= 1;
      if (depth === 0 && i < t.length - 1) { wraps = false; break; }
    }
    if (!wraps) break;
    t = t.slice(1, -1).trim();
  }
  return t;
}

// Finds the comparison in one part: left, op, right (top level only).
function splitCompare(s) {
  const str = String(s).replace(/===/g, "==").replace(/!==/g, "!=");
  let depth = 0;
  let quote = "";
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    if (quote) { if (ch === quote) quote = ""; continue; }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === "(") depth += 1;
    if (ch === ")") depth -= 1;
    if (depth !== 0) continue;
    const two = str.slice(i, i + 2);
    if (["<=", ">=", "==", "!="].includes(two)) return { l: str.slice(0, i).trim(), op: two, r: str.slice(i + 2).trim() };
    if (ch === "<" || ch === ">") return { l: str.slice(0, i).trim(), op: ch, r: str.slice(i + 1).trim() };
  }
  return null;
}

const isLit = (s) => /^-?\d+(\.\d+)?$/.test(s) || /^(["']).*\1$/.test(s) || /^(true|false|True|False)$/.test(s);
const isIdent = (s) => /^[A-Za-z_]\w*$/.test(s) && !isLit(s);

// Describes one side of a comparison.
function side(src, valText) {
  if (isLit(src)) return { kind: "lit", src: plain(src), val: plain(src) };
  if (isIdent(src)) return { kind: "var", src, val: plain(valText) };
  const calc = calcNum(valText);
  return { kind: "expr", src, val: calc === null ? plain(valText) : String(calc), raw: valText };
}

const REL = {
  "<": { en: "less than", neg: "not less than" },
  "<=": { en: "less than or equal to", neg: "not less than or equal to" },
  ">": { en: "greater than", neg: "not greater than" },
  ">=": { en: "greater than or equal to", neg: "not greater than or equal to" },
  "==": { en: "equal to", neg: "not equal to" },
  "!=": { en: "not equal to", neg: "equal to" },
};

function compareVals(a, op, b) {
  const x = Number(a);
  const y = Number(b);
  const num = a !== "" && b !== "" && Number.isFinite(x) && Number.isFinite(y);
  const p = num ? x : a;
  const q = num ? y : b;
  switch (op) {
    case "<": return p < q;
    case "<=": return p <= q;
    case ">": return p > q;
    case ">=": return p >= q;
    case "==": return p === q;
    default: return p !== q;
  }
}

// One comparison in en, tg and tv
function explainCompare(lSrc, op, rSrc, lValText, rValText) {
  const L = side(lSrc, lValText);
  const R = side(rSrc, rValText);
  const res = compareVals(L.val, op, R.val);
  const nameEn = (s) => (s.kind === "expr" ? speakEn(s.src) : s.src);
  const nameTv = (s) => (s.kind === "expr" ? speakTv(s.src) : s.src);
  const lv = L.val;
  const rv = R.val;

  const pieces = (fn) => [L, R].filter((s) => s.kind !== "lit").map(fn);
  const andEn = (a) => a.join(" and ");

  const valsEn = pieces((s) => (s.kind === "var" ? `${s.src} is ${s.val}` : `${speakEn(s.src)} works out to ${s.val}`));
  const valsTg = pieces((s) => (s.kind === "var" ? `${s.src} value ippo ${s.val}` : `${s.src} oda value ${s.val}`));
  const valsTv = pieces((s) => (s.kind === "var" ? `${s.src} வேல்யூ இப்ப ${s.val}` : `${speakTv(s.src)} ஓட வேல்யூ ${s.val}`));

  const qTg = {
    "<": `${L.src}, ${R.src} vida chinna-a irukkaa`,
    "<=": `${L.src}, ${R.src} vida chinna-a illa samamaa irukkaa`,
    ">": `${L.src}, ${R.src} vida periya-a irukkaa`,
    ">=": `${L.src}, ${R.src} vida periya-a illa samamaa irukkaa`,
    "==": `${L.src} um ${R.src} um samamaa irukkaa`,
    "!=": `${L.src} um ${R.src} um vera vera-va irukkaa`,
  }[op];
  const aTg = {
    "<": res ? `${lv}, ${rv} vida chinna thaan irukku` : `${lv}, ${rv} vida chinna illa`,
    "<=": res ? `${lv}, ${rv} vida chinna illa samam thaan` : `${lv}, ${rv} vida periya`,
    ">": res ? `${lv}, ${rv} vida periya thaan irukku` : `${lv}, ${rv} vida periya illa`,
    ">=": res ? `${lv}, ${rv} vida periya illa samam thaan` : `${lv}, ${rv} vida chinna`,
    "==": res ? `${lv} um ${rv} um samam thaan` : `${lv} um ${rv} um samam illa`,
    "!=": res ? `${lv} um ${rv} um vera vera` : `${lv} um ${rv} um samam`,
  }[op];

  const ln = nameTv(L);
  const rn = nameTv(R);
  const qTv = {
    "<": `${ln}, ${rn}-ஐ விட சின்னதா இருக்கான்னு`,
    "<=": `${ln}, ${rn}-ஐ விட சின்னதா இல்ல சமமா இருக்கான்னு`,
    ">": `${ln}, ${rn}-ஐ விட பெரிசா இருக்கான்னு`,
    ">=": `${ln}, ${rn}-ஐ விட பெரிசா இல்ல சமமா இருக்கான்னு`,
    "==": `${ln}-உம் ${rn}-உம் சமமா இருக்கான்னு`,
    "!=": `${ln}-உம் ${rn}-உம் வேற வேறயா இருக்கான்னு`,
  }[op];
  const aTv = {
    "<": res ? `${lv}, ${rv}-ஐ விட சின்னதுதான்` : `${lv}, ${rv}-ஐ விட சின்னது இல்ல`,
    "<=": res ? `${lv}, ${rv}-ஐ விட சின்னது இல்ல சமம்தான்` : `${lv}, ${rv}-ஐ விட பெரியது`,
    ">": res ? `${lv}, ${rv}-ஐ விட பெரியதுதான்` : `${lv}, ${rv}-ஐ விட பெரியது இல்ல`,
    ">=": res ? `${lv}, ${rv}-ஐ விட பெரியது இல்ல சமம்தான்` : `${lv}, ${rv}-ஐ விட சின்னது`,
    "==": res ? `${lv}-உம் ${rv}-உம் சமம்தான்` : `${lv}-உம் ${rv}-உம் சமம் இல்ல`,
    "!=": res ? `${lv}-உம் ${rv}-உம் வேற வேறதான்` : `${lv}-உம் ${rv}-உம் சமம்`,
  }[op];

  return {
    res,
    en: `The computer checks: is ${nameEn(L)} ${REL[op].en} ${nameEn(R)}? ${valsEn.length ? `Right now, ${andEn(valsEn)}. ` : ""}${lv} is ${res ? REL[op].en : REL[op].neg} ${rv}, so this is ${res ? "True" : "False"}.`,
    tg: `${qTg} nu check pannum. ${valsTg.length ? `${valsTg.join(" and ")}. ` : ""}${aTg}, adhunaala idhu ${res ? "True" : "False"}.`,
    tv: `${qTv} செக் பண்ணும். ${valsTv.length ? `${valsTv.join(" மற்றும் ")}. ` : ""}${aTv}, அதனால இது ${res ? "ட்ரூ" : "ஃபால்ஸ்"}.`,
  };
}

// A condition that is just a variable, like if (flag)
function bareItem(name, valText) {
  const val = plain(valText);
  const res = !["false", "False", "0", "", "None", "null"].includes(val);
  const num = /^-?\d/.test(val);
  return {
    res,
    en: `The computer just looks at ${name}. Right now ${name} is ${val}, and that counts as ${res ? "True" : "False"}.${num ? " A 0 means False, and any other number means True." : ""}`,
    tg: `Computer ${name} ah paakkum. ${name} value ippo ${val}, adhu ${res ? "True" : "False"} ah eduthukkum.${num ? " 0 na False, vera edha number um True." : ""}`,
    tv: `${name}-ஐ கம்ப்யூட்டர் பாக்கும். ${name} வேல்யூ இப்ப ${val}, அதை ${res ? "ட்ரூ" : "ஃபால்ஸ்"}னு எடுத்துக்கும்.${num ? " 0னா ஃபால்ஸ், வேற எந்த நம்பரும் ட்ரூ." : ""}`,
  };
}

// Whole condition. Returns { en, tg, tv } or null when it is too unusual (the old text is used then).
function explainCondition(cond, condVals, result) {
  const A = splitLogic(cond);
  const B = splitLogic(condVals);
  if (A.parts.length !== B.parts.length || A.joins.join() !== B.joins.join()) return null;
  if (new Set(A.joins).size > 1) return null;

  const items = [];
  for (let k = 0; k < A.parts.length; k += 1) {
    const pc = stripParens(A.parts[k]);
    const pv = stripParens(B.parts[k]);
    if (/^(!|not\b)/.test(pc)) return null;
    const c = splitCompare(pc);
    const v = splitCompare(pv);
    if (!c && !v && isIdent(pc)) { items.push(bareItem(pc, pv)); continue; }
    if (!c || !v || c.op !== v.op) return null;
    items.push(explainCompare(c.l, c.op, c.r, v.l, v.r));
  }

  if (items.length === 1) {
    if (items[0].res !== Boolean(result)) return null;
    return items[0];
  }

  const join = A.joins[0];
  const flags = items.map((x) => x.res);
  const whole = join === "and" ? flags.every(Boolean) : flags.some(Boolean);
  if (whole !== Boolean(result)) return null;

  const ord = [["First part", "Mudhal part", "முதல் பார்ட்"], ["Second part", "Rendaavadhu part", "ரெண்டாவது பார்ட்"], ["Third part", "Moondraavadhu part", "மூணாவது பார்ட்"], ["Next part", "Adutha part", "அடுத்த பார்ட்"]];
  const lab = (k) => ord[Math.min(k, 3)];
  const yes = Boolean(result);
  const all = flags.every(Boolean);
  return {
    res: yes,
    en: `${items.map((x, k) => `${lab(k)[0]}. ${x.en}`).join(" ")} ${join === "and" ? `With and, every part must be True. ${all ? "All parts are True" : "At least one part is False"}, so the whole condition is ${yes ? "True" : "False"}.` : `With or, one True part is enough. ${yes ? "At least one part is True" : "Every part is False"}, so the whole condition is ${yes ? "True" : "False"}.`}`,
    tg: `${items.map((x, k) => `${lab(k)[1]}. ${x.tg}`).join(" ")} ${join === "and" ? `and na ellaa partum True ah irukkanum. ${all ? "Ellaame True" : "Oru part False"}, adhunaala motha condition ${yes ? "True" : "False"}.` : `or na onnu True irundha pothum. ${yes ? "Oru part True" : "Ellaame False"}, adhunaala motha condition ${yes ? "True" : "False"}.`}`,
    tv: `${items.map((x, k) => `${lab(k)[2]}. ${x.tv}`).join(" ")} ${join === "and" ? `அண்டுன்னா எல்லா பார்ட்டும் ட்ரூவா இருக்கணும். ${all ? "எல்லாமே ட்ரூ" : "ஒரு பார்ட் ஃபால்ஸ்"}, அதனால மொத்த கண்டிஷன் ${yes ? "ட்ரூ" : "ஃபால்ஸ்"}.` : `ஆர்னா ஒண்ணு ட்ரூவா இருந்தா போதும். ${yes ? "ஒரு பார்ட் ட்ரூ" : "எல்லாமே ஃபால்ஸ்"}, அதனால மொத்த கண்டிஷன் ${yes ? "ட்ரூ" : "ஃபால்ஸ்"}.`}`,
  };
}

// ---------- the director ----------
export function buildMoviePlan(timeline, { language = "python", code = "" } = {}) {
  if (!Array.isArray(timeline) || timeline.length === 0) return { ok: false, reason: "There is nothing to turn into a movie." };

  const vars = [];
  timeline.forEach((e) => { if (e.name && !vars.includes(e.name)) vars.push(e.name); });

  const state = { values: new Map(), explainedEquals: false, introducedLoop: false };
  const scenes = [];
  const langName = LANG_NAMES[language] || language;
  const noted = new Set();
  const noteOnce = (key) => (noted.has(key) ? false : (noted.add(key), true));
  const seen = new Set(timeline.map((e) => e.type));

  scenes.push({
    line: null,
    who: "teacher",
    acts: [{ t: "wave" }],
    text: {
      en: `Hello! Let's see how this ${langName} program works, one step at a time. A variable is like a labelled jar, and the computer reads your lines from top to bottom.`,
      tg: `Vanakkam! Indha ${langName} program epdi velai seiyudhunu oru oru step ah paakalam. Variable na peyar ottina dabba. Computer unga lines ah mela irundhu keezha padikkum.`,
      tv: `வணக்கம்! இந்த ${langName} ப்ரோகிராம் எப்படி வேலை செய்யுதுன்னு ஒவ்வொரு ஸ்டெப்பா பாக்கலாம். வேரியபிள்னா பேர் ஒட்டின டப்பா. கம்ப்யூட்டர் உங்க லைன்ஸ மேலேர்ந்து கீழே படிக்கும்.`,
    },
  });

  structureScenes(code, language).forEach((s) => scenes.push(s));

  const giveAct = (e) => ({ t: "give", name: e.name, value: e.value, vtype: e.vtype });
  const usedIn = (text) => (String(text).match(/[A-Za-z_]\w*/g) || []).filter((n, i, a) => vars.includes(n) && a.indexOf(n) === i);

  // instant version of an event, used for fast-forwarded rounds
  function instantActs(e) {
    if ((e.type === "assign" || e.type === "update" || (e.type === "loop" && e.name))) {
      state.values.set(e.name, e.value);
      return [giveAct(e)];
    }
    if (e.type === "print") return [{ t: "print", uses: [], text: e.text, nl: e.nl, instant: true }];
    return [];
  }

  function sceneFor(e) {
    const L = e.line;
    const src = String(e.src || "").replace(/\s*[{:]\s*$/, "").trim();

    if (e.type === "assign" || e.type === "update") {
      const wasFirst = e.type === "assign";
      const kind = kindOf(e.vtype);
      const hasExpr = Boolean(e.expr);
      const val = e.value;
      const valPlain = plain(val);
      let text;

      if (wasFirst && !hasExpr) {
        const eq = !state.explainedEquals;
        state.explainedEquals = true;
        text = {
          en: `Line ${L}: ${src}. A new variable called ${e.name} is created. Think of it as a labelled jar. The value ${valPlain} goes inside the jar, and it is ${kind.en}.${eq ? ` The equals sign here means "put the value on the right into the jar on the left". It is not the maths equals.` : ""}`,
          tg: `Line ${L}: ${src}. '${e.name}' nu oru puthu variable, adhavadhu oru dabba create aagudhu. Adhukkulla ${val} ngra value pogudhu, adhu ${kind.tg}.${eq ? ` Inga = na "valadhu pakkam irukkurathai idadhu pakkam dabba la podu" nu artham. Maths equals illa.` : ""}`,
          tv: `லைன் ${L}. ${e.name} னு ஒரு புது வேரியபிள், அதாவது ஒரு டப்பா உருவாகுது. அதுக்குள்ள ${valPlain} ங்கிற வேல்யூ போகுது, அது ${kind.tv}.${eq ? " இங்க ஈக்வல் குறினா, வலது பக்கம் இருக்கறத இடது பக்கம் இருக்கற டப்பாக்குள்ள போடுன்னு அர்த்தம். இது கணக்கு ஈக்வல் இல்ல." : ""}`,
        };
      } else if (wasFirst) {
        text = {
          en: `Line ${L}: ${src}. The computer first works out ${speakEn(e.exprVals || e.expr)}, and gets ${valPlain}. A new jar called ${e.name} is created and ${valPlain} goes inside.`,
          tg: `Line ${L}: ${src}. Computer mudhalla ${e.exprVals || e.expr} nu kanakku pannum, ${val} nu varum. Appuram '${e.name}' nu puthu dabba create panni ${val} ah ulla podum.`,
          tv: `லைன் ${L}. கம்ப்யூட்டர் மொதல்ல ${speakTv(e.exprVals || e.expr)} கணக்கு பண்ணும், ${valPlain} னு வரும். அப்புறம் ${e.name} னு ஒரு புது டப்பா உருவாக்கி ${valPlain} ஐ உள்ள போடும்.`,
        };
      } else {
        const calc = hasExpr && e.exprVals && e.exprVals !== val;
        text = {
          en: `Line ${L}: ${src}. The jar ${e.name} was holding ${plain(e.old)}. ${calc ? `The computer works out ${speakEn(e.exprVals)} and gets ${valPlain}. ` : ""}The new value ${valPlain} replaces the old one. A jar keeps only its latest value.`,
          tg: `Line ${L}: ${src}. '${e.name}' dabba la ${e.old} irundhuchu. ${calc ? `Computer ${e.exprVals} nu kanakku pannum, ${val} varum. ` : ""}Pudhu value ${val} pazhaya value ah maathidum. Dabba la eppavum kadaisi value mattum thaan irukkum.`,
          tv: `லைன் ${L}. ${e.name} டப்பாவுல ${plain(e.old)} இருந்துச்சு. ${calc ? `கம்ப்யூட்டர் ${speakTv(e.exprVals)} கணக்கு பண்ணி ${valPlain} னு எடுக்கும். ` : ""}புது வேல்யூ ${valPlain} பழைய வேல்யூவ மாத்திடும். டப்பாவுல எப்பவும் கடைசி வேல்யூ மட்டும்தான் இருக்கும்.`,
        };
      }

      if (wasFirst) {
        const fa = forAnatomy(src, language, noteOnce);
        const extra = fa ? joinNote(fa.note, declNote(fa.init, language, noteOnce)) : declNote(src, language, noteOnce);
        if (extra) text = joinNote(text, extra);
      } else if (/^\s*for\s*\(/.test(src) && noteOnce("forstep")) {
        const sn = forStepNote(src);
        if (sn) text = joinNote(text, sn);
      }

      state.values.set(e.name, val);
      return { line: L, who: "teacher", text, acts: [giveAct(e)] };
    }

    if (e.type === "print") {
      const uses = e.uses || [];
      const shown = e.text === "" ? "a blank line" : e.text;
      const info = printExplain(src, language);
      const text = {
        en: `Line ${L}: ${src}. ${info.en}${uses.length ? ` It looks inside ${uses.length > 1 ? "the jars" : "the jar"} ${listEn(uses)} and uses what is there.` : ""} The screen shows: ${clip(shown, 80)}.`,
        tg: `Line ${L}: ${src}. ${info.tg}${uses.length ? ` ${list(uses)} dabba la irukkurathai eduthu` : ""} Screen la varum: ${clip(shown, 80)}.`,
        tv: `லைன் ${L}. ${info.tv}${uses.length ? ` ${list(uses)} டப்பாவுல இருக்கறத எடுத்து` : ""} ஸ்கிரீன்ல வரும்: ${clip(shown, 80)}.`,
      };
      return { line: L, who: uses[0] || "teacher", text, acts: [{ t: "print", uses, text: e.text, nl: e.nl }] };
    }

    if (e.type === "branch") {
      const names = usedIn(e.cond);
      const acts = [{ t: "decide", kind: e.kind, cond: e.cond, condVals: e.condVals, result: e.result, uses: names }];
      let text;

      if (e.kind === "else") {
        text = {
          en: `Line ${L}: else. Every question above was False, so the computer runs the else block.`,
          tg: `Line ${L}: else. Mela irundha ella question um False, adhunaala computer else block ah run pannum.`,
          tv: `லைன் ${L}. எல்ஸ். மேல இருந்த எல்லா கேள்வியும் ஃபால்ஸ், அதனால கம்ப்யூட்டர் எல்ஸ் பிளாக்க ரன் பண்ணும்.`,
        };
      } else {
        const lead = e.kind === "elif"
          ? { en: "The first question was False, so the computer checks the next one. ", tg: "Mudhal question False, adhunaala computer adutha question ah paakkum. ", tv: "முதல் கேள்வி ஃபால்ஸ், அதனால கம்ப்யூட்டர் அடுத்த கேள்விய பாக்கும். " }
          : { en: "", tg: "", tv: "" };
        const yes = e.result;
        text = {
          en: `Line ${L}: ${src}. ${lead.en}This is a question for the computer: is it true that ${speakEn(e.condVals)}? The answer is ${yes ? "True" : "False"}. ${yes ? "So the lines inside this block will run." : "So the computer skips the lines inside this block and moves on."}`,
          tg: `Line ${L}: ${src}. ${lead.tg}Idhu computer kitta kekkura question: ${e.condVals} sariya? Badhil ${yes ? "True" : "False"}. ${yes ? "Adhunaala indha block kulla irukkura lines run aagum." : "Adhunaala indha block ah skip panni adutha idathuku pogum."}`,
          tv: `லைன் ${L}. ${lead.tv}இது கம்ப்யூட்டர்கிட்ட கேக்கற கேள்வி: ${speakTv(e.condVals)} சரியா? பதில் ${yes ? "ட்ரூ" : "ஃபால்ஸ்"}. ${yes ? "அதனால இந்த பிளாக்குக்குள்ள இருக்கற லைன்ஸ் ரன் ஆகும்." : "அதனால இந்த பிளாக்க ஸ்கிப் பண்ணிட்டு அடுத்த இடத்துக்கு போகும்."}`,
        };
      }
      if (e.kind !== "else") {
        const cxB = explainCondition(e.cond, e.condVals, e.result);
        if (cxB) {
          const lead = e.kind === "elif"
            ? { en: "The first question was False, so the computer checks the next one. ", tg: "Mudhal question False, adhunaala computer adutha question ah paakkum. ", tv: "முதல் கேள்வி ஃபால்ஸ், அதனால கம்ப்யூட்டர் அடுத்த கேள்விய பாக்கும். " }
            : { en: "", tg: "", tv: "" };
          const yes = Boolean(e.result);
          text = {
            en: `Line ${L}: ${src}. ${lead.en}${cxB.en} ${yes ? "So the lines inside this block run." : "So the computer skips the lines inside this block and moves on."}`,
            tg: `Line ${L}: ${src}. ${lead.tg}${cxB.tg} ${yes ? "Adhunaala indha block kulla irukkura lines execute aagum." : "Adhunaala indha block ah skip panni adutha idathuku pogum."}`,
            tv: `லைன் ${L}. ${lead.tv}${cxB.tv} ${yes ? "அதனால இந்த பிளாக்குக்குள்ள இருக்கற லைன்ஸ் ரன் ஆகும்." : "அதனால இந்த பிளாக்க ஸ்கிப் பண்ணிட்டு அடுத்த இடத்துக்கு போகும்."}`,
          };
        }
        const bn = branchNote(language, e.kind, noteOnce);
        if (bn) text = joinNote(text, bn);
      }
      return { line: L, who: "teacher", text, acts };
    }

    if (e.type === "loop") {
      const acts = [{ t: "round", op: e.op, round: e.round, result: e.result, cond: e.cond, condVals: e.condVals, broke: Boolean(e.broke), name: e.name, value: e.value }];
      let text;

      if (e.name) {
        acts.push({ t: "give", name: e.name, value: e.value, vtype: e.vtype });
        state.values.set(e.name, e.value);
        if (e.round === 1) {
          text = {
            en: `Line ${L}: ${src}. A for loop repeats the lines inside it. The variable ${e.name} takes each value of ${e.cond} one by one. Round 1: ${e.name} is ${e.value}.`,
            tg: `Line ${L}: ${src}. for loop na ulla irukkura lines ah thirumba thirumba run pannum. '${e.name}' variable ${e.cond} la irukkura oru oru value ah eduthukkum. Round 1: ${e.name} = ${e.value}.`,
            tv: `லைன் ${L}. ஃபார் லூப்னா உள்ள இருக்கற லைன்ஸ திரும்ப திரும்ப ரன் பண்ணும். ${e.name} வேரியபிள் ${e.cond} ல இருக்கற ஒவ்வொரு வேல்யூவா எடுத்துக்கும். ரவுண்ட் ${e.round}: ${e.name} ${e.value}.`,
          };
        } else {
          text = {
            en: `Round ${e.round}: ${e.name} becomes ${e.value}, the next value, and the lines inside the loop run again.`,
            tg: `Round ${e.round}: '${e.name}' ippo ${e.value}, adutha value. Loop kulla irukkura lines marubadiyum run aagum.`,
            tv: `ரவுண்ட் ${e.round}. ${e.name} இப்ப ${e.value}, அடுத்த வேல்யூ. லூப்புக்குள்ள இருக்கற லைன்ஸ் மறுபடியும் ரன் ஆகும்.`,
          };
        }
      } else if (e.result) {
        if (e.round === 1) {
          text = {
            en: `Line ${L}: ${src}. A loop repeats some lines again and again while its condition is True. Round 1: the computer checks whether ${speakEn(e.condVals)}. It is True, so the lines inside the loop run.`,
            tg: `Line ${L}: ${src}. Loop na condition True ah irukkura varaikum lines ah thirumba thirumba run pannum. Round 1: ${e.condVals} nu check pannum. True, adhunaala loop kulla irukkura lines run aagum.`,
            tv: `லைன் ${L}. லூப்னா கண்டிஷன் ட்ரூவா இருக்கற வரைக்கும் லைன்ஸ திரும்ப திரும்ப ரன் பண்ணும். ரவுண்ட் 1. ${speakTv(e.condVals)} னு செக் பண்ணும். ட்ரூ, அதனால லூப்புக்குள்ள இருக்கற லைன்ஸ் ரன் ஆகும்.`,
          };
        } else {
          text = {
            en: `Round ${e.round}: the computer checks ${speakEn(e.condVals)} again. It is still True, so the loop runs once more.`,
            tg: `Round ${e.round}: computer marubadiyum ${e.condVals} nu check pannum. Innum True, adhunaala loop innoru thadavai run aagum.`,
            tv: `ரவுண்ட் ${e.round}. கம்ப்யூட்டர் மறுபடியும் ${speakTv(e.condVals)} செக் பண்ணும். இன்னும் ட்ரூ, அதனால லூப் இன்னொரு தடவை ரன் ஆகும்.`,
          };
        }
      } else if (e.broke) {
        text = {
          en: `Line ${L}: the break statement stops the loop early. The program continues after the loop.`,
          tg: `Line ${L}: break na loop ah naduvula nirutthidum. Program loop ku appuram thodarum.`,
          tv: `லைன் ${L}. பிரேக்னா லூப்ப நடுவுலயே நிறுத்திடும். ப்ரோகிராம் லூப்புக்கு அப்புறம் தொடரும்.`,
        };
      } else if (e.round === 1) {
        text = {
          en: `Line ${L}: ${src}. At the very first check, ${speakEn(e.condVals)} is False, so the loop never runs.`,
          tg: `Line ${L}: ${src}. Mudhal check la ${e.condVals} False, adhunaala loop oru thadavai kooda run aagaadhu.`,
          tv: `லைன் ${L}. முதல் செக்லயே ${speakTv(e.condVals)} ஃபால்ஸ், அதனால லூப் ஒரு தடவை கூட ரன் ஆகாது.`,
        };
      } else {
        text = {
          en: `Round ${e.round}: the computer checks ${speakEn(e.condVals)}. Now it is False, so the loop stops and the program continues after it.`,
          tg: `Round ${e.round}: computer ${e.condVals} nu check pannum. Ippo False, adhunaala loop nindru, program adutha idathuku pogum.`,
          tv: `ரவுண்ட் ${e.round}. கம்ப்யூட்டர் ${speakTv(e.condVals)} செக் பண்ணும். இப்ப ஃபால்ஸ், அதனால லூப் நின்னு ப்ரோகிராம் அடுத்த இடத்துக்கு போகும்.`,
        };
      }
      const cxL = !e.name && !e.broke && e.cond ? explainCondition(e.cond, e.condVals, e.result) : null;
      if (cxL) {
        const first = e.round === 1;
        const head = first
          ? {
              en: `Line ${L}: ${src}. ${e.result ? "A loop repeats some lines again and again while its condition is True. " : ""}Round 1. `,
              tg: `Line ${L}: ${src}. ${e.result ? "Loop na condition True ah irukkura varaikum lines ah thirumba thirumba execute pannum. " : ""}Round 1. `,
              tv: `லைன் ${L}. ${e.result ? "லூப்னா கண்டிஷன் ட்ரூவா இருக்கற வரைக்கும் லைன்ஸ திரும்ப திரும்ப ரன் பண்ணும். " : ""}ரவுண்ட் 1. `,
            }
          : { en: `Round ${e.round}. `, tg: `Round ${e.round}. `, tv: `ரவுண்ட் ${e.round}. ` };
        const tail = e.result
          ? first
            ? { en: "So the lines inside the loop run.", tg: "Adhunaala loop kulla irukkura lines execute aagum.", tv: "அதனால லூப்புக்குள்ள இருக்கற லைன்ஸ் ரன் ஆகும்." }
            : { en: "So the loop runs once more.", tg: "Adhunaala loop innoru thadavai execute aagum.", tv: "அதனால லூப் இன்னொரு தடவை ரன் ஆகும்." }
          : first
            ? { en: "So the loop never runs.", tg: "Adhunaala loop oru thadavai kooda execute aagaadhu.", tv: "அதனால லூப் ஒரு தடவை கூட ரன் ஆகாது." }
            : { en: "So the loop stops, and the program continues after it.", tg: "Adhunaala loop nindru, program adutha idathuku pogum.", tv: "அதனால லூப் நின்னு ப்ரோகிராம் அடுத்த இடத்துக்கு போகும்." };
        text = { en: `${head.en}${cxL.en} ${tail.en}`, tg: `${head.tg}${cxL.tg} ${tail.tg}`, tv: `${head.tv}${cxL.tv} ${tail.tv}` };
      }

      if (e.name && e.round === 1 && /^range\s*\(/.test(String(e.cond))) {
        const rn = rangeNote(e.cond);
        if (rn) text = joinNote(text, rn);
      }
      return { line: L, who: "teacher", text, acts };
    }

    return null;
  }

  // Walk the events. A loop run that has many rounds is shortened.
  function emitRange(a, b) {
    let k = a;

    while (k < b) {
      const e = timeline[k];

      if (e.type === "loop" && e.round === 1) {
        let end = k;
        while (end < b && !(timeline[end].type === "loop" && timeline[end].line === e.line && timeline[end].op === e.op && timeline[end].result === false)) end += 1;
        if (end >= b) end = b - 1;

        const starts = [];
        for (let m = k; m <= end; m += 1) {
          const x = timeline[m];
          if (x.type === "loop" && x.line === e.line && x.op === e.op && x.result === true) starts.push(m);
        }

        if (starts.length > MAX_FULL_ROUNDS) {
          const segEnd = (idx) => (idx + 1 < starts.length ? starts[idx + 1] : end);
          const full = [0, 1, starts.length - 1];

          full.forEach((idx, pos) => {
            if (pos === 2) {
              const from = starts[2];
              const to = starts[starts.length - 1];
              const changed = new Map();
              const fast = [];
              for (let m = from; m < to; m += 1) {
                const ev = timeline[m];
                instantActs(ev).forEach((act) => fast.push(act));
                if (ev.name) changed.set(ev.name, ev.value);
              }
              const names = [...changed.keys()].slice(0, 3);
              const nowEn = names.map((n) => `${n} is ${plain(changed.get(n))}`).join(", ");
              scenes.push({
                line: e.line,
                who: "teacher",
                acts: [{ t: "fast", acts: fast }],
                text: {
                  en: `Rounds 3 to ${starts.length - 1} work in exactly the same way, so we fast-forward them. Watch the jars and the screen change.${nowEn ? ` After them, ${nowEn}.` : ""}`,
                  tg: `Round 3 mudhal ${starts.length - 1} varaikum same maadhiri thaan nadakkum, adhunaala fast ah paakkalaam. Dabba um screen um maarurathai paarunga.${names.length ? ` Adhukku appuram ${names.map((n) => `${n} = ${plain(changed.get(n))}`).join(", ")}.` : ""}`,
                  tv: `ரவுண்ட் 3 முதல் ${starts.length - 1} வரைக்கும் அதே மாதிரிதான் நடக்கும், அதனால ஃபாஸ்டா பாக்கலாம். டப்பாவும் ஸ்கிரீனும் மாறுறத பாருங்க.${names.length ? ` அதுக்கு அப்புறம் ${names.map((n) => `${n} ${plain(changed.get(n))}`).join(", ")}.` : ""}`,
                },
              });
            }
            if (pos === 2) {
              // last full round, then the end of the loop
              emitRange(starts[starts.length - 1], end + 1);
            } else {
              emitRange(starts[idx], segEnd(idx));
            }
          });
          k = end + 1;
          continue;
        }
      }

      const scene = sceneFor(e);
      if (scene) scenes.push(scene);
      k += 1;
    }
  }

  emitRange(0, timeline.length);

  const finals = [...state.values.entries()].filter(([name]) => vars.includes(name)).slice(0, 4);
  scenes.push({ line: null, who: "teacher", acts: [{ t: "cheer" }], text: outroText(language, seen, finals) });

  return { ok: true, script: { vars, language, scenes } };
}
