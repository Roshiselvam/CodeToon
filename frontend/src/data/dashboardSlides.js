import React from "react";

const demos = {
  editor: React.lazy(() => import("../components/demos/DemoCodeEditor.jsx")),
  explainer: React.lazy(() => import("../components/demos/DemoExplainer.jsx")),
  movie: React.lazy(() => import("../components/demos/DemoMovie3D.jsx")),
  learn: React.lazy(() => import("../components/demos/DemoLearning.jsx")),
  algo: React.lazy(() => import("../components/demos/DemoAlgo.jsx")),
};

export const dashboardSlides = [
  { id: "code-editor", title: "Code Editor", tagline: "Write code and run it right in your browser.", points: ["Python, JavaScript, C, C++ and Java", "Type input and see output", "Autosave keeps your code safe"], page: "editor", color: "#ffb02e", duration: 10, Demo: demos.editor },
  { id: "ai-explainer", title: "AI Code Explainer", tagline: "Understand every line in simple words.", points: ["Explains line by line", "Easy English and Tamil", "Ask your own questions about the code"], page: "explainer", color: "#3dd6a3", duration: 10, Demo: demos.explainer },
  { id: "movie-3d", title: "3D Movie", tagline: "Watch your code play like a cartoon movie.", points: ["Characters carry values", "Loops and if/else come alive", "Tamil and English voice"], page: "movie", color: "#4cc9f0", duration: 15, Demo: demos.movie },
  { id: "learning-center", title: "Learning Center", tagline: "Learn step by step, then test yourself.", points: ["Simple lessons for 7 courses", "A quiz at the end of every lesson", "Next lesson in one click"], page: "learn", color: "#c77dff", duration: 10, Demo: demos.learn },
  { id: "algo-visualizer", title: "Algorithm Visualizer", tagline: "See sorting and searching happen.", points: ["Bars move step by step", "Guided explanations with voice", "Play, pause and step back"], page: "algo", color: "#ffd23f", duration: 10, Demo: demos.algo },
];

export default dashboardSlides;
