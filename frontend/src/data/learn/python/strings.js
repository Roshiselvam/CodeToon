export default {
  id: "strings",
  title: "Strings",
  summary: "Read letters from text and join pieces of text.",
  sections: [
    {
      type: "text",
      heading: "Find a letter by its position",
      body: "Think of letters sitting in numbered lockers. For a Python string, the first locker is numbered 0. Use square brackets with a position to read one character. len counts the characters, including spaces. Use + to join two strings.",
    },
    {
      type: "code",
      language: "python",
      code: "plant = \"fern\"\nprint(plant[0])\nprint(len(plant))\nprint(\"Plant: \" + plant)",
      output: "f\n4\nPlant: fern\n",
      explain: [
        "Line 1. Store the text fern.",
        "Line 2. Read the character in position 0 and show f.",
        "Line 3. Count the four characters and show 4.",
        "Line 4. Join the label to fern and show the result.",
      ],
    },
    {
      type: "note",
      body: "When you join two strings, Python adds no spaces for you. Include a space in one of the strings if you need one.",
    },
    {
      type: "mistake",
      wrong: "plant = \"fern\"\nprint(plant[1])",
      right: "plant = \"fern\"\nprint(plant[0])",
      why: "Position 1 holds e. Use position 0 to get the first character, f.",
    },
  ],
  keyPoints: [
    "A string holds text.",
    "The first character has index 0.",
    "len counts characters and + joins strings.",
  ],
  quiz: [
    {
      type: "output",
      question: "What will this code print?",
      code: "word = \"moss\"\nprint(word[1])\nprint(len(word))",
      options: ["m\n4\n","o\n4\n","o\n3\n","s\n4\n"],
      answer: 1,
      why: "Position 1 is the second character. len counts all four characters.",
    },
    {
      type: "mcq",
      question: "Which expression joins two pieces of text to make the words red kite?",
      options: ["\"red\" + \"kite\"","\"red \" + \"kite\"","len(\"red kite\")","\"red kite\"[0]"],
      answer: 1,
      why: "The first piece ends with a space. Joining the pieces keeps that space.",
    },
    {
      type: "truefalse",
      question: "len counts spaces inside a string.",
      answer: true,
      why: "A space is a character, so it is counted.",
    },
    {
      type: "mcq",
      question: "What do the square brackets do in plant[0]?",
      options: ["Count the characters.","Join two strings.","Choose one character by position.","Put a space before the text."],
      answer: 2,
      why: "The number inside the brackets tells Python which character to read.",
    },
    {
      type: "truefalse",
      question: "Index 1 is the index of the first character.",
      answer: false,
      why: "Python counts string positions starting at zero.",
    },
  ],
};
