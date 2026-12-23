const ideas = {
  bubble: ["Bubble Sort compares two neighbours and swaps them when they are in the wrong order.", "Bubble Sort இரண்டு அருகிலுள்ள numbers-ஐ compare செய்து, order தவறினால் swap செய்கிறது."],
  selection: ["Selection Sort finds the smallest number in the unsorted part and puts it next.", "Selection Sort unsorted பகுதியில் உள்ள smallest number-ஐ தேடி அடுத்த இடத்தில் வைக்கிறது."],
  insertion: ["Insertion Sort takes one number like a card and slides it left until it fits.", "Insertion Sort ஒரு card போல number-ஐ எடுத்து, சரியான இடம் வரும் வரை இடப்பக்கம் நகர்த்துகிறது."],
  merge: ["Merge Sort splits the list, then joins sorted halves by taking the smaller front number.", "Merge Sort list-ஐ பிரித்து, sorted halves-ல் முன் இருக்கும் சிறிய number-ஐ எடுத்து சேர்க்கிறது."],
  quick: ["Quick Sort chooses a pivot, then puts smaller numbers left and bigger numbers right.", "Quick Sort ஒரு pivot தேர்வு செய்து, சிறிய numbers-ஐ இடப்பக்கமும் பெரிய numbers-ஐ வலப்பக்கமும் வைக்கிறது."],
  linear: ["Linear Search checks each number one by one until it finds the target.", "Linear Search target கிடைக்கும் வரை ஒவ்வொரு number-ஐ ஒன்றாக check செய்கிறது."],
  binary: ["Binary Search checks the middle of a sorted list and throws away half each time.", "Binary Search sorted list-ன் middle number-ஐ பார்த்து, ஒவ்வொரு முறையும் பாதியை நீக்குகிறது."],
};

export const ALLOWED_KINDS = ["intro", "compare", "swap", "noswap", "select", "insert", "pivot", "partition", "split", "merge", "found", "notfound", "roundEnd", "done"];

function pair(en, ta) { return { en, ta }; }

export function template(kind, data = {}) {
  const { algorithm = "bubble", a = "this number", b = "the next number", target = "the target", number = a, comparisons = 0, swaps = 0, round = 1, total = 1 } = data;
  const tamilCompare = `${a} மற்றும் ${b}-ஐ compare செய்வோம். ${a} மற்றும் ${b} இரண்டையும் பார்த்துக் கொண்டிருக்கிறோம்.`;
  const templates = {
    intro: pair(`We want to arrange the numbers from smallest to biggest. ${ideas[algorithm]?.[0] || "We follow small clear steps."}`, `Numbers-ஐ smallest முதல் biggest வரை arrange செய்வோம். ${ideas[algorithm]?.[1] || "சிறிய clear steps-ஐ பின்பற்றுவோம்."}`),
    compare: pair(`Compare ${a} and ${b}. Which one is bigger?`, tamilCompare),
    swap: pair(`${a} is bigger than ${b}, but the bigger number must go to the right. So we swap them.`, `${a} என்பது ${b}-ஐ விட பெரியது. பெரிய number வலப்பக்கம் செல்ல வேண்டும். அதனால் swap செய்கிறோம்.`),
    noswap: pair(`${a} and ${b} are already in the right order. We do nothing.`, `${a} மற்றும் ${b} ஏற்கனவே சரியான order-ல் உள்ளன. எதுவும் செய்ய வேண்டாம்.`),
    select: pair(`Look for the smallest number in the unsorted part. ${number} is the smallest so far.`, `Sorted ஆகாத பகுதியில் smallest number-ஐ தேடுகிறோம். இப்போது ${number} தான் smallest.`),
    insert: pair(`Take ${number} out like a card in your hand and slide it left until it fits.`, `${number}-ஐ கையில் உள்ள card போல எடுத்து, சரியான இடம் வரும் வரை இடப்பக்கம் நகர்த்துகிறோம்.`),
    pivot: pair(`Compare ${a} with the pivot ${b}. The pivot helps us choose a side.`, `${a}-ஐ pivot ${b}-உடன் compare செய்கிறோம். Pivot எந்த side என்று தேர்வு செய்ய உதவும்.`),
    partition: pair(`Put the pivot between smaller numbers and bigger numbers.`, `Pivot-ஐ சிறிய numbers மற்றும் பெரிய numbers நடுவில் வைக்கிறோம்.`),
    split: pair(`Split this part into smaller pieces. Small pieces are easier to sort.`, `இந்த பகுதியை சிறிய பகுதிகளாக பிரிக்கிறோம். சிறிய பகுதிகளை sort செய்வது எளிது.`),
    merge: pair(`Merge the sorted parts by always taking the smaller front number.`, `Sorted பகுதிகளை சேர்க்கிறோம். முன் இருக்கும் சிறிய number-ஐ எப்போதும் எடுக்கிறோம்.`),
    found: pair(`The target ${target} was found. We can stop here.`, `Target ${target} கிடைத்தது. இங்கே நிறுத்தலாம்.`),
    notfound: pair(`The target ${target} is not here. We checked all possible places.`, `Target ${target} இங்கே இல்லை. எல்லா possible இடங்களையும் check செய்தோம்.`),
    roundEnd: pair(`Round ${round} of ${total} is finished. This part is in its final place.`, `Round ${round} of ${total} முடிந்தது. இந்த பகுதி final இடத்தில் உள்ளது.`),
    done: pair(`Finished! The numbers are in order. We made ${comparisons} comparisons and ${swaps} swaps.`, `முடிந்தது! Numbers சரியான order-ல் உள்ளன. ${comparisons} comparisons மற்றும் ${swaps} swaps செய்தோம்.`),
  };
  return templates[kind] || templates.compare;
}

