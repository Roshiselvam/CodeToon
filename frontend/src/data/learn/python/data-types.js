export default {
  id: "data-types",
  title: "Data Types",
  summary: "Tell whole numbers, decimals, text, and true-or-false values apart.",
  sections: [
    {
      type: "text",
      heading: "Four kinds of values",
      body: "A scoreboard keeps different kinds of information. It can show a team name, a point count, and whether the game is over. Python calls these kinds types. An int is a whole number, a float can show a decimal, a str is text, and a bool is True or False.",
    },
    {
      type: "code",
      language: "python",
      code: "points = 7\nlap_time = 8.5\nteam = \"Owls\"\nfinished = False\nprint(points, lap_time, team, finished)",
      output: "7 8.5 Owls False\n",
      explain: [
        "Line 1. Store the whole number 7, an int.",
        "Line 2. Store 8.5, a float.",
        "Line 3. Store the team name in quotes, a str.",
        "Line 4. Store False, a bool.",
        "Line 5. Display the four values with a space between each pair of values.",
      ],
    },
    {
      type: "note",
      body: "Python spells the Boolean values True and False with capital letters. Quotes turn either word into text.",
    },
    {
      type: "mistake",
      wrong: "print(\"4\" + \"2\")",
      right: "print(4 + 2)",
      why: "Quoted digits are text. Adding two strings joins their characters, while adding two numbers gives their sum.",
    },
  ],
  keyPoints: [
    "int is for whole numbers and float can hold decimals.",
    "A str holds text, even when the text looks like a number.",
    "A bool holds True or False.",
  ],
  quiz: [
    {
      type: "output",
      question: "What will this code print?",
      code: "print(\"6\" + \"2\")",
      options: ["8\n","6 2\n","62\n","\"62\"\n"],
      answer: 2,
      why: "The quoted digits are strings. Adding them joins the two characters.",
    },
    {
      type: "mcq",
      question: "Which type fits a point count of 14 written without quotes?",
      options: ["str","float","bool","int"],
      answer: 3,
      why: "14 is a whole number written without a decimal point or quotes.",
    },
    {
      type: "truefalse",
      question: "The value \"False\" has the same type as False.",
      answer: false,
      why: "Quotes make the first value a string. The unquoted False is a bool.",
    },
    {
      type: "mcq",
      question: "Which value uses the float type?",
      options: ["12","12.5","\"12.5\"","True"],
      answer: 1,
      why: "12.5 is a number written with a decimal point. Quoted 12.5 would be text.",
    },
    {
      type: "truefalse",
      question: "True and False are both Boolean values.",
      answer: true,
      why: "A bool has these two possible values.",
    },
  ],
};
