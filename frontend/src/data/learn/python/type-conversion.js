export default {
  id: "type-conversion",
  title: "Type Conversion",
  summary: "Turn text into a number or turn a number into text.",
  sections: [
    {
      type: "text",
      heading: "Change the type when the job changes",
      body: "A label on a jar might say 6. You can read that label as text or use six as a count. In Python, int(\"6\") turns text for a whole number into an int. float(\"1.5\") reads a decimal as a float. str(6) makes the number into text.",
    },
    {
      type: "code",
      language: "python",
      code: "count = int(\"6\")\nweight = float(\"1.5\")\nprint(count + 2)\nprint(weight)\nprint(\"Boxes: \" + str(count))",
      output: "8\n1.5\nBoxes: 6\n",
      explain: [
        "Line 1. Convert the text 6 into a whole number.",
        "Line 2. Convert the text 1.5 into a decimal number.",
        "Line 3. Add 2 to the converted count and show 8.",
        "Line 4. Show the decimal number.",
        "Line 5. Turn count into text and join it to the label.",
      ],
    },
    {
      type: "note",
      body: "Give int text for a whole number, such as \"6\". Use float to read text like \"1.5\".",
    },
    {
      type: "mistake",
      wrong: "print(\"6\" + \"2\")",
      right: "print(int(\"6\") + int(\"2\"))",
      why: "Adding the strings joins them into 62. Convert both to numbers to get 8.",
    },
  ],
  keyPoints: [
    "int can read text for a whole number.",
    "float can read text for a decimal number.",
    "str turns a number into text.",
  ],
  quiz: [
    {
      type: "output",
      question: "What will this code print?",
      code: "print(int(\"5\") + 3)",
      options: ["53\n","8\n","5\n","8.0\n"],
      answer: 1,
      why: "int makes 5 a whole number. Python adds 3 to it.",
    },
    {
      type: "mcq",
      question: "Which expression reads the text \"2.5\" as a decimal number?",
      options: ["str(\"2.5\")","int(\"2.5\")","float(\"2.5\")","\"2.5\""],
      answer: 2,
      why: "float converts the text to a decimal number. With quotes alone the value stays text.",
    },
    {
      type: "truefalse",
      question: "str(9) returns text.",
      answer: true,
      why: "str converts the number 9 into the text \"9\".",
    },
    {
      type: "mcq",
      question: "Which expression makes the label Count: 6 from the number 6?",
      options: ["\"Count: \" + str(6)","str(\"Count: \") + 6","\"Count: \" + int(\"6\")","\"Count: \" + float(\"6\")"],
      answer: 0,
      why: "str(6) gives you text to join to the text label.",
    },
    {
      type: "truefalse",
      question: "int(\"6\") keeps the quotes as part of its result.",
      answer: false,
      why: "The result is the number 6. The quotes marked the input as text.",
    },
  ],
};
