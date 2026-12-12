export default {
  id: "input",
  title: "Input",
  summary: "Ask the person running your program for a value.",
  sections: [
    {
      type: "text",
      heading: "Ask, wait, and use the reply",
      body: "Think of a sign-in desk. The sign asks for a name, and then someone writes it down. input shows a prompt and waits for a line of text. Use mint for this example. The lesson's Output box shows what Python writes when the input is supplied without echoing it.",
    },
    {
      type: "code",
      language: "python",
      code: "plant = input(\"Plant: \")\nprint(\"Plant chosen: \" + plant)",
      output: "Plant: Plant chosen: mint\n",
      explain: [
        "Line 1. Show Plant: and wait for a reply. Store the reply as text in plant.",
        "Line 2. Join the label and the reply, then print them.",
      ],
    },
    {
      type: "note",
      body: "In the Code Editor, put mint in the INPUT box before pressing Run. It shows Plant:, then echoes mint on a new line. Plant chosen: mint appears on the third line.",
    },
    {
      type: "mistake",
      wrong: "print(\"Plant: \")\nprint(\"Plant chosen: mint\")",
      right: "plant = input(\"Plant: \")\nprint(\"Plant chosen: \" + plant)",
      why: "print alone shows a message and never waits for a reply. input waits and gives the reply back to your code.",
    },
  ],
  keyPoints: [
    "input can show a prompt.",
    "input waits for a line and gives it back as text.",
    "Save the reply in a variable to use it later.",
  ],
  quiz: [
    {
      type: "output",
      question: "What will standard Python write after you enter fern? Count the prompt and leave out the echo of your typing.",
      code: "plant = input(\"Plant: \")\nprint(plant)",
      options: ["fern\n","Plant: fern\n","Plant:\nfern\n","Plant: plant\n"],
      answer: 1,
      why: "input shows the prompt without ending the line. The final print shows the reply fern.",
    },
    {
      type: "mcq",
      question: "Which line waits for a name and stores the reply in name?",
      options: ["print(\"Name: \")","name = \"Name: \"","input(\"Name: \")","name = input(\"Name: \")"],
      answer: 3,
      why: "input waits for the answer. The assignment saves that answer under name.",
    },
    {
      type: "truefalse",
      question: "If you enter 7, input gives back the text \"7\".",
      answer: true,
      why: "input returns text. You can convert it later if you need a number.",
    },
    {
      type: "mcq",
      question: "What is the prompt in snack = input(\"Snack? \")?",
      options: ["snack","input","Snack?","The reply the person enters"],
      answer: 2,
      why: "The text passed to input is the prompt. It appears before the person replies.",
    },
    {
      type: "truefalse",
      question: "A plain print call waits for a reply from the person running the program.",
      answer: false,
      why: "print shows output. input is the function that waits for a reply.",
    },
  ],
};
