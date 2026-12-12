export default {
  id: "exceptions",
  title: "Exceptions (try/except)",
  summary: "Handle a problem your program can expect.",
  sections: [
    {
      type: "text",
      heading: "Plan for a step that might fail",
      body: "Think of a librarian looking for a book. If the book is missing, the librarian has another plan. In Python, try holds steps that might fail. An except block can handle a specific error. If int cannot read the text as a whole number, it raises a ValueError.",
    },
    {
      type: "code",
      language: "python",
      code: "try:\n    count = int(\"many\")\n    print(count)\nexcept ValueError:\n    print(\"Enter a whole number\")\nprint(\"Finished\")",
      output: "Enter a whole number\nFinished\n",
      explain: [
        "Line 1. Start a block that may encounter an error.",
        "Line 2. Try to convert many to an int. This raises a ValueError.",
        "Line 3. This would print the count if the conversion succeeded. Python skips it here.",
        "Line 4. Handle a ValueError from the try block.",
        "Line 5. Show a message that tells the reader what kind of value is needed.",
        "Line 6. After the handled error, run the next instruction.",
      ],
    },
    {
      type: "note",
      body: "If you replace many with 6, the conversion succeeds. Then the except block is skipped.",
    },
    {
      type: "mistake",
      wrong: "try:\n    count = int(\"many\")\nexcept ValueError:\n    print(\"Something went wrong\")",
      right: "try:\n    count = int(\"many\")\nexcept ValueError:\n    print(\"Enter a whole number\")",
      why: "Both versions handle the error. The second message tells the reader what to enter next time.",
    },
  ],
  keyPoints: [
    "Put an operation that may fail inside try.",
    "Name the expected error in except.",
    "After a handled error, Python can continue below the blocks.",
  ],
  quiz: [
    {
      type: "output",
      question: "What will this code print?",
      code: "try:\n    print(int(\"blue\"))\nexcept ValueError:\n    print(\"Use a number\")\nprint(\"Done\")",
      options: ["blue\nDone\n","Use a number\n","Use a number\nDone\n","Done\n"],
      answer: 2,
      why: "The conversion raises a ValueError before the first print can show a value. The handler prints its message, and the program then prints Done.",
    },
    {
      type: "mcq",
      question: "Which line handles the error raised by int(\"many\")?",
      options: ["try ValueError:","except ValueError:","except int:","if ValueError:"],
      answer: 1,
      why: "except ValueError names the error that this conversion can raise.",
    },
    {
      type: "truefalse",
      question: "The except block runs when int(\"6\") succeeds.",
      answer: false,
      why: "A successful conversion raises no error. Python skips the handler.",
    },
    {
      type: "mcq",
      question: "Where should you put the conversion that might fail?",
      options: ["In the try block","Only inside the except block","After both blocks","On the line that names the error"],
      answer: 0,
      why: "try lets Python watch for an error while running the conversion.",
    },
    {
      type: "truefalse",
      question: "A program can keep going after it handles a ValueError.",
      answer: true,
      why: "After the except block finishes, Python can run the next line below it.",
    },
  ],
};
