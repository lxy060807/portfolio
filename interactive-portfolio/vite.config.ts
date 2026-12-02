import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import projects from "./src/project-cases.json";

const htmlText = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

export default defineConfig({
  plugins: [
    react(),
    {
      name: "project-page-entries",
      apply: "build",
      async writeBundle({ dir = "dist" }) {
        const index = await readFile(join(dir, "index.html"), "utf8");
        await Promise.all(projects.map(async ({ id, title, summary }) => {
          const directory = join(dir, "project", id);
          await mkdir(directory, { recursive: true });
          const page = index
            .replace("<html lang=\"en\">", "<html lang=\"zh-CN\">")
            .replace(/<title>.*?<\/title>/, () => "<title>" + htmlText(title) + " — LIANG.</title>")
            .replace(/(name="description"\s+content=")[^"]*/, (_, prefix) => prefix + htmlText(summary));
          await writeFile(join(directory, "index.html"), page);
        }));
      },
    },
  ],
  build: {
    rollupOptions: {
      output: { manualChunks: { three: ["three"], motion: ["motion/react"] } },
    },
  },
});
