export default {
  id: "operators",
  title: "Operators",
  summary: "Use symbols to calculate numbers and compare values.",
  sections: [
    {
      type: "text",
      heading: "Give Python a job to do",
      body: "An operator is like a button on a calculator. + adds, - subtracts, and * multiplies. / divides, // rounds the quotient down to a whole number, and % gives the remainder for positive whole numbers. Comparisons such as > and == ask a question and give True or False.",
    },
    {
      type: "code",
      language: "python",
      code: "stickers = 11\nprint(stickers // 4)\nprint(stickers % 4)\nprint(stickers > 8)\nprint(stickers == 8)",
      output: "2\n3\nTrue\nFalse\n",
      explain: [
        "Line 1. Start with 11 stickers.",
        "Line 2. Find how many whole groups of 4 fit. Show 2.",
        "Line 3. Find what's left over. Show 3.",
        "Line 4. Ask whether 11 is greater than 8. Show True.",
        "Line 5. Ask whether 11 equals 8. Show False.",
      ],
    },
    {
      type: "note",
      body: "Use parentheses to choose what happens first. (2 + 3) * 4 makes Python add before it multiplies.",
    },
    {
      type: "mistake",
      wrong: "print(11 / 4)",
      right: "print(11 // 4)",
      why: "/ gives 2.75. When you need the number of full groups of four from eleven items, // gives 2.",
    },
  ],
  keyPoints: [
    "Use +, -, *, or / for basic calculations.",
    "For positive whole numbers, // counts full groups and % gives leftovers.",
    "== checks equality and > checks which value is larger.",
  ],
  quiz: [
    {
      type: "output",
      question: "What will this code print?",
      code: "print(14 // 5)\nprint(14 % 5)",
      options: ["2.8\n4\n","2\n4\n","4\n2\n","3\n0\n"],
      answer: 1,
      why: "Two full groups of five fit into 14. Four are left over.",
    },
    {
      type: "mcq",
      question: "Which operator checks whether two values are equal?",
      options: ["=","==",">","%"],
      answer: 1,
      why: "== compares values and gives True when they are equal. A single = assigns a value.",
    },
    {
      type: "truefalse",
      question: "7 > 9 gives True.",
      answer: false,
      why: "Seven is smaller than nine, so the comparison is False.",
    },
    {
      type: "mcq",
      question: "Which expression adds 2 and 3 before multiplying by 4?",
      options: ["2 + 3 * 4","(2 + 3) * 4","(2 + 3 * 4)","2 + (3 * 4)"],
      answer: 1,
      why: "The parentheses group the sum. Python calculates it before the multiplication.",
    },
    {
      type: "truefalse",
      question: "11 / 4 can give a decimal result.",
      answer: true,
      why: "Regular division gives 2.75 in this case.",
    },
  ],
};
