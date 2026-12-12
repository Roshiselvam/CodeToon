export default {
  id: "if-elif-else",
  title: "if/elif/else",
  summary: "Choose one action based on conditions.",
  sections: [
    {
      type: "text",
      heading: "Choose the first rule that fits",
      body: "Imagine choosing a place to sit. Try the window seat if it is free. Otherwise, try the front seat. If neither works, take any seat. In Python, if checks first, elif checks another condition only if the earlier one failed, and else handles the rest. Indent the lines under each label.",
    },
    {
      type: "code",
      language: "python",
      code: "points = 7\nif points > 9:\n    print(\"Gold\")\nelif points > 5:\n    print(\"Silver\")\nelse:\n    print(\"Keep going\")",
      output: "Silver\n",
      explain: [
        "Line 1. Store the score.",
        "Line 2. Ask whether the score is above 9. It is not.",
        "Line 3. This line would show Gold if that condition were true.",
        "Line 4. Since the first check failed, ask whether the score is above 5.",
        "Line 5. This check is true, so show Silver.",
        "Line 6. This branch would run if neither condition matched.",
        "Line 7. Here Python skips Keep going.",
      ],
    },
    {
      type: "note",
      body: "Put narrower checks first when conditions overlap. A score of 10 is above both 9 and 5, so the order matters.",
    },
    {
      type: "mistake",
      wrong: "points = 10\nif points > 5:\n    print(\"Silver\")\nelif points > 9:\n    print(\"Gold\")",
      right: "points = 10\nif points > 9:\n    print(\"Gold\")\nelif points > 5:\n    print(\"Silver\")",
      why: "The first version matches Silver before it can check Gold. Checking Gold first gives the higher award when both checks fit.",
    },
  ],
  keyPoints: [
    "Start a chain with if.",
    "Use elif for another check and else for everything left.",
    "Indent the actions. Only the first matching branch runs.",
  ],
  quiz: [
    {
      type: "output",
      question: "What will this code print?",
      code: "cups = 4\nif cups > 6:\n    print(\"Plenty\")\nelif cups > 2:\n    print(\"Enough\")\nelse:\n    print(\"Low\")",
      options: ["Plenty\n","Enough\n","Low\n","Enough\nLow\n"],
      answer: 1,
      why: "Four is above two but below six. The elif branch runs and the else branch is skipped.",
    },
    {
      type: "mcq",
      question: "Which line starts a second condition in the same decision chain?",
      options: ["else cups > 2:","elif cups > 2:","if else cups > 2:","elif:"],
      answer: 1,
      why: "elif takes a condition and ends with a colon. Python checks it if earlier conditions did not match.",
    },
    {
      type: "truefalse",
      question: "else runs whenever the if branch runs.",
      answer: false,
      why: "Once a condition matches, Python skips the remaining branches in that chain.",
    },
    {
      type: "mcq",
      question: "How do you show that print belongs to a branch?",
      options: ["Put it at the same left edge as if.","Move the if line to the right of print.","Indent print under the line that starts the branch.","Put print inside the condition."],
      answer: 2,
      why: "The indentation groups the action under its branch.",
    },
    {
      type: "truefalse",
      question: "An else branch can run after all earlier checks are false.",
      answer: true,
      why: "else handles the cases left over when no condition matches.",
    },
  ],
};
