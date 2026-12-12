export default {
  id: "first-program",
  title: "First Program",
  summary: "Run a short Python program and read its output.",
  sections: [
    {
      type: "text",
      heading: "Print two messages",
      body: "Think of the morning announcements at school. Each message has a place in the lineup. Write one print instruction per line and Python will run these instructions from top to bottom.",
    },
    {
      type: "code",
      language: "python",
      code: "print(\"Library open\")\nprint(\"Bring your card\")",
      output: "Library open\nBring your card\n",
      explain: [
        "Line 1. Show the words Library open.",
        "Line 2. Show Bring your card on a new line.",
      ],
    },
    {
      type: "note",
      body: "Change one message and run the program again. Check which output line changes.",
    },
    {
      type: "mistake",
      wrong: "print(\"Library open Bring your card\")",
      right: "print(\"Library open\")\nprint(\"Bring your card\")",
      why: "One print call puts the whole message on one line. Two print calls give these two messages a line each.",
    },
  ],
  keyPoints: [
    "Use print to show a message.",
    "Put text inside quotes and the quotes inside parentheses.",
    "Each print call here ends its output with a new line.",
  ],
  quiz: [
    {
      type: "output",
      question: "What will this code print?",
      code: "print(\"Open\")\nprint(\"Quiet, please\")",
      options: ["Open Quiet, please\n","Quiet, please\nOpen\n","Open\nQuiet, please\n","\"Open\"\n\"Quiet, please\"\n"],
      answer: 2,
      why: "Python runs the first print before the second. Each message gets its own line.",
    },
    {
      type: "mcq",
      question: "Which line displays Check in?",
      options: ["print(\"Check in\")","print \"Check in\"","print(Check in)","(\"Check in\")"],
      answer: 0,
      why: "The parentheses hold the text that print displays. Quotes tell Python that Check in is text.",
    },
    {
      type: "truefalse",
      question: "In the lesson example, Python runs the second print before the first print.",
      answer: false,
      why: "Python runs the two lines from top to bottom.",
    },
    {
      type: "mcq",
      question: "How can you show two messages on two lines like the lesson example?",
      options: ["Put both messages in one pair of quotes with a space.","Put each message in its own print call.","Write two quoted strings without print.","Swap the double quotes for single quotes in one print call."],
      answer: 1,
      why: "Each print call here shows one message and moves to a new line.",
    },
    {
      type: "truefalse",
      question: "print shows the text between the quote marks without showing those marks.",
      answer: true,
      why: "The quote marks tell Python where the text begins and ends. They are outside the text itself.",
    },
  ],
};
