export default {
  id: "introduction",
  title: "Introduction",
  summary: "Meet Python and see how one instruction can show a message.",
  sections: [
    {
      type: "text",
      heading: "What is a program?",
      body: "A program is a set of instructions for a computer. Think of a recipe card. Each step tells you what to do. Python is one language you can use to write those steps.",
    },
    {
      type: "text",
      heading: "Watch an instruction run",
      body: "Imagine making a sign for your school garden. You can ask Python to show the words on the sign. The words the program shows are called its output.",
    },
    {
      type: "code",
      language: "python",
      code: 'print("The school garden is open.")',
      output: "The school garden is open.\n",
      explain: [
        'Line 1. print asks Python to show something. The text in quotes is the message. The quote marks stay in the code.',
      ],
    },
    {
      type: "note",
      body: "Try changing the words inside the quotes. Keep both quote marks around the new message.",
    },
    {
      type: "mistake",
      wrong: 'print("2 + 3")',
      right: "print(2 + 3)",
      why: 'If you want the total, leave out the quotes. The first line shows the text 2 + 3. The second line adds the numbers and shows 5.',
    },
  ],
  keyPoints: [
    "A program gives a computer instructions.",
    "Python is a language for writing those instructions.",
    "print shows output. Put quotes around text you want to show.",
  ],
  quiz: [
    {
      type: "mcq",
      question: "What does a program give the computer?",
      options: ["A set of instructions", "Only the result to show", "Only the name of the language", "A description of the screen"],
      answer: 0,
      why: "The computer follows the steps written in the program.",
    },
    {
      type: "output",
      question: "What will this code print?",
      code: 'print("Open")',
      options: ['"Open"\n', "Open\n", 'print("Open")\n', "open\n"],
      answer: 1,
      why: "The quotes mark the edges of the text. Python shows Open with the capital O and leaves out the quote marks.",
    },
    {
      type: "truefalse",
      question: 'Python adds the numbers inside print("2 + 3").',
      answer: false,
      why: "The quotes make 2 + 3 text. Python shows those characters as written.",
    },
    {
      type: "mcq",
      question: "Which line shows the total of 2 and 3?",
      options: ['print("2 + 3")', 'print("2", "3")', "print(2 + 3)", "print(2, 3)"],
      answer: 2,
      why: "Without quotes, Python works out 2 + 3 first. Then print shows the total, 5.",
    },
    {
      type: "truefalse",
      question: "The message shown by print is part of the program's output.",
      answer: true,
      why: "Output is what a program shows. The message appears when Python runs print.",
    },
  ],
};
