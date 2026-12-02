import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  AnimatePresence,
  LayoutGroup,
  MotionConfig,
  motion,
  useReducedMotion,
  useScroll,
} from "motion/react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  X,
} from "lucide-react";
import Scene from "./Scene";
import Lab from "./Lab";
import { FormStory, KineticTitle, MotionRibbon, ParticleField } from "./Experiences";
import {
  Arrow,
  Cursor,
  ease,
  Loader,
  Magnetic,
  Reveal,
} from "./components";
import { englishProjects, projects as chineseProjects, type Project } from "./data";
import { LanguageProvider, LanguageSwitch, useLanguage } from "./language";
import ProjectCase, { isPlainClick } from "./ProjectCase";
import { PixelVeil, SignalText } from "./InterfaceEffects";
import "./styles.css";
import "./art-direction.css";
import "./project-cases.css";
import "./portfolio-ending.css";
import "./language.css";

const sections = [
  { id: "work", label: "WORK", chinese: "作品" },
  { id: "lab", label: "LAB", chinese: "实验" },
  { id: "about", label: "ABOUT", chinese: "关于" },
  { id: "contact", label: "SHARE", chinese: "分享" },
];

function scrollToSection(id: string, behavior: ScrollBehavior) {
  const section = document.getElementById(id);
  if (!section) return;
  const experiment = section.querySelector<HTMLDetailsElement>("details.website-lab");
  if (experiment) experiment.open = true;
  section.scrollIntoView({ behavior });
}

