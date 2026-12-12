export default {
  id: "sets",
  title: "Sets",
  summary: "Keep each item once and check whether it is present.",
  sections: [
    {
      type: "text",
      heading: "Keep a collection of unique items",
      body: "A set is like a guest list that keeps only one entry per name. If a name appears twice when you make the set, the set keeps just one. Use braces around the items to build a nonempty set. Use in to ask if an item is present, and add to put one in.",
    },
    {
      type: "code",
      language: "python",
      code: "clubs = {\"art\", \"chess\", \"art\"}\nprint(len(clubs))\nclubs.add(\"music\")\nprint(\"music\" in clubs)\nprint(len(clubs))",
      output: "2\nTrue\n3\n",
      explain: [
        "Line 1. Make a set. Although art appears twice here, it counts once.",
        "Line 2. Show the count of unique clubs.",
        "Line 3. Add music to the set.",
        "Line 4. Check whether music is present and show True.",
        "Line 5. Show the new count of three clubs.",
      ],
    },
    {
      type: "note",
      body: "Sets give you no position you can rely on. Print a membership check or a count if you need predictable output.",
    },
    {
      type: "mistake",
      wrong: "clubs = [\"art\", \"art\"]\nprint(len(clubs))",
      right: "clubs = {\"art\", \"art\"}\nprint(len(clubs))",
      why: "A list keeps both copies and prints 2. A set keeps one copy and prints 1.",
    },
  ],
  keyPoints: [
    "Each distinct item appears once in a set.",
    "Use in to check membership.",
    "Use add to put in an item. A duplicate does not increase the count.",
  ],
  quiz: [
    {
      type: "output",
      question: "What will this code print?",
      code: "names = {\"Ari\", \"Bea\"}\nnames.add(\"Ari\")\nprint(len(names))\nprint(\"Cora\" in names)",
      options: ["3\nFalse\n","2\nTrue\n","2\nFalse\n","3\nTrue\n"],
      answer: 2,
      why: "Ari was already present, so the count stays at two. Cora is absent.",
    },
    {
      type: "mcq",
      question: "Which expression checks whether art is in clubs?",
      options: ["clubs[\"art\"]","\"art\" in clubs","len(\"art\")","clubs.add(\"art\")"],
      answer: 1,
      why: "in asks whether the item is already present.",
    },
    {
      type: "truefalse",
      question: "Adding an item already in a set increases the count.",
      answer: false,
      why: "The set keeps just one copy of each item.",
    },
    {
      type: "mcq",
      question: "Which expression makes a set of the names Ari and Bea?",
      options: ["[\"Ari\", \"Bea\"]","(\"Ari\", \"Bea\")","{\"Ari\": \"Bea\"}","{\"Ari\", \"Bea\"}"],
      answer: 3,
      why: "The braces contain individual items separated by a comma. That creates a set.",
    },
    {
      type: "truefalse",
      question: "You can use a set to rely on which name is at position 0.",
      answer: false,
      why: "Sets have no item positions you can use in that way.",
    },
  ],
};
