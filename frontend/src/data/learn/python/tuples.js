export default {
  id: "tuples",
  title: "Tuples",
  summary: "Group values in a fixed order when the positions should stay put.",
  sections: [
    {
      type: "text",
      heading: "Keep values together without replacing items",
      body: "A tuple is like the pair of numbers printed on a seat ticket. The row comes first and the seat comes second. A tuple keeps that order. It lets you read an item by its index, but you cannot assign a new item at that index. Commas separate the items, and parentheses make the group easy to see.",
    },
    {
      type: "code",
      language: "python",
      code: "seat = (3, 8)\nprint(seat[0])\nprint(seat[1])\nprint(len(seat))",
      output: "3\n8\n2\n",
      explain: [
        "Line 1. Make a tuple with the row first and seat second.",
        "Line 2. Show the row from index 0.",
        "Line 3. Show the seat from index 1.",
        "Line 4. Show that the tuple contains two items.",
      ],
    },
    {
      type: "note",
      body: "For a tuple with one item, put a comma after it. (3,) is a tuple, while (3) is just the number 3 in parentheses.",
    },
    {
      type: "mistake",
      wrong: "print((3))",
      right: "print((3,))",
      why: "The first line shows the number 3. Add a comma to create a one-item tuple, which prints as (3,).",
    },
  ],
  keyPoints: [
    "A tuple keeps items in order.",
    "Read its first item with index 0.",
    "You cannot replace a tuple item by assigning to its index.",
  ],
  quiz: [
    {
      type: "output",
      question: "What will this code print?",
      code: "seat = (4, 12)\nprint(seat[1])",
      options: ["4\n","12\n","(4, 12)\n","1\n"],
      answer: 1,
      why: "Index 1 selects the second item, which is 12.",
    },
    {
      type: "mcq",
      question: "Which expression creates a one-item tuple holding 7?",
      options: ["(7)","[7]","(7,)","7"],
      answer: 2,
      why: "The comma makes it a tuple, even with just one item.",
    },
    {
      type: "truefalse",
      question: "You can assign a new value to seat[0] when seat is a tuple.",
      answer: false,
      why: "A tuple does not allow assigning a replacement at an index.",
    },
    {
      type: "mcq",
      question: "What does len((3, 8)) return?",
      options: ["8","3","11","2"],
      answer: 3,
      why: "len counts the two items in the tuple.",
    },
    {
      type: "truefalse",
      question: "A tuple keeps its items in order.",
      answer: true,
      why: "You can read an item by position because the order is fixed.",
    },
  ],
};