function App() {
  const { language, t } = useLanguage();
  const projects = language === "zh" ? chineseProjects : englishProjects;
  const [menu, setMenu] = useState(false);
  const [route, setRoute] = useState(location.pathname);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("home");
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const project = projects.find((p) => route.replace(/\/$/, "") === `/project/${p.id}`);
  const savedScroll = useRef(0);
  const navigate = (path: string) => {
    if (path.startsWith("/project")) savedScroll.current = scrollY;
    history.pushState({}, "", path);
    setRoute(location.pathname);
    setMenu(false);
    window.scrollTo({
      top: path === "/" ? savedScroll.current : 0,
      behavior: "instant",
    });
  };
  const go = (id: string) => {
    setMenu(false);
    if (project || route !== "/") {
      history.pushState({}, "", "/");
      setRoute("/");
    }
    setTimeout(() => scrollToSection(id, reduced ? "instant" : "smooth"), 80);
  };
  useEffect(() => {
    const pop = () => {
      setRoute(location.pathname);
      setMenu(false);
    };
    const scroll = () => setScrolled(scrollY > 30);
    window.addEventListener("popstate", pop);
    window.addEventListener("scroll", scroll, { passive: true });
    return () => {
      window.removeEventListener("popstate", pop);
      window.removeEventListener("scroll", scroll);
    };
  }, []);
  useEffect(() => {
    const scrollToHash = () => {
      const section = location.hash.slice(1);
      if (section) scrollToSection(section, "instant");
    };
    const frame = requestAnimationFrame(scrollToHash);
    window.addEventListener("hashchange", scrollToHash);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", scrollToHash);
    };
  }, [route]);
  useEffect(() => {
    document.title = project
      ? `${project.title} — LIANG.`
      : t("LIANG. — Interactive Portfolio", "梁效瑀｜设计作品集");
  }, [project, language]);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id);
        }),
      { rootMargin: "-20% 0px -55% 0px" },
    );
    document
      .querySelectorAll("main > section[id]")
      .forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [route]);
  useEffect(() => {
    const old = document.body.style.overflow;
    if (menu) document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = old;
      document.removeEventListener("keydown", key);
    };
  }, [menu]);
  useEffect(() => {
    if (!menu) return;
    const first = document.querySelector<HTMLButtonElement>(".menu-close");
    first?.focus();
    const trap = (e: KeyboardEvent) => {
      if (e.key !== "Tab") return;
      const nodes = Array.from(
        document.querySelectorAll<HTMLButtonElement>(".full-menu button"),
      );
      const first = nodes[0],
        last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", trap);
    return () => document.removeEventListener("keydown", trap);
  }, [menu]);
  return (
    <MotionConfig reducedMotion="user">
      <LayoutGroup>
        <Loader />
        <Cursor />
        <motion.div
          className="reading-progress"
          style={{ scaleX: scrollYProgress }}
        />
        <header className={`header ${scrolled ? "scrolled" : ""}`}>
          <a
            className="logo"
            href="/"
            onClick={(e) => {
              e.preventDefault();
              go("home");
            }}
          >
            LIANG<span>.</span>
          </a>
          <span className="header-note mono">
            {t("INDEPENDENT MIND.", "独立思考")}
            <br />
            {t("INTERCONNECTED DESIGN.", "连接不同设计领域")}
          </span>
          <nav aria-label={t("Main navigation", "主导航")}>
            {sections.map(({ id, label, chinese }) => (
              <a
                key={id}
                className={active === id ? "active" : ""}
                href={`/#${id}`}
                onClick={(e) => {
                  e.preventDefault();
                  go(id);
                }}
              >
                <SignalText text={t(label, chinese)} />
                <span>↗</span>
              </a>
            ))}
          </nav>
          <div className="header-actions">
            <LanguageSwitch />
            <button
              className="menu-toggle"
              aria-label={t("Open menu", "打开菜单")}
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              <span />
              <span />
            </button>
          </div>
        </header>
        <AnimatePresence>
          {menu && (
            <motion.div
              className="full-menu"
              role="dialog"
              aria-modal="true"
              aria-label={t("Navigation", "导航菜单")}
              initial={{ clipPath: "inset(0 0 100% 0)" }}
              animate={{ clipPath: "inset(0 0 0% 0)" }}
              exit={{ clipPath: "inset(0 0 100% 0)" }}
              transition={{ duration: 0.65, ease }}
            >
              <div className="menu-head">
                <span className="logo">LIANG.</span>
                <div className="menu-head-actions">
                  <LanguageSwitch />
                  <button
                    className="menu-close"
                    aria-label={t("Close menu", "关闭菜单")}
                    onClick={() => setMenu(false)}
                  >
                    <X />
                  </button>
                </div>
              </div>
              <div className="menu-links">
                {sections.map(({ id, label, chinese }, i) => (
                  <motion.button
                    initial={{ y: 80 }}
                    animate={{ y: 0 }}
                    transition={{ delay: i * 0.07, duration: 0.7, ease }}
                    key={id}
                    onClick={() => go(id)}
                  >
                    <small>0{i + 1}</small>
                    {t(label, chinese)}
                    <Arrow size={50} />
                  </motion.button>
                ))}
              </div>
              <div className="menu-footer mono">
                <span>{t("LIANG. INTERACTIVE PORTFOLIO", "梁效瑀设计作品集")}</span>
                <span>{t("OPEN TO POSSIBILITIES.", "探索设计的可能性")}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        {project ? (
          <ProjectCase
            key={project.id}
            project={project}
            next={projects[(projects.indexOf(project) + 1) % projects.length]}
            onWork={() => go("work")}
            onNavigate={navigate}
            reduced={Boolean(reduced)}
          />
        ) : route !== "/" ? (
          <main className="not-found container">
            <span className="eyebrow">{t("404 / PAGE NOT FOUND", "404 / 页面未找到")}</span>
            <h1>
              {t("Page not found.", "未找到页面。")}
            </h1>
            <button className="text-link" onClick={() => navigate("/")}>
              {t("BACK HOME", "返回首页")} <Arrow />
            </button>
          </main>
        ) : (
          <main>
            <section id="home" className="hero container">
              <div className="hero-top mono">
                <span>
                  <i className="orange-dot" /> {t("DESIGN PORTFOLIO", "设计作品集")}
                </span>
                <span>
                  <SignalText text={t("INDUSTRIAL DESIGN STUDENT", "产品设计学生")} />
                </span>
                <span className="hero-edition">
                  {t("VOL. 01 — AN OPEN EXPLORATION", "第一辑 · 设计探索")}
                </span>
              </div>
              <div className="hero-composition">
                <span className="hero-preface mono">
                  {t("AN INDEPENDENT EXPLORATION", "从形态和感受出发")}
                  <br />
                  {t("OF FORM, FEELING & FUNCTION.", "探索设计与功能")}
                </span>
                <KineticTitle />
                <motion.div
                  className="scene-wrap"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 1.5, delay: 1.4, ease }}
                >
                  <Scene />
                  <div className="hero-orbit" aria-hidden="true" />
                  <span className="sculpture-edition" aria-hidden="true">
                    01—∞
                  </span>
                  <div className="scene-axis">
                    <span>Y</span>
                    <i />
                    <span>X</span>
                  </div>
                  <span className="scene-label mono">
                    {t("FIG. 001", "图 001")}
                    <br />
                    {t("CONTINUOUS POSSIBILITIES", "连续形态探索")}
                  </span>
                  <span className="scene-coordinate mono">( X, Y, ∞ )</span>
                </motion.div>
              </div>
              <div className="hero-bottom">
                <div className="hero-intro">
                  <span className="tiny-index">↳</span>
                  <p>
                    {t("Exploring the relationship between objects, people and digital experiences.", "探索产品、人和数字体验之间的关系。")}
                  </p>
                </div>
                <div className="hero-disciplines mono">
                  {t("PRODUCT DESIGN / UI / UX", "产品设计 / 界面与体验")}
                  <br />
                  {t("INTERACTION / MOTION", "交互与动效")}
                </div>
                <button className="scroll-link" onClick={() => go("work")}>
                  <span className="mono">{t("SCROLL TO EXPLORE", "浏览作品")}</span>
                  <span className="circle">
                    <ArrowDown size={20} />
                  </span>
                </button>
              </div>
              <div className="hero-baseline mono">
                <span>{t("THINKING THROUGH MAKING.", "在实践中思考")}</span>
                <span>{t("↓ A WORK IN CONSTANT EVOLUTION", "↓ 持续演进的作品集")}</span>
              </div>
            </section>
            <FormStory />
            <MotionRibbon />
            <Works projects={projects} onOpen={(id) => navigate(`/project/${id}`)} />
            <PortfolioEnding onOpen={(id) => navigate("/project/" + id)} />
          </main>
        )}
        <footer className="footer container">
          <a
            className="logo"
            href="/"
            onClick={(e) => {
              e.preventDefault();
              go("home");
            }}
          >
            LIANG<span>.</span>
          </a>
          <span className="mono">© 梁效瑀</span>
          <button
            className="top-button"
            aria-label={t("Back to top", "回到顶部")}
            onClick={() =>
              window.scrollTo({
                top: 0,
                behavior: reduced ? "instant" : "smooth",
              })
            }
          >
            <ArrowUp size={17} />
          </button>
        </footer>
      </LayoutGroup>
    </MotionConfig>
  );
}

