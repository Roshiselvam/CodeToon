export default {
  id: "break-continue",
  title: "break/continue",
  summary: "End a loop early or skip to its next round.",
  sections: [
    {
      type: "text",
      heading: "Leave the line or skip one person",
      body: "Think of checking tickets in a line. If someone has the wrong ticket, you can skip that person and check the next one. If the gate closes, you can end the whole job. continue skips the rest of the current round. break ends the current loop.",
    },
    {
      type: "code",
      language: "python",
      code: "for ticket in range(1, 6):\n    if ticket == 2:\n        continue\n    if ticket == 5:\n        break\n    print(ticket)\nprint(\"Gate closed\")",
      output: "1\n3\n4\nGate closed\n",
      explain: [
        "Line 1. Check tickets numbered 1 through 5.",
        "Line 2. Check whether this is ticket 2.",
        "Line 3. Skip the rest of this round for ticket 2.",
        "Line 4. Check whether this is ticket 5.",
        "Line 5. End the loop for ticket 5.",
        "Line 6. Show the ticket number if the round gets this far.",
        "Line 7. Show Gate closed after the loop ends.",
      ],
    },
    {
      type: "note",
      body: "Read from top to bottom inside each round. A continue or break can make later lines in that round unreachable.",
    },
    {
      type: "mistake",
      wrong: "for n in range(1, 4):\n    if n == 2:\n        break\n    print(n)",
      right: "for n in range(1, 4):\n    if n == 2:\n        continue\n    print(n)",
      why: "Use continue when you want to skip 2 and still print 3. break stops the loop as soon as it reaches 2.",
    },
  ],
  keyPoints: [
    "break ends the current loop.",
    "continue skips the rest of the current round.",
    "Code after the loop can still run.",
  ],
  quiz: [
    {
      type: "output",
      question: "What will this code print?",
      code: "for n in range(1, 5):\n    if n == 3:\n        break\n    print(n)",
      options: ["1\n2\n4\n","1\n2\n","1\n2\n3\n","1\n2\n3\n4\n"],
      answer: 1,
      why: "The loop ends as soon as n is 3. It reaches print only on the first two rounds.",
    },
    {
      type: "mcq",
      question: "Which word skips one round and lets the loop try the next round?",
      options: ["break","else","continue","while"],
      answer: 2,
      why: "continue jumps over the rest of the current round.",
    },
    {
      type: "truefalse",
      question: "break also stops every instruction after the loop.",
      answer: false,
      why: "break exits the loop. The program can continue with the code below it.",
    },
    {
      type: "mcq",
      question: "How do you stop checking tickets after you reach the last ticket you need?",
      options: ["Use continue when you find it.","Print its number and always keep looping.","Use break when you find it.","Put break after the loop."],
      answer: 2,
      why: "break inside the loop ends the search as soon as it finds that ticket.",
    },
    {
      type: "truefalse",
      question: "If continue runs before print in a round, that round skips the print.",
      answer: true,
      why: "continue skips the remaining lines of the current round.",
    },
  ],
};
