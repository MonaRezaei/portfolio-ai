// Skills, taken from the previous portfolio (Desktop/mona-portfolio.html).

/** Years of experience per skill; drives the bar lengths (MAX_YEARS = full bar). */
export const skillYears = [
  { name: "HTML", years: 9 },
  { name: "CSS", years: 9 },
  { name: "JavaScript", years: 3 },
  { name: "Git", years: 3 },
  { name: "React", years: 2 },
  { name: "TypeScript", years: 2 },
  { name: "Tailwind CSS", years: 2 },
  { name: "AI", years: 1 },
] as const;

export const MAX_YEARS = 9;

/** Tags on the rotating sphere. */
export const sphereTags = [
  "HTML",
  "CSS",
  "JavaScript",
  "React",
  "TypeScript",
  "Tailwind",
  "Git",
  "Bootstrap",
  "Photoshop",
  "Illustrator",
  "UI Design",
  "Responsive",
  "Framer Motion",
  "REST API",
  "Vite",
  "GitHub",
  "JSX",
  "AI",
];

/** Main skills, shown in the accent color on the sphere. */
export const hotTags = new Set(["React", "JavaScript", "Tailwind"]);
