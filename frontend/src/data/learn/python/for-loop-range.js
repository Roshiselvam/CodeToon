export default {
  id: "for-loop-range",
  title: "for Loop & range",
  summary: "Use range with a for loop to repeat a set number of times.",
  sections: [
    {
      type: "text",
      heading: "Pick a number for each turn",
      body: "Think of handing out numbered tickets. A for loop takes one number at a time from range. range(3) gives 0, 1, and 2. range(1, 4) starts at 1 and gives 1, 2, and 3. The stop number itself stays out.",
    },
    {
      type: "code",
      language: "python",
      code: "for ticket in range(1, 4):\n    print(\"Ticket\", ticket)\nprint(\"All given out\")",
      output: "Ticket 1\nTicket 2\nTicket 3\nAll given out\n",
      explain: [
        "Line 1. Take the next number from 1 up to, but excluding, 4. Call it ticket.",
        "Line 2. Show the ticket number for this round.",
        "Line 3. After all rounds, show that the tickets are gone.",
      ],
    },
    {
      type: "note",
      body: "To repeat a line five times, try range(5). You can skip using the loop variable inside the body if you only care about the number of repeats.",
    },
    {
      type: "mistake",
      wrong: "for ticket in range(1, 3):\n    print(ticket)",
      right: "for ticket in range(1, 4):\n    print(ticket)",
      why: "To print 1 through 3, use a stop value of 4. range leaves the stop value out.",
    },
  ],
  keyPoints: [
    "for takes one value per round.",
    "range(n) starts at zero and leaves out n.",
    "range(start, stop) starts at start and leaves out stop.",
  ],
  quiz: [
    {
      type: "output",
      question: "What will this code print?",
      code: "for step in range(3):\n    print(step)",
      options: ["1\n2\n3\n","0\n1\n2\n3\n","0\n1\n2\n","3\n"],
      answer: 2,
      why: "With only a stop value, counting starts at zero. It ends before three.",
    },
    {
      type: "mcq",
      question: "Which range gives 2, 3, and 4?",
      options: ["range(2, 4)","range(3, 5)","range(4)","range(2, 5)"],
      answer: 3,
      why: "Start at 2 and stop just before 5.",
    },
    {
      type: "truefalse",
      question: "range(1, 4) includes 4.",
      answer: false,
      why: "The stop value is excluded.",
    },
    {
      type: "mcq",
      question: "In for ticket in range(1, 4), what is ticket used for?",
      options: ["It tells range when to stop.","It gets the current number each round.","It stores all the numbers at once.","It counts all rounds before the loop runs."],
      answer: 1,
      why: "On each round, Python assigns one number from the range to ticket.",
    },
    {
      type: "truefalse",
      question: "range(5) gives five numbers even though the first is zero.",
      answer: true,
      why: "The numbers are 0, 1, 2, 3, and 4.",
    },
  ],
};
