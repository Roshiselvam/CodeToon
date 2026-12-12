export default {
  id: "variables",
  title: "Variables",
  summary: "Give a value a name so you can use it again or change it.",
  sections: [
    {
      type: "text",
      heading: "A name for a value",
      body: "Think of a garden sign with a label and a number you can erase. The label says Seedlings. The number tells you how many are there. In Python, a variable gives a value a name, like seedlings.",
    },
    {
      type: "text",
      heading: "Read and change the value",
      body: "Use = to assign a value to a name. Python works out the value on the right first. Then it stores that value under the name on the left.",
    },
    {
      type: "code",
      language: "python",
      code: "seedlings = 4\nprint(seedlings)\nseedlings = seedlings + 2\nprint(seedlings)",
      output: "4\n6\n",
      explain: [
        "Line 1. Give the number 4 the name seedlings.",
        "Line 2. Look up seedlings and show its current value, 4.",
        "Line 3. Read the old value, add 2, and store the result, 6, under the same name.",
        "Line 4. Look up seedlings again and show its new value, 6.",
      ],
    },
    {
      type: "note",
      body: "Pick a name that tells you what the value means. seed_count is easier to understand than sc. Use an underscore if you want to join words.",
    },
    {
      type: "mistake",
      wrong: 'seedlings = 4\nprint("seedlings")',
      right: "seedlings = 4\nprint(seedlings)",
      why: 'With quotes, Python shows the word seedlings. Leave out the quotes to look up the value and show 4.',
    },
  ],
  keyPoints: [
    "A variable is a name for a value.",
    "Use = to assign a value to a name.",
    "You can assign a new value to the same name.",
    "Use the name without quotes to read its value.",
  ],
  quiz: [
    {
      type: "output",
      question: "What will this code print?",
      code: "seedlings = 3\nseedlings = seedlings + 2\nprint(seedlings)",
      options: ["3\n", "2\n", "5\n", "seedlings\n"],
      answer: 2,
      why: "Python uses the old value 3 and adds 2. It stores 5 under the same name, so that is what print shows.",
    },
    {
      type: "mcq",
      question: "In seedlings = 4, what is the name of the variable?",
      options: ["seedlings", "4", "seedlings = 4", "="],
      answer: 0,
      why: "The name goes to the left of =. The number 4 is the value given that name.",
    },
    {
      type: "truefalse",
      question: "Once you assign a value to seedlings, you can assign a new value to the same name.",
      answer: true,
      why: "A new assignment replaces the old value under that name.",
    },
    {
      type: "mcq",
      question: "After seedlings = 4, which line looks up and shows its value?",
      options: ['print("seedlings")', 'print("4")', "seedlings = 4", "print(seedlings)"],
      answer: 3,
      why: "Without quotes, Python looks up the variable. A line like print(\"4\") could show the same characters but would never read seedlings.",
    },
    {
      type: "truefalse",
      question: "You can join words with an underscore in a variable name such as seed_count.",
      answer: true,
      why: "An underscore connects the words in the name. The name seed_count makes the value easier to recognize.",
    },
  ],
};