function kindFor(item, next, algorithm) {
  if (!item) return "intro";
  if (item === next) return "done";
  const h = item.highlight || {};
  if (h.found !== undefined) return "found";
  if (h.swap) return algorithm === "merge" ? "merge" : algorithm === "quick" ? "partition" : "swap";
  if (h.pivot !== undefined) return "pivot";
  if (h.range && h.mid !== undefined && algorithm === "merge") return "split";
  if (h.range && h.mid !== undefined) return "compare";
  if (h.compare) {
    if (algorithm === "selection") return "select";
    if (algorithm === "insertion") return "insert";
    return "compare";
  }
  if (algorithm === "linear" || algorithm === "binary") return "notfound";
  return "roundEnd";
}

export function finalizeSteps(steps, algorithm) {
  const total = ["bubble", "selection", "insertion"].includes(algorithm) ? Math.max(1, steps[0]?.array.length - 1) : 1;
  return steps.map((item, index) => {
    const next = steps[index + 1];
    let kind = index === 0 ? "intro" : index === steps.length - 1 ? "done" : kindFor(item, steps.at(-1), algorithm);
    if (kind === "compare" && next?.highlight?.swap?.[0] === item.highlight?.compare?.[0]) kind = "swap";
    else if (kind === "compare" && ["bubble", "insertion"].includes(algorithm)) kind = "noswap";
    const indexes = item.highlight.compare || item.highlight.swap || [];
    const previous = steps[index - 1]?.array || item.array;
    const a = indexes.length ? previous[indexes[0]] : item.array[0];
    const b = indexes.length > 1 ? previous[indexes[1]] : item.array[1];
    const round = Math.min(total, Math.max(1, Math.floor((index / Math.max(1, steps.length - 1)) * total) + 1));
    const chapter = { index: round, total, label: total > 1 ? `Round ${round} of ${total}` : "Step by step" };
    const data = { algorithm, a, b, target: item.highlight.found !== undefined ? item.array[item.highlight.found] : "the target", number: a, comparisons: item.stats.comparisons, swaps: item.stats.swaps, round, total };
    const message = template(kind, data);
    return { ...item, previousArray: previous.slice(), message, speak: { en: message.en.slice(0, 200), ta: message.ta.slice(0, 200) }, kind, chapter };
  });
}
