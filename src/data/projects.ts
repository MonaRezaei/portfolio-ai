// Portfolio entries. Titles and descriptions live in messages/*.json under work.projects.<id>.
//
// repo: GitHub repo name. The live demo is GitHub Pages: https://monarezaei.github.io/<repo>/
// image: Unsplash photo id (images.unsplash.com/<id>), stand-in until real screenshots exist.
// bento: placement in the 3x3 desktop grid (columns are mirrored in RTL):
//
//   gallery   quiz       chronometer
//   gallery   tictactoe  chronometer
//   color     tictactoe  snake
export const projects = [
  {
    id: "gallery",
    repo: "3D-Gallery",
    tech: ["HTML", "CSS", "JavaScript"],
    image: "photo-1554907984-15263bfd63bd",
    bento: "lg:col-start-1 lg:col-end-2 lg:row-start-1 lg:row-end-3",
  },
  {
    id: "quiz",
    repo: "Quiz-app",
    tech: ["JavaScript"],
    image: "photo-1606326608606-aa0b62935f2b",
    bento: "lg:col-start-2 lg:col-end-3 lg:row-start-1 lg:row-end-2",
  },
  {
    id: "chronometer",
    repo: "chronometer",
    tech: ["HTML", "CSS", "JavaScript"],
    image: "photo-1508962914676-134849a727f0",
    bento: "lg:col-start-3 lg:col-end-4 lg:row-start-1 lg:row-end-3",
  },
  {
    id: "tictactoe",
    repo: "Tic-Tac-Toe-with-Ai",
    tech: ["JavaScript", "AI"],
    image: "photo-1620712943543-bcc4688e7485",
    bento: "lg:col-start-2 lg:col-end-3 lg:row-start-2 lg:row-end-4",
  },
  {
    id: "color",
    repo: "Guess-The-Color",
    tech: ["JavaScript"],
    image: "photo-1525909002-1b05e0c869d8",
    bento: "lg:col-start-1 lg:col-end-2 lg:row-start-3 lg:row-end-4",
  },
  {
    id: "snake",
    repo: "Snake",
    tech: ["JavaScript", "Canvas"],
    image: "photo-1550745165-9bc0b252726f",
    bento: "lg:col-start-3 lg:col-end-4 lg:row-start-3 lg:row-end-4",
  },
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
