export interface ChapterNavItem {
  id: string;
  roman: string;
  label: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  repoName: string;
  badge: string;
  description: string;
  highlights: string[];
  stack: string[];
  repoUrl: string;
  liveUrl?: string;
  accentColor: string;
}

export interface SkillGroup {
  category: string;
  roman: string;
  subtitle: string;
  skills: string[];
}

export const CHAPTERS: ChapterNavItem[] = [
  { id: "identity", roman: "I", label: "Identity" },
  { id: "healthtech", roman: "II", label: "HealthTech AI" },
  { id: "ecotech", roman: "III", label: "EcoTech & Mobile" },
  { id: "legaltech", roman: "IV", label: "LegalTech & Web" },
  { id: "stack", roman: "V", label: "Tech Stack" },
  { id: "connect", roman: "VI", label: "Connect" },
];

export const PROFILE = {
  name: "Vinayak Shingare",
  editionTitle: "VINAYAK SHINGARE // PORTFOLIO",
  roleLine:
    "Vinayak Shingare — 3rd Year BCA @ MIT ACSC, Alandi, Pune | AI, Automation, Python, JavaScript, SQL & MERN Stack.",
  location: "Pune, Maharashtra",
  github: "https://github.com/vinayakshingare-ops",
  linkedin: "https://www.linkedin.com/in/vinayak-shingare-25b922339",
  flagshipApp: "https://visinoryvisioncareai.vercel.app/",
};

export const HEALTHTECH_PROJECTS: ProjectItem[] = [
  {
    id: "retinobolic",
    title: "Retinobolic",
    repoName: "retinobolic",
    badge: "Visionary6 SIH Flagship AI",
    description:
      "Visionary6 SIH AI/ML Module for 4-class Diabetic Retinopathy screening powered by PyTorch (EfficientNet, ResNet, MobileNet) with Grad-CAM visual explainability and clinical retinal triage.",
    highlights: [
      "4-class Diabetic Retinopathy severity screening (No DR, Mild, Moderate, Severe/Proliferative)",
      "Multi-backbone PyTorch ensemble: EfficientNet, ResNet & MobileNet",
      "Real-time Grad-CAM retinal lesion heatmaps for clinical explainability",
    ],
    stack: ["Python", "PyTorch", "Grad-CAM", "EfficientNet", "ResNet", "Medical AI"],
    liveUrl: "https://visinoryvisioncareai.vercel.app/",
    repoUrl: "https://github.com/vinayakshingare-ops/retinobolic",
    accentColor: "#0284c7",
  },
];

export const ECOTECH_PROJECT: ProjectItem = {
  id: "smartlca",
  title: "SmartLCA Mine",
  repoName: "smart-lca",
  badge: "EcoTech & Mobile",
  description:
    "Environmental intelligence platform combining satellite NDVI vegetation/mining monitoring, Gemini AI waste scanner, OpenStreetMap recycling hubs, and EcoCoins reward mechanics.",
  highlights: [
    "Satellite NDVI vegetation & mining footprint tracking",
    "Gemini AI camera waste classification scanner",
    "OpenStreetMap recycling hub locator & EcoCoins",
  ],
  stack: [
    "Flutter",
    "Dart",
    "Node.js",
    "Express",
    "Gemini AI",
    "OpenStreetMap",
  ],
  repoUrl: "https://github.com/vinayakshingare-ops/smart-lca",
  accentColor: "#fbbf24",
};

export const LEGALTECH_PROJECT: ProjectItem = {
  id: "contractai",
  title: "ContractAI",
  repoName: "Contrct_Analyser",
  badge: "LegalTech & Full-Stack",
  description:
    "Full-stack AI legal document analyzer built to flag lock-in clauses, hidden penalties, and student obligations with plain-English summaries.",
  highlights: [
    "Automated lock-in & hidden penalty detection",
    "Plain-English student obligation breakdown",
    "FastAPI AI pipeline backed by MongoDB & React",
  ],
  stack: ["Python", "FastAPI", "React", "MongoDB", "JavaScript"],
  repoUrl: "https://github.com/vinayakshingare-ops/Contrct_Analyser",
  accentColor: "#fb7185",
};

export const SKILL_GROUPS: SkillGroup[] = [
  {
    category: "Programming",
    roman: "01",
    subtitle: "Core Languages & Typed Systems",
    skills: ["Python", "JavaScript (ES6+)", "TypeScript", "Dart"],
  },
  {
    category: "Web & MERN Stack",
    roman: "02",
    subtitle: "Full-Stack Architecture & UI",
    skills: [
      "HTML5",
      "CSS3",
      "React",
      "Next.js",
      "Node.js",
      "Express.js",
      "MongoDB",
      "Tailwind CSS",
    ],
  },
  {
    category: "SQL & DBMS",
    roman: "03",
    subtitle: "Relational Modeling & ORMs",
    skills: ["MySQL", "PostgreSQL", "SQLite", "Prisma"],
  },
  {
    category: "AI, Mobile & Core CS",
    roman: "04",
    subtitle: "Deep Learning, Workflows & Foundations",
    skills: [
      "PyTorch",
      "FastAPI",
      "Gemini AI Workflows",
      "Flutter",
      "Computer Fundamentals",
      "Hardware & OS",
      "Git",
    ],
  },
];
