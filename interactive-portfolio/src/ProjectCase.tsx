import type { MouseEvent } from "react";
import { motion } from "motion/react";
import { ease } from "./components";
import type { Project, ProjectImage } from "./data";
import { useLanguage } from "./language";

export function isPlainClick(event: MouseEvent<HTMLAnchorElement>) {
  return !(event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey);
}

function Gallery({ images, layout }: { images: ProjectImage[]; layout?: string }) {
  const { t } = useLanguage();
  return (
    <div className={"case-gallery" + (layout ? " case-gallery--" + layout : "")}>
      {images.map(({ src, caption }) => (
        <figure key={src}>
          <a className="case-image" href={src} target="_blank" rel="noopener" aria-label={caption + t(", view larger in a new tab", "，在新标签页查看大图")}>
            <img src={src} alt={caption} loading="lazy" decoding="async" />
          </a>
          <figcaption>{caption}</figcaption>
        </figure>
      ))}
    </div>
  );
}

export default function ProjectCase({
  project,
  next,
  onWork,
  onNavigate,
  reduced,
}: {
  project: Project;
  next: Project;
  onWork: () => void;
  onNavigate: (url: string) => void;
  reduced: boolean;
}) {
  const { t } = useLanguage();
  const nextUrl = "/project/" + next.id;
  return (
    <main className="project-page case-page">
      <article className="container">
        <a className="back-link" href="/#work" onClick={(event) => {
          if (!isPlainClick(event)) return;
          event.preventDefault();
          onWork();
        }}>{t("Back to projects", "返回作品目录")}</a>
        <div className="project-heading">
          <div>
            <p className="case-category">{project.category}</p>
            <h1>{project.title}</h1>
          </div>
        </div>
        <motion.div
          layoutId={"cover-" + project.id}
          transition={{ duration: reduced ? 0.01 : 0.85, ease }}
          className="detail-cover case-cover"
        >
          <img src={project.cover} alt={t(project.title + " project cover", project.title + "项目封面")} width={1440} height={1000} fetchPriority="high" />
        </motion.div>

        <div className="case-overview">
          <p className="case-summary">{project.summary}</p>
          <dl className="case-credits">
            <div><dt>{t("Role", "个人角色")}</dt><dd>{project.role}</dd></div>
            {project.team && <div><dt>{t("Team", "团队")}</dt><dd>{project.team}</dd></div>}
          </dl>
        </div>

        <nav className="case-contents" aria-label={t("Case study contents", "案例目录")}>
          {project.chapters.map((chapter, index) => (
            <a href={"#process-" + (index + 1)} key={index}>{chapter.title}</a>
          ))}
          <a href="#outcome">{t("Outcome", "设计成果")}</a>
        </nav>

        {project.chapters.map((chapter, index) => (
          <section className="case-chapter" id={"process-" + (index + 1)} key={index}>
            <div className="case-chapter-heading">
              <h2>{chapter.title}</h2>
              <p>{chapter.lead}</p>
            </div>
            <Gallery images={chapter.art} layout={chapter.layout} />
            <dl className="case-steps">
              {chapter.steps.map(({ label, value }) => (
                <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
              ))}
            </dl>
            <p className="case-source">{t("Source · ", "资料来源　")}{chapter.source}</p>
          </section>
        ))}

        <section className="case-chapter" id="outcome">
          <div className="case-chapter-heading">
            <h2>{t("Outcome", "设计成果")}</h2>
            <p>{project.outcome}</p>
          </div>
          <Gallery images={project.art} layout={project.layout} />
          {project.video && (
            <figure className="case-video">
              <video controls playsInline preload="none" poster={project.preview} aria-label={t("Blind Box Movie Picker interactive prototype demo", "盲盒选片 App 可交互原型演示")}>
                <source src={project.video} type="video/mp4" />
                <a href={project.video}>{t("Open demo video", "打开演示视频")}</a>
              </video>
              <figcaption>{t("Interactive prototype demo", "可交互原型演示")}</figcaption>
            </figure>
          )}
          <p className="case-source">{t("Source · ", "资料来源　")}{project.source}</p>
          {project.href && <a className="case-original" href={project.href} target="_blank" rel="noopener">{t("View original in Figma", "查看 Figma 原稿")}</a>}
        </section>

        <a className="next-project" href={nextUrl} onClick={(event) => {
          if (!isPlainClick(event)) return;
          event.preventDefault();
          onNavigate(nextUrl);
        }}>
          <span className="case-category">{t("Next project", "下一个项目")}</span>
          <span>{next.title}</span>
        </a>
      </article>
    </main>
  );
}
