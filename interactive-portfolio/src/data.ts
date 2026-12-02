import cases from "./project-cases.json";
import { englishProject } from "./project-english";

export type ProjectImage = { src: string; caption: string };

type Chapter = {
  title: string;
  lead: string;
  art: ProjectImage[];
  steps: { label: string; value: string }[];
  source: string;
  layout?: string;
};

export type Project = {
  id: string;
  title: string;
  category: string;
  summary: string;
  role: string;
  team?: string;
  cover: string;
  preview: string;
  chapters: Chapter[];
  outcome: string;
  art: ProjectImage[];
  layout?: string;
  source: string;
  href?: string;
  video?: string;
};

const mediaBase = (import.meta.env.VITE_PROJECT_ASSET_BASE || "https://liang-interactive-portfolio.aerialwombat2.chatgpt.site/projects").replace(/\/+$/, "");
const asset = (path: string) => mediaBase + "/" + path.slice(path.lastIndexOf("/") + 1);
const media = (images: ProjectImage[]) => images.map((image) => ({ ...image, src: asset(image.src) }));

export const projects: Project[] = cases.map((project) => ({
  ...project,
  cover: asset(project.cover),
  preview: asset(project.preview),
  art: media(project.art),
  video: project.video ? asset(project.video) : undefined,
  chapters: project.chapters.map((chapter) => ({ ...chapter, art: media(chapter.art) })),
}));
export const englishProjects = projects.map(englishProject);
