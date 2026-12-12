export default {
  id: "functions",
  title: "Functions",
  summary: "Name a reusable set of steps and return a result.",
  sections: [
    {
      type: "text",
      heading: "Keep a recipe you can reuse",
      body: "A function is like a recipe card with a name. Write the steps once, then use the card whenever you need it. def starts a function. A parameter is a name for information you pass in when you call it. return sends a value back to the code that called it.",
    },
    {
      type: "code",
      language: "python",
      code: "def total_seeds(packets):\n    return packets * 4\n\nseeds = total_seeds(3)\nprint(seeds)",
      output: "12\n",
      explain: [
        "Line 1. Define a function named total_seeds with one parameter, packets.",
        "Line 2. Multiply the packet count by four and send the result back.",
        "Line 3. Leave a blank line to separate the definition from the code that uses it.",
        "Line 4. Call the function with 3 and save the returned value.",
        "Line 5. Show the saved result, 12.",
      ],
    },
    {
      type: "note",
      body: "The indented lines belong to the function. Python runs those lines when you call the function by name with parentheses.",
    },
    {
      type: "mistake",
      wrong: "def double(n):\n    print(n * 2)\n\nresult = double(3)\nprint(result)",
      right: "def double(n):\n    return n * 2\n\nresult = double(3)\nprint(result)",
      why: "The first function shows 6 itself, but it gives no explicit return value, so result is None. Use return when the caller needs to store the answer.",
    },
  ],
  keyPoints: [
    "Use def to define a function.",
    "Pass values in parentheses when you call a function.",
    "return sends a result back. print displays a value.",
  ],
  quiz: [
    {
      type: "output",
      question: "What will this code print?",
      code: "def hours(days):\n    return days * 24\n\nprint(hours(2))",
      options: ["2\n","24\n","48\n","None\n"],
      answer: 2,
      why: "The parameter days receives 2. The function returns 2 times 24 for print to show.",
    },
    {
      type: "mcq",
      question: "Which word starts a Python function definition?",
      options: ["return","print","def","in"],
      answer: 2,
      why: "def introduces the function's name and parameters.",
    },
    {
      type: "truefalse",
      question: "return can send a value back so the caller can store it.",
      answer: true,
      why: "The caller can assign the returned value to a variable.",
    },
    {
      type: "mcq",
      question: "In def total_seeds(packets), what is packets?",
      options: ["The name of the function","The answer that is always returned","A name for the value passed into the function","The name of the code that called the function"],
      answer: 2,
      why: "packets is a parameter. A call gives it a value for that run.",
    },
    {
      type: "truefalse",
      question: "Defining a function runs the lines inside it right away.",
      answer: false,
      why: "The definition makes the function available. A call runs its body.",
    },
  ],
};
