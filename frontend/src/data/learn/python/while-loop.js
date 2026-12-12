export default {
  id: "while-loop",
  title: "while Loop",
  summary: "Repeat an action while a condition is true.",
  sections: [
    {
      type: "text",
      heading: "Check before each round",
      body: "Imagine watering pots while there are still dry pots. Before each round, you check if there is work left. A while loop does that check before each round. Change the loop's value during the round so the condition can eventually be false.",
    },
    {
      type: "code",
      language: "python",
      code: "pots = 3\nwhile pots > 0:\n    print(pots)\n    pots = pots - 1\nprint(\"Done\")",
      output: "3\n2\n1\nDone\n",
      explain: [
        "Line 1. Start with three pots left.",
        "Line 2. Run another round if a pot is left.",
        "Line 3. Show how many pots are left at the start of this round.",
        "Line 4. Take one away after watering a pot.",
        "Line 5. When the condition is false, leave the loop and show Done.",
      ],
    },
    {
      type: "note",
      body: "Read the loop once with pencil and paper. After each round, write down the new value and check the condition again.",
    },
    {
      type: "mistake",
      wrong: "count = 1\nwhile count > 1:\n    print(count)",
      right: "count = 1\nwhile count > 0:\n    print(count)\n    count = count - 1",
      why: "The first loop never starts because 1 is not above 1. The second loop runs once and then stops at zero.",
    },
  ],
  keyPoints: [
    "while checks its condition before every round.",
    "A loop can run zero times.",
    "Update the value that the condition checks when you want the loop to finish.",
  ],
  quiz: [
    {
      type: "output",
      question: "What will this code print?",
      code: "n = 2\nwhile n > 0:\n    print(n)\n    n = n - 1",
      options: ["2\n1\n0\n","1\n0\n","2\n1\n","2\n"],
      answer: 2,
      why: "The loop prints before subtracting. At zero, the next check fails.",
    },
    {
      type: "mcq",
      question: "When does while check its condition?",
      options: ["After the first round only","Before each round","Once, after all rounds","Only after Python runs print"],
      answer: 1,
      why: "The check happens before Python enters the loop body each time.",
    },
    {
      type: "truefalse",
      question: "A while loop can skip its body on the first check.",
      answer: true,
      why: "If the condition starts false, Python skips the loop body.",
    },
    {
      type: "mcq",
      question: "Which line moves a positive pots value closer to making pots > 0 false?",
      options: ["pots = pots + 1","print(pots)","pots = pots","pots = pots - 1"],
      answer: 3,
      why: "Subtracting one takes the count closer to zero.",
    },
    {
      type: "truefalse",
      question: "In the lesson example, print(\"Done\") is inside the loop body.",
      answer: false,
      why: "It lines up with while. Python runs it once after leaving the loop.",
    },
  ],
};
