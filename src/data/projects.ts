// Portfolio entries. Titles and descriptions live in messages/*.json under work.projects.<id>.
export const projects = [
  { id: "gallery", repo: "3D-Gallery", tech: ["HTML", "CSS", "JavaScript"], tone: "violet" },
  { id: "tictactoe", repo: "Tic-Tac-Toe-with-Ai", tech: ["JavaScript", "AI"], tone: "pom" },
  { id: "quiz", repo: "Quiz-app", tech: ["JavaScript"], tone: "teal" },
  { id: "sneakers", repo: "sneakers", tech: ["HTML", "CSS", "JavaScript"], tone: "saffron" },
  { id: "snake", repo: "Snake", tech: ["JavaScript", "Canvas"], tone: "teal" },
  { id: "color", repo: "Guess-The-Color", tech: ["JavaScript"], tone: "violet" },
] as const;

export const skills = [
  "HTML",
  "CSS",
  "JavaScript",
  "TypeScript",
  "React",
  "Next.js",
  "Tailwind CSS",
  "Node.js",
  "Python",
  "Telegram Bot API",
  "OpenAI / Claude API",
  "Figma",
  "Git",
];
