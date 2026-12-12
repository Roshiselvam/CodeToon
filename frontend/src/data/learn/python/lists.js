export default {
  id: "lists",
  title: "Lists",
  summary: "Keep an ordered group of items and change it as you go.",
  sections: [
    {
      type: "text",
      heading: "Make a list you can update",
      body: "A Python list is like a shopping list. Each item has a position, and you can add or replace items. Write the items inside square brackets with commas between them. The first item is at index 0. append adds an item at the end.",
    },
    {
      type: "code",
      language: "python",
      code: "supplies = [\"paper\", \"glue\"]\nprint(supplies[0])\nsupplies.append(\"tape\")\nsupplies[1] = \"paint\"\nprint(supplies)",
      output: "paper\n['paper', 'paint', 'tape']\n",
      explain: [
        "Line 1. Make a list with paper first and glue second.",
        "Line 2. Show the item at index 0, paper.",
        "Line 3. Add tape at the end.",
        "Line 4. Replace glue at index 1 with paint.",
        "Line 5. Show the whole list in its current order.",
      ],
    },
    {
      type: "note",
      body: "Use len(supplies) to count the items. In the example, the count goes up after append and stays the same when one item is replaced.",
    },
    {
      type: "mistake",
      wrong: "tools = [\"ruler\", \"brush\"]\ntools[1] = \"tape\"\nprint(tools)",
      right: "tools = [\"ruler\", \"brush\"]\ntools.append(\"tape\")\nprint(tools)",
      why: "Assignment at index 1 replaces brush. Use append to keep brush and add tape after it.",
    },
  ],
  keyPoints: [
    "Lists keep their items in order.",
    "The first item has index 0.",
    "Assign to an index to replace an item. Use append to add one at the end.",
  ],
  quiz: [
    {
      type: "output",
      question: "What will this code print?",
      code: "tools = [\"pen\", \"ruler\"]\ntools.append(\"tape\")\nprint(tools[1])",
      options: ["pen\n","ruler\n","tape\n","['pen', 'ruler', 'tape']\n"],
      answer: 1,
      why: "Appending adds tape to the end. The ruler stays at index 1.",
    },
    {
      type: "mcq",
      question: "How do you replace the first item in a list called tools with pen?",
      options: ["tools[1] = \"pen\"","tools.append(\"pen\")","tools[0] = \"pen\"","tools = \"pen\""],
      answer: 2,
      why: "Index 0 selects the first item. Assignment changes that item.",
    },
    {
      type: "truefalse",
      question: "Appending an item replaces the last item.",
      answer: false,
      why: "append puts a new item after the last one.",
    },
    {
      type: "mcq",
      question: "What does len([\"map\", \"pen\"]) count?",
      options: ["The number of letters in map","The number of letters in both words","The index of pen","The number of items in the list"],
      answer: 3,
      why: "There are two items. len counts the items in this list.",
    },
    {
      type: "truefalse",
      question: "A list remembers which item comes first.",
      answer: true,
      why: "A list keeps its items in order, so index 0 has a clear meaning.",
    },
  ],
};