function PortfolioEnding({ onOpen }: { onOpen: (id: string) => void }) {
  const { t } = useLanguage();
  const [labLoaded, setLabLoaded] = useState(false);
  const [shareStatus, setShareStatus] = useState<"idle" | "copied" | "manual">("idle");
  const shareUrl = new URL("/#work", location.origin).href;
  const focus = [
    { id: "02", title: t("Industrial design", "工业设计"), project: t("VoyageNest", "途境·助力续能舱"), description: t("Family camping, carrying scenarios, form exploration and modeling.", "家庭露营、搬运情境、造型推演和建模迭代。") },
    { id: "07", title: t("Interaction design", "交互设计"), project: "CINIS", description: t("From setting a goal and completing tasks to stage results and returning after a break.", "从目标设定、任务执行到阶段结算与中断后回归。") },
    { id: "04", title: t("Visual design", "视觉设计"), project: t("CampusSphere", "校境 CampusSphere"), description: t("From functional meaning and icon sketches to states and interface use.", "从功能语义、图标草图到状态规范和界面应用。") },
  ];
  const projectLink = (target: string, name: string) => (
    <a href={"/project/" + target} onClick={(event) => {
      if (!isPlainClick(event)) return;
      event.preventDefault();
      onOpen(target);
    }}>{name}</a>
  );
  const copyPortfolio = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setShareStatus("copied");
    } catch {
      setShareStatus("manual");
    }
  };
  return (
    <>
      <section className="statement portfolio-statement container">
        <span className="eyebrow">{t("Design observations", "设计观察")}</span>
        <Reveal>
          <h2>{t("Design starts with a specific question.", "设计从具体的问题开始。")}</h2>
        </Reveal>
        <p>{t("Where do people hesitate when picking a film? How can Yunnan dialects become part of a board game? What makes a neck massager fit a desk-work routine?", "选片时，用户在哪一步犹豫？云南方言怎样进入一局桌游？久坐办公时，什么样的按摩仪更适合日常使用？")}</p>
        <div className="portfolio-statement-links">
          {projectLink("01", t("Blind Box Movie Picker", "盲盒选片 App"))}
          {projectLink("03", t("Peacock Legends", "孔雀神迹桌游"))}
          {projectLink("05", t("Neck Massager Research", "颈部按摩仪调研"))}
        </div>
      </section>
      <section id="lab" className="portfolio-lab">
        <div className="container">
          <div className="portfolio-lab-intro">
            <h2>{t("Site interaction studies", "站点交互实验")}</h2>
            <div>
              <p>{t("Tap the particles and see how they find their way back. Compare how the movie reveal and CINIS check-in acknowledge an action.", "点一下粒子，观察它散开后如何回到原位。也可以看看开盒和打卡这些实际操作，在项目里是怎样反馈的。")}</p>
              <div className="portfolio-statement-links">
                {projectLink("01#outcome", t("Movie picker reveal", "盲盒选片的开盒反馈"))}
                {projectLink("07#process-1", t("CINIS check-in feedback", "CINIS 的打卡反馈"))}
              </div>
            </div>
          </div>
          <ParticleField />
          <details className="website-lab" onToggle={(event) => {
            if (event.currentTarget.open) setLabLoaded(true);
          }}>
            <summary>
              <span><strong>{t("More interaction studies", "其他交互实验")}</strong><span>{t("Drag, tilt and kinetic type", "拖拽、倾斜和动态排版")}</span></span>
              <span className="lab-toggle-label"><span>{t("Expand", "展开")}</span><span>{t("Collapse", "收起")}</span></span>
            </summary>
            {labLoaded && <Lab />}
          </details>
        </div>
      </section>
      <section id="about" className="portfolio-about container">
        <div className="section-top"><span>{t("About", "关于")}</span></div>
        <div className="portfolio-about-grid">
          <div>
            <h2>{t("Liang Xiaoyu", "梁效瑀")}</h2>
            <p className="portfolio-about-role">{t("Product design student", "产品设计学生")}</p>
          </div>
          <div className="portfolio-about-body">
            <p className="portfolio-about-lead">{t("I work across physical products, interactive prototypes and visual systems. This portfolio follows the path from observed situations and competing ideas to design outcomes.", "我的作品涉及实体产品、交互原型和视觉系统。作品集记录了从观察使用场景、比较方案到表达设计成果的过程。")}</p>
            <ul className="portfolio-focus">
              {focus.map((item) => (
                <li key={item.id}>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  {projectLink(item.id, item.project)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <section id="contact" className="contact-section portfolio-share">
        <div className="container">
          <div className="section-top"><span>{t("Share the work", "作品交流")}</span></div>
          <div className="portfolio-share-grid">
            <h2>{t("Share this portfolio.", "分享这份作品集。")}</h2>
            <div>
              <p>{t("Share a link directly to the projects with classmates, teachers or fellow designers.", "把可直接打开的作品目录发给同学、老师或想交流设计的人。")}</p>
              <button type="button" onClick={copyPortfolio}>{t("Copy portfolio link", "复制作品集链接")}</button>
              <p className="share-status" role="status">
                {shareStatus === "copied" ? t("Link copied.", "链接已复制。") : shareStatus === "manual" ? t("Copy the link below.", "可手动复制下方链接。") : ""}
              </p>
              {shareStatus === "manual" && <input readOnly value={shareUrl} aria-label={t("Portfolio link", "作品集链接")} onFocus={(event) => event.currentTarget.select()} />}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function Works({ onOpen, projects }: { onOpen: (id: string) => void; projects: Project[] }) {
  const { t } = useLanguage();
  const rail = useRef<HTMLDivElement>(null);
  const [{ index, atEnd }, setPosition] = useState({ index: 0, atEnd: false });
  const reduced = useReducedMotion();
  const updatePosition = () => {
    const element = rail.current;
    const card = element?.firstElementChild;
    if (!element || !card) return;
    const gap = Number.parseFloat(getComputedStyle(element).columnGap) || 0;
    const last = element.scrollLeft + element.clientWidth >= element.scrollWidth - 3;
    const current = Math.round(element.scrollLeft / (card.clientWidth + gap));
    setPosition({ index: last ? projects.length - 1 : current, atEnd: last });
  };
  useEffect(() => {
    if (!rail.current) return;
    const observer = new ResizeObserver(updatePosition);
    observer.observe(rail.current);
    return () => observer.disconnect();
  }, []);
  const step = (direction: number) => {
    const element = rail.current;
    const card = element?.firstElementChild;
    if (!element || !card) return;
    const gap = Number.parseFloat(getComputedStyle(element).columnGap) || 0;
    element.scrollBy({
      left: direction * (card.clientWidth + gap),
      behavior: reduced ? "instant" : "smooth",
    });
  };
  return (
    <section id="work" className="works-section">
      <div className="container">
        <div className="section-top">
          <span className="eyebrow">{t("01 / SELECTED WORK", "01 / 精选作品")}</span>
          <span className="mono">{t("Product · Interaction · Visual design", "产品设计 · 交互设计 · 视觉设计")}</span>
        </div>
        <div className="work-heading">
          <Reveal>
            <h2>
              {t("Selected ", "精选")}<span>{t("work.", "作品")}</span>
            </h2>
          </Reveal>
          <div className="work-description">
            <p>{t("Sketches, interactive prototypes, product form and structure.", "从手绘方案与交互原型，到产品造型、结构与设计成果。")}</p>
          </div>
          <div className="rail-buttons">
            <button
              aria-label={t("Previous project", "上一个项目")}
              disabled={index === 0}
              onClick={() => step(-1)}
            >
              <ArrowLeft size={20} />
            </button>
            <button
              aria-label={t("Next project", "下一个项目")}
              disabled={atEnd}
              onClick={() => step(1)}
            >
              <ArrowRight size={20} />
            </button>
          </div>
        </div>
      </div>
      <div
        className="project-rail"
        ref={rail}
        onScroll={updatePosition}
      >
        {projects.map((p, i) => (
          <motion.article
            className="project-card"
            key={p.id}
            initial={reduced ? false : { y: 70, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.8, delay: i * 0.08, ease }}
          >
            <a
              className="project-open"
              data-cursor="VIEW"
              href={`/project/${p.id}`}
              aria-label={t("View " + p.title, "查看" + p.title)}
              onClick={(event) => {
                if (!isPlainClick(event)) return;
                event.preventDefault();
                onOpen(p.id);
              }}
              onPointerMove={(e) => {
                if (reduced || e.pointerType === "touch") return;
                const r = e.currentTarget.getBoundingClientRect();
                e.currentTarget.style.setProperty(
                  "--mx",
                  `${(e.clientX - r.left - r.width / 2) * 0.035}px`,
                );
                e.currentTarget.style.setProperty(
                  "--my",
                  `${(e.clientY - r.top - r.height / 2) * 0.035}px`,
                );
              }}
              onPointerLeave={(e) => {
                e.currentTarget.style.setProperty("--mx", "0px");
                e.currentTarget.style.setProperty("--my", "0px");
              }}
            >
              <motion.div className="project-cover" layoutId={`cover-${p.id}`}>
                <img
                  className="project-card-image"
                  src={p.preview}
                  srcSet={`${p.preview} 760w, ${p.cover} 1440w`}
                  sizes="(max-width: 680px) 84vw, 47vw"
                  width={1440}
                  height={1000}
                  loading="lazy"
                  decoding="async"
                  alt=""
                />
                <PixelVeil />
                <span className="view-project">{t("View project", "查看项目")}</span>
              </motion.div>
              <div className="project-info">
                <span className="project-number">/{p.id}</span>
                <div>
                  <h3>{p.title}</h3>
                  <span className="mono">{p.category}</span>
                </div>
                <span className="project-arrow">
                  <Arrow size={25} />
                </span>
              </div>
            </a>
          </motion.article>
        ))}
      </div>
      <div className="container rail-footer mono">
        <span>{t("Scroll or swipe to browse", "横向滑动浏览作品")}</span>
        <span aria-label={t(`Project ${index + 1} of ${projects.length}`, `第 ${index + 1} 个，共 ${projects.length} 个作品`)}>
          {String(index + 1).padStart(2, "0")}{" "}
          <span className="muted">/ {String(projects.length).padStart(2, "0")}</span>
        </span>
      </div>
    </section>
  );
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <LanguageProvider><App /></LanguageProvider>
  </React.StrictMode>,
);
