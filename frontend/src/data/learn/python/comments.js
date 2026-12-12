export default {
  id: "comments",
  title: "Comments",
  summary: "Leave a note in your Python code using #.",
  sections: [
    {
      type: "text",
      heading: "Write a note for the next reader",
      body: "A comment is like a sticky note on a lunch box. A person can read it, and it leaves the lunch inside the box alone. Python skips a comment from # to the end of that line when the # is outside quotes.",
    },
    {
      type: "code",
      language: "python",
      code: "# Put the sign by the door.\nprint(\"Art room open\")  # Show the sign",
      output: "Art room open\n",
      explain: [
        "Line 1. Leave a note on its own line. Python skips the whole line.",
        "Line 2. Show the words in quotes. Python skips the note after the closing parenthesis.",
      ],
    },
    {
      type: "note",
      body: "Write a comment to say why a step is there. The code often already shows what the step does.",
    },
    {
      type: "mistake",
      wrong: "print(\"# Pack a brush\")\nprint(\"Ready\")",
      right: "# Pack a brush.\nprint(\"Ready\")",
      why: "Inside quotes, # is an ordinary character and print shows it. Put # outside the quotes to start a comment.",
    },
  ],
  keyPoints: [
    "# starts a comment outside quoted text.",
    "A comment ends at the end of its line.",
    "Use comments for notes you want people to read.",
  ],
  quiz: [
    {
      type: "output",
      question: "What will this code print?",
      code: "# print(\"Hold\")\nprint(\"Go\")  # Start here",
      options: ["Hold\nGo\n","Go\n","# Start here\n","Go # Start here\n"],
      answer: 1,
      why: "Python skips the first line and the note on the second line. It prints Go.",
    },
    {
      type: "mcq",
      question: "Which line is only a comment?",
      options: ["print(\"# Wash the brushes\")","\"# Wash the brushes\"","# Wash the brushes","print(\"Wash the brushes\")"],
      answer: 2,
      why: "The # is outside quotes and starts the line. Python skips the line.",
    },
    {
      type: "truefalse",
      question: "A comment that starts at the end of one line also hides the next line.",
      answer: false,
      why: "The comment stops at the end of its own line.",
    },
    {
      type: "mcq",
      question: "Where can you put a comment about a print call on the same line?",
      options: ["Inside the message quotes","After the closing parenthesis, starting with #","Before print on that line, starting with #","Inside print's parentheses before the message, starting with #"],
      answer: 1,
      why: "After the closing parenthesis, the print call is already complete. A comment there leaves the call usable.",
    },
    {
      type: "truefalse",
      question: "In print(\"#3\"), the # is part of the printed text.",
      answer: true,
      why: "The # is between quotes, so it stays in the text.",
    },
  ],
};
