const many = (n, one, other) => (n === 1 ? one : other);

export const NAMES = {
  toony: { en: "Toony", ta: "டூனி" },
  loopy: { en: "Loopy", ta: "லூப்பி" },
  signy: { en: "Signy", ta: "சைனி" },
  funky: { en: "Funky", ta: "ஃபங்கி" },
  shelfy: { en: "Shelfy", ta: "ஷெல்ஃபி" },
  lockey: { en: "Lockey", ta: "லாக்கி" },
  oopsy: { en: "Oopsy", ta: "ஊப்ஸி" },
  mailo: { en: "Mailo", ta: "மெய்லோ" },
};

// The name of the character who acts in this scene
const E = (p) => NAMES[p.who || "toony"].en;
const A = (p) => NAMES[p.who || "toony"].ta;

export const T = {
  idle: {
    en: () => "Press 🎬 Visualize and the cartoon characters will act out your program like a little movie!",
    ta: () =>
      "🎬 Visualize பொத்தானை அழுத்துங்கள்; கார்ட்டூன் கதாபாத்திரங்கள் உங்கள் நிரலை ஒரு சின்ன படமாக நடித்துக் காட்டும்!",
    tg: () =>
      "🎬 Visualize button-a click pannunga; cartoon characters unga program-a oru chinna padam-a nadichu kaattuvaanga!",
  },

  start: {
    en: () => "Lights, camera, code! Let's watch your program run, one line at a time.",
    ta: () =>
      "விளக்கு, கேமரா, கோடு! உங்கள் நிரல் ஒவ்வொரு வரியாக எப்படி ஓடுகிறது என்று பார்ப்போம்!",
    tg: () => "Lights, camera, code! Unga program oru oru line-a epdi odudhunu paapom!",
    tv: () => "லைட்ஸ், கேமரா, கோடு! உங்க புரோகிராம் ஒவ்வொரு லைன்-ஆ எப்படி ஓடுதுன்னு பார்ப்போம்!",
  },

  nothing: {
    en: () => "There is nothing to run yet. Add some statements and try again.",
    ta: () => "ஓட்டுவதற்கு இன்னும் எதுவும் இல்லை. சில வரிகளை எழுதி மீண்டும் முயற்சி செய்யுங்கள்.",
    tg: () => "Run panna innum onnum illa. Konjam code ezhudhitu thirumba try pannunga.",
    tv: () => "ரன் பண்ண இன்னும் ஒண்ணும் இல்ல. கொஞ்சம் கோடு எழுதிட்டு திரும்ப ட்ரை பண்ணுங்க.",
  },

  newVar: {
    en: (p) => `${E(p)} makes a box named ${p.name} and puts ${p.value} inside.`,
    ta: (p) => `${A(p)} ${p.name} என்ற பெட்டியை உருவாக்கி, உள்ளே ${p.value} வைக்கிறார்.`,
    tg: (p) => `${E(p)} ${p.name} nu oru box create panni, ullae ${p.value} vaikkiraar.`,
    tv: (p) => `${A(p)} ${p.name} னு ஒரு பாக்ஸ் கிரியேட் பண்ணி, உள்ளே ${p.value} வைக்கிறார்.`,
  },

  changed: {
    en: (p) => `${p.name} changes from ${p.from} to ${p.to}.`,
    ta: (p) => `${p.name} மதிப்பு ${p.from} இலிருந்து ${p.to} ஆக மாறுகிறது.`,
    tg: (p) => `${p.name} value ${p.from}-la irundhu ${p.to} aaga maarudhu.`,
    tv: (p) => `${p.name} வேல்யூ ${p.from}-ல இருந்து ${p.to} ஆ மாறுது.`,
  },

  printed: {
    en: (p) => `${E(p)} sends this to the screen: ${p.value}`,
    ta: (p) => `${A(p)} இதைத் திரைக்கு அனுப்புகிறார்: ${p.value}`,
    tg: (p) => `${E(p)} idha screen-ku anuppuraar: ${p.value}`,
    tv: (p) => `${A(p)} இதை ஸ்கிரீனுக்கு அனுப்புறார்: ${p.value}`,
  },

  inputMail: {
    en: (p) => `${E(p)} asks your question and brings back your answer: ${p.value}`,
    ta: (p) => `${A(p)} உங்கள் கேள்வியைக் கேட்டு, பதிலைக் கொண்டுவருகிறார்: ${p.value}`,
    tg: (p) => `${E(p)} unga kelvi-a kettu, badhil-a kondu varraar: ${p.value}`,
    tv: (p) => `${A(p)} உங்க கேள்வியை கேட்டு, பதிலை கொண்டு வர்றார்: ${p.value}`,
  },

  callOpen: {
    en: (p) =>
      p.args
        ? `Knock knock! ${E(p)} opens the room of ${p.name}() and hands it ${p.args}.`
        : `Knock knock! ${E(p)} opens the room of ${p.name}().`,
    ta: (p) =>
      p.args
        ? `டக் டக்! ${A(p)} ${p.name}() அறையைத் திறந்து, ${p.args} கொடுக்கிறார்.`
        : `டக் டக்! ${A(p)} ${p.name}() அறையைத் திறக்கிறார்.`,
    tg: (p) =>
      p.args
        ? `Tock tock! ${E(p)} ${p.name}() room-a thirandhu, ${p.args} kodukkuraar.`
        : `Tock tock! ${E(p)} ${p.name}() room-a thirakkuraar.`,
    tv: (p) =>
      p.args
        ? `டொக் டொக்! ${A(p)} ${p.name}() ரூம்-ஐ திறந்து, ${p.args} கொடுக்குறார்.`
        : `டொக் டொக்! ${A(p)} ${p.name}() ரூம்-ஐ திறக்குறார்.`,
  },

  callClose: {
    en: (p) =>
      p.ret
        ? `${E(p)} hands back ${p.ret} from ${p.name}() and the room closes.`
        : `${p.name}() is finished and ${E(p)} closes its room.`,
    ta: (p) =>
      p.ret
        ? `${A(p)} ${p.name}()-இலிருந்து ${p.ret} என்ற மதிப்பைத் திருப்பித் தருகிறார்; அறை மூடப்படுகிறது.`
        : `${p.name}() முடிந்தது; ${A(p)} அறையை மூடுகிறார்.`,
    tg: (p) =>
      p.ret
        ? `${E(p)} ${p.name}()-la irundhu ${p.ret}-a thirumba tharuvaar, room moodudhu.`
        : `${p.name}() mudinjudhu, ${E(p)} room-a moodiduvaar.`,
    tv: (p) =>
      p.ret
        ? `${A(p)} ${p.name}()-ல இருந்து ${p.ret}-ஐ திருப்பி தர்றார், ரூம் மூடுது.`
        : `${p.name}() முடிஞ்சுது, ${A(p)} ரூம்-ஐ மூடிடுவார்.`,
  },

  packing: {
    en: (p) => `${E(p)} packs up ${p.ret} to hand back...`,
    ta: (p) => `${A(p)} ${p.ret}-ஐ திருப்பி அனுப்ப பேக் செய்கிறார்...`,
    tg: (p) => `${E(p)} ${p.ret}-a thirumba anuppa pack pannraar...`,
    tv: (p) => `${A(p)} ${p.ret}-ஐ திருப்பி அனுப்ப பேக் பண்றார்...`,
  },

  loopLap: {
    en: (p) => `${E(p)} starts lap ${p.lap}${p.varText ? `: ${p.varText}` : ""}!`,
    ta: (p) =>
      `${A(p)} ${p.lap}-வது சுற்றைத் தொடங்குகிறார்${p.varText ? `: ${p.varText}` : ""}!`,
    tg: (p) => `${E(p)} lap ${p.lap}-a aarambikkiraar${p.varText ? `: ${p.varText}` : ""}!`,
    tv: (p) =>
      `${A(p)} ${p.lap}-வது லாப்-ஐ ஆரம்பிக்கிறார்${p.varText ? `: ${p.varText}` : ""}!`,
  },

  loopDone: {
    en: (p) =>
      p.laps === 0
        ? `${E(p)} looks at the track, but there is nothing to run, so the loop is skipped.`
        : `${E(p)} crosses the finish line after ${p.laps} ${many(p.laps, "lap", "laps")}! 🏁`,
    ta: (p) =>
      p.laps === 0
        ? `${A(p)} ஓடுபாதையைப் பார்க்கிறார்; ஓடுவதற்கு எதுவும் இல்லை, அதனால் லூப் தவிர்க்கப்படுகிறது.`
        : `${A(p)} ${p.laps} சுற்றுகளுக்குப் பிறகு முடிவுக் கோட்டைத் தாண்டுகிறார்! 🏁`,
    tg: (p) =>
      p.laps === 0
        ? `${E(p)} track-a paakkuraar; odarathukku onnum illa, so loop skip aagudhu.`
        : `${E(p)} ${p.laps} lap-ku appuram finish line-a thaandraar! 🏁`,
    tv: (p) =>
      p.laps === 0
        ? `${A(p)} டிராக்-ஐ பார்க்கிறார்; ஓடுறதுக்கு ஒண்ணும் இல்ல, அதனால லூப் ஸ்கிப் ஆகுது.`
        : `${A(p)} ${p.laps} லாப்-புக்கு அப்புறம் ஃபினிஷ் லைனை தாண்டுறார்!`,
  },

  ifTrue: {
    en: (p) => `${E(p)} reads the sign: "${p.cond}". It is TRUE, so we take the YES road!`,
    ta: (p) => `${A(p)} பலகையைப் படிக்கிறார்: "${p.cond}". இது சரி (True), அதனால் ஆம் பாதையில் போகிறோம்!`,
    tas: (p) => `${A(p)} பலகையைப் படிக்கிறார். நிபந்தனை சரி, அதனால் ஆம் பாதையில் போகிறோம்!`,
    tg: (p) => `${E(p)} sign-a padikkiraar: "${p.cond}". Idhu True, adhanala YES road-la povom!`,
    tv: (p) => `${A(p)} போர்டை படிக்கிறார். கண்டிஷன் ட்ரூ, அதனால யெஸ் ரோட்ல போவோம்!`,
  },

  ifFalse: {
    en: (p) => `${E(p)} reads the sign: "${p.cond}". It is FALSE, so we skip to the NO road!`,
    ta: (p) => `${A(p)} பலகையைப் படிக்கிறார்: "${p.cond}". இது தவறு (False), அதனால் இல்லை பாதையில் போகிறோம்!`,
    tas: (p) => `${A(p)} பலகையைப் படிக்கிறார். நிபந்தனை தவறு, அதனால் இல்லை பாதையில் போகிறோம்!`,
    tg: (p) => `${E(p)} sign-a padikkiraar: "${p.cond}". Idhu False, adhanala NO road-la povom!`,
    tv: (p) => `${A(p)} போர்டை படிக்கிறார். கண்டிஷன் ஃபால்ஸ், அதனால நோ ரோட்ல போவோம்!`,
  },

  defBuild: {
    en: (p) => `${E(p)} builds a machine called ${p.name}(). It waits quietly until somebody calls it.`,
    ta: (p) =>
      `${A(p)} ${p.name}() என்ற இயந்திரத்தை உருவாக்குகிறார். யாராவது அழைக்கும் வரை அது அமைதியாகக் காத்திருக்கிறது.`,
    tg: (p) =>
      `${E(p)} ${p.name}() nu oru machine build pannraar. Yaaravadhu kooppidura varaikkum adhu amaidhiya kaathirukkum.`,
    tv: (p) =>
      `${A(p)} ${p.name}() னு ஒரு மெஷின் பில்ட் பண்றார். யாராவது கூப்பிடுற வரைக்கும் அது அமைதியா காத்திருக்கும்.`,
  },

  classBuild: {
    en: (p) => `${E(p)} draws a blueprint called ${p.name}. Objects can be built from it later.`,
    ta: (p) =>
      `${A(p)} ${p.name} என்ற வரைபடத்தை (blueprint) வரைகிறார். பின்னர் அதிலிருந்து பொருட்களை உருவாக்கலாம்.`,
    tg: (p) =>
      `${E(p)} ${p.name} nu oru blueprint varaiyraar. Appuram adhulerundhu objects create pannalam.`,
    tv: (p) =>
      `${A(p)} ${p.name} னு ஒரு ப்ளூபிரின்ட் வரையுறார். அப்புறம் அதுல இருந்து ஆப்ஜெக்ட்ஸ் உருவாக்கலாம்.`,
  },

  importTool: {
    en: (p) => `${E(p)} opens a toolbox full of ready-made tools.`,
    ta: (p) => `${A(p)} தயாரான கருவிகள் நிறைந்த ஒரு பெட்டியைத் திறக்கிறார்.`,
    tg: (p) => `${E(p)} ready-made tools irukkura oru toolbox-a thirakkuraar.`,
    tv: (p) => `${A(p)} ரெடிமேட் டூல்ஸ் இருக்குற ஒரு டூல்பாக்ஸ்-ஐ திறக்குறார்.`,
  },

  more: {
    en: () => "…and a few more changes!",
    ta: () => "…இன்னும் சில மாற்றங்களும் உள்ளன!",
    tg: () => "…innum konjam maatrangalum irukku!",
    tv: () => "…இன்னும் கொஞ்சம் மாற்றங்களும் இருக்கு!",
  },

  end: {
    en: () => "🎉 That was the last line. The program is finished!",
    ta: () => "🎉 இதுதான் கடைசி வரி. நிரல் முடிந்தது!",
    tg: () => "🎉 Idhu thaan kadaisi line. Program mudinjudhu!",
    tv: () => "இதுதான் கடைசி லைன். புரோகிராம் முடிஞ்சுது!",
  },

  truncated: {
    en: () => "🎬 Cut! The movie stops here because of the step limit.",
    ta: () => "🎬 கட்! படிகளின் வரம்பு காரணமாக படம் இங்கே நிற்கிறது.",
    tg: () => "🎬 Cut! Step limit-nala padam inga nikkudhu.",
    tv: () => "கட்! ஸ்டெப் லிமிட் வந்ததால படம் இங்க நிக்குது.",
  },

  error: {
    en: (p) => `Oh no! ${E(p)} the bug crashed the program on line ${p.line}: ${p.msg}`,
    ta: (p) => `ஐயோ! ${A(p)} பூச்சி ${p.line}-ஆம் வரியில் நிரலை நிறுத்திவிட்டது: ${p.msg}`,
    tas: (p) =>
      `ஐயோ! ${A(p)} பூச்சி ${p.line}-ஆம் வரியில் பிழையை உண்டாக்கிவிட்டது. பிழை செய்தியை கீழே பாருங்கள்.`,
    tg: (p) => `Aiyo! ${E(p)} bug line ${p.line}-la program-a nirutthiduchu: ${p.msg}`,
    tv: (p) =>
      `ஐயோ! ${A(p)} பக் லைன் ${p.line}-ல எரர் உண்டாக்கிடுச்சு. எரர் மெசேஜ் கீழ பாருங்க.`,
  },

  // ---------- stacks ----------

  stackCreate: {
    en: (p) =>
      `${E(p)} builds a bottle and sticks a label on it: ${p.name}. This is a stack! Things go in at the top, and come out at the top.`,
    ta: (p) =>
      `${A(p)} ஒரு பாட்டிலை உருவாக்கி, அதில் ${p.name} என்று பெயர் ஒட்டுகிறார். இதுதான் ஸ்டாக்! பொருட்கள் மேலிருந்து உள்ளே போகும், மேலிருந்தே வெளியே வரும்.`,
    tg: (p) =>
      `${E(p)} oru bottle build pannitu, adhula ${p.name} nu label ottraar. Idhu thaan stack! Porutkal mela irundhu ulla pogum, mela irundhe veliya varum.`,
    tv: (p) =>
      `${A(p)} ஒரு பாட்டில் பில்ட் பண்ணி, அதுல ${p.name} னு லேபிள் ஒட்டுறார். இதுதான் ஸ்டாக்! பொருட்கள் மேல இருந்து உள்ள போகும், மேல இருந்தே வெளிய வரும்.`,
  },

  stackCreateFilled: {
    en: (p) =>
      `${E(p)} builds a bottle labelled ${p.name}, already holding ${p.count} ${many(p.count, "item", "items")}. This is a stack: things go in at the top and come out at the top.`,
    ta: (p) =>
      `${A(p)} ${p.name} என்ற பாட்டிலை உருவாக்குகிறார்; அதில் ஏற்கனவே ${p.count} பொருட்கள் உள்ளன. இதுதான் ஸ்டாக்: பொருட்கள் மேலிருந்து உள்ளே போகும், மேலிருந்தே வெளியே வரும்.`,
    tg: (p) =>
      `${E(p)} ${p.name} nu label ottina bottle-a build pannraar; adhula already ${p.count} porutkal irukku. Idhu thaan stack: porutkal mela irundhu ulla pogum, mela irundhe veliya varum.`,
    tv: (p) =>
      `${A(p)} ${p.name} னு லேபிள் ஒட்டின பாட்டிலை பில்ட் பண்றார்; அதுல ஏற்கனவே ${p.count} பொருட்கள் இருக்கு. இதுதான் ஸ்டாக்: பொருட்கள் மேல இருந்து உள்ள போகும், மேல இருந்தே வெளிய வரும்.`,
  },

  stackPush: {
    en: (p) =>
      `Push! ${E(p)} drops ${p.value} into the ${p.name} bottle and it sits on top. Now there ${many(p.size, "is 1 item", `are ${p.size} items`)}.`,
    ta: (p) =>
      `புஷ்! ${A(p)} ${p.value}-ஐ ${p.name} பாட்டிலுக்குள் போடுகிறார்; அது மேலே அமர்கிறது. இப்போது ${p.size} பொருட்கள் உள்ளன.`,
    tg: (p) =>
      `Push! ${E(p)} ${p.value}-a ${p.name} bottle-kulla podraar; adhu mela ukkaarudhu. Ippo ${p.size} porutkal irukku.`,
    tv: (p) =>
      `புஷ்! ${A(p)} ${p.value}-ஐ ${p.name} பாட்டிலுக்குள்ள போடுறார்; அது மேல உக்காருது. இப்போ ${p.size} பொருட்கள் இருக்கு.`,
  },

  stackPop: {
    en: (p) =>
      `Pop! ${E(p)} takes the top item, ${p.value}, out of the ${p.name} bottle. ${
        p.size === 0 ? "The bottle is empty now." : `${p.size} left.`
      }${p.first ? " Last in, first out!" : ""}`,
    ta: (p) =>
      `பாப்! ${A(p)} ${p.name} பாட்டிலின் மேலே இருக்கும் ${p.value}-ஐ வெளியே எடுக்கிறார். ${
        p.size === 0 ? "பாட்டில் இப்போது காலி." : `இன்னும் ${p.size} மீதம் உள்ளன.`
      }${p.first ? " கடைசியாக உள்ளே போனது முதலில் வெளியே வரும்!" : ""}`,
    tg: (p) =>
      `Pop! ${E(p)} ${p.name} bottle-oda mela irukkura ${p.value}-a veliya edukkuraar. ${
        p.size === 0 ? "Bottle ippo kaali." : `Innum ${p.size} meedhi irukku.`
      }${p.first ? " Kadaisiya ulla ponadhu mudhalla veliya varum!" : ""}`,
    tv: (p) =>
      `பாப்! ${A(p)} ${p.name} பாட்டிலோட மேல இருக்குற ${p.value}-ஐ வெளிய எடுக்குறார். ${
        p.size === 0 ? "பாட்டில் இப்போ காலி." : `இன்னும் ${p.size} மீதி இருக்கு.`
      }${p.first ? " கடைசியா உள்ள போனது முதல்ல வெளிய வரும்!" : ""}`,
  },
};

// Returns { text, say }: text is the caption, say is what the voice reads
export function line(lang, key, p = {}) {
  const entry = T[key];
  if (!entry) return { text: "", say: "" };

  if (lang === "tamil") {
    return { text: entry.ta(p), say: (entry.tas || entry.ta)(p) };
  }

  if (lang === "tanglish") {
    return { text: entry.tg(p), say: (entry.tv || entry.tg)(p) };
  }

  const text = entry.en(p);
  return { text, say: text };
}