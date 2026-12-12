export default {
  id: "dictionaries",
  title: "Dictionaries",
  summary: "Look up a value by a name called a key.",
  sections: [
    {
      type: "text",
      heading: "Find a value by its label",
      body: "A dictionary is like a shelf of labelled bins. You ask for the bin labelled mint, and it gives you the count inside. Each label is a key, and the stored count is its value. Put each key and value inside braces with a colon between them.",
    },
    {
      type: "code",
      language: "python",
      code: "pots = {\"mint\": 3, \"fern\": 2}\nprint(pots[\"mint\"])\npots[\"mint\"] = 5\npots[\"basil\"] = 1\nprint(pots[\"mint\"], pots[\"basil\"])",
      output: "3\n5 1\n",
      explain: [
        "Line 1. Make a dictionary with one count for mint and one for fern.",
        "Line 2. Look up the mint key and show its count.",
        "Line 3. Replace the value for the mint key with 5.",
        "Line 4. Add a new key, basil, and give it the value 1.",
        "Line 5. Look up and show the two counts.",
      ],
    },
    {
      type: "note",
      body: "A dictionary holds one current value per key. Assigning to a key that is already there replaces its value.",
    },
    {
      type: "mistake",
      wrong: "pots = {\"mint\": 3, \"fern\": 2}\nprint(\"mint\")",
      right: "pots = {\"mint\": 3, \"fern\": 2}\nprint(pots[\"mint\"])",
      why: "Printing the label only shows the word mint. Look it up in pots to see the stored count.",
    },
  ],
  keyPoints: [
    "A dictionary maps keys to values.",
    "Write a colon between each key and value.",
    "Use square brackets with a key to look up or assign its value.",
  ],
  quiz: [
    {
      type: "output",
      question: "What will this code print?",
      code: "scores = {\"blue\": 2, \"red\": 4}\nscores[\"blue\"] = 6\nprint(scores[\"blue\"])",
      options: ["2\n","4\n","6\n","blue\n"],
      answer: 2,
      why: "The second line replaces the value at blue. The lookup then reads 6.",
    },
    {
      type: "mcq",
      question: "In {\"mint\": 3}, which part is the key?",
      options: ["3","mint","The colon","The braces"],
      answer: 1,
      why: "The key is the label mint. The value associated with it is 3.",
    },
    {
      type: "truefalse",
      question: "Assigning a value to a new key can add an entry.",
      answer: true,
      why: "The new key gives the dictionary another label to look up.",
    },
    {
      type: "mcq",
      question: "Which expression looks up the count for fern in pots?",
      options: ["\"fern\"","pots[0]","pots[\"fern\"]","pots = \"fern\""],
      answer: 2,
      why: "The brackets contain the key fern. The dictionary returns the value stored under it.",
    },
    {
      type: "truefalse",
      question: "Assigning to a key already in a dictionary keeps both the new value and the old value under that key.",
      answer: false,
      why: "One key has one current value. The assignment replaces the old value.",
    },
  ],
};
