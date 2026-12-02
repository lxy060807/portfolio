import { useLanguage } from "./language";
import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import Scene from "./Scene";
import { Arrow, ease } from "./components";

export function FormStory() {
  const { t } = useLanguage();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end end"],
  });
  const [phase, setPhase] = useState(0),
    [expanded, setExpanded] = useState(false);
  const reduced = useReducedMotion();
  useMotionValueEvent(scrollYProgress, "change", (p) =>
    setPhase(p < 0.27 ? 0 : p < 0.7 ? 1 : 2),
  );
  const labels = [
    [t("ONE FORM.", "一种形态"), t("MANY POSSIBILITIES.", "多种可能"), t("A form is only the beginning.", "形态只是起点。")],
    [t("TAKE IT", "拆解"), t("APART.", "重看关系"), t("Change the relationship. Change the whole.", "改变部件的关系，也改变整体。")],
    [
      t("MAKE ROOM", "重新组合"),
      t("FOR THE UNEXPECTED.", "打开新的可能"),
      t("The same elements. An entirely new perspective.", "相同的部件，可以呈现全新的形态。"),
    ],
  ];
  return (
    <section
      className="form-story"
      ref={ref}
      aria-label={t("Interactive form deconstruction", "交互式形态拆解")}
    >
      <div className="form-sticky">
        <div className="container form-content">
          <div className="form-header mono">
            <span>{t("AN EXERCISE IN POSSIBILITIES", "立体形态实验")}</span>
            <span>{t("SCROLL TO DECONSTRUCT ↓", "向下滚动拆解形态 ↓")}</span>
          </div>
          <div className="form-copy">
            <AnimatePresence mode="wait">
              <motion.div
                key={phase}
                initial={{
                  y: reduced ? 0 : 26,
                  opacity: 0,
                  filter: reduced ? "none" : "blur(4px)",
                }}
                animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
                exit={{ y: reduced ? 0 : -26, opacity: 0 }}
                transition={{ duration: 0.45, ease }}
              >
                <span className="eyebrow">{t("FORM STUDY", "形态研究")} / 0{phase + 1}</span>
                <h2>
                  {labels[phase][0]}
                  <br />
                  <span>{labels[phase][1]}</span>
                </h2>
                <p>{labels[phase][2]}</p>
              </motion.div>
            </AnimatePresence>
            <button
              className="form-control"
              aria-pressed={expanded}
              onClick={() => setExpanded(!expanded)}
              data-cursor={t("SHIFT", "拆解")}
            >
              <span className="control-icon">{expanded ? "−" : "+"}</span>
              {expanded ? t("RELEASE FORM", "合回形态") : t("EXPLODE FORM", "拆解形态")}
              <Arrow size={17} />
            </button>
          </div>
          <div className="form-visual">
            <Scene study expanded={expanded} />
            <div className="form-reticle" />
            <span className="mono form-caption">
              {t("13 ELEMENTS / INFINITE ARRANGEMENTS", "13 个部件 / 多种组合")}
              <br />{t("A PROCEDURAL FORM EXPERIMENT", "程序生成形态实验")}
            </span>
          </div>
          <div className="form-timeline">
            {[t("ASSEMBLE", "组合"), t("DECONSTRUCT", "拆解"), t("REIMAGINE", "重构")].map((name, i) => (
              <div key={name} className={phase === i ? "current" : ""}>
                <span className="mono">
                  0{i + 1} / {name}
                </span>
                <i />
              </div>
            ))}
            <motion.div
              className="form-progress"
              style={{ scaleX: scrollYProgress }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export function MotionRibbon() {
  const { t } = useLanguage();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 80,
    damping: 30,
  });
  const smooth = useTransform(smoothProgress, [0, 1], ["0%", "-25%"]);
  const reduced = useReducedMotion();
  return (
    <div
      className="motion-ribbon"
      ref={ref}
      aria-label={t("Objects, people, possibilities", "物、人与可能性")}
    >
      <motion.div style={{ x: reduced ? 0 : smooth }} aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <span key={i}>
            {t("OBJECTS", "物")} <i>✳</i> {t("PEOPLE", "人")} <i>✳</i> {t("POSSIBILITIES", "可能性")} <i>✳</i>{" "}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

export function KineticTitle() {
  const { t } = useLanguage();
  const reduced = useReducedMotion();
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 900], [0, -100]);
  return (
    <motion.div
      className="hero-title interactive-title"
      style={{ y: reduced ? 0 : y }}
    >
      <h1
        aria-label={t("Designing beyond boundaries.", "设计不止于边界")}
        onPointerMove={(e) => {
          if (reduced || e.pointerType === "touch") return;
          e.currentTarget
            .querySelectorAll<HTMLElement>(".hero-letter")
            .forEach((letter) => {
              const r = letter.getBoundingClientRect();
              const d = Math.abs(e.clientX - r.left - r.width / 2);
              letter.style.setProperty(
                "--letter-lift",
                `${-Math.max(0, 1 - d / 110) * 17}px`,
              );
            });
        }}
        onPointerLeave={(e) =>
          e.currentTarget
            .querySelectorAll<HTMLElement>(".hero-letter")
            .forEach((letter) =>
              letter.style.setProperty("--letter-lift", "0px"),
            )
        }
        onPointerDown={(e) => {
          if (reduced) return;
          e.currentTarget
            .querySelectorAll<HTMLElement>(".hero-letter")
            .forEach((letter, i) =>
              letter.animate(
                [
                  { transform: "translateY(0)" },
                  { transform: "translateY(-12px)" },
                  { transform: "translateY(0)" },
                ],
                {
                  duration: 600,
                  delay: i * 14,
                  easing: "cubic-bezier(.22,1,.36,1)",
                },
              ),
            );
        }}
      >
        {[t("DESIGNING", "设计"), t("BEYOND", "不止于"), t("BOUNDARIES.", "边界")].map((line, i) => (
          <span
            className={`title-mask title-line-${i}`}
            key={line}
            aria-hidden="true"
          >
            <motion.span
              initial={{ y: "115%", rotate: 3 }}
              animate={{ y: 0, rotate: 0 }}
              transition={{
                duration: reduced ? 0.01 : 1.2,
                delay: reduced ? 0 : 1.25 + i * 0.12,
                ease,
              }}
            >
              {[...line].map((char, j) => (
                <span className="hero-letter" key={j}>
                  {char}
                </span>
              ))}
            </motion.span>
          </span>
        ))}
      </h1>
    </motion.div>
  );
}

export function ParticleField() {
  const { language, t } = useLanguage();
  const host = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef(false),
    burst = useRef(() => {});
  const [flow, setFlow] = useState(false);
  useEffect(() => {
    modeRef.current = flow;
  }, [flow]);
  useEffect(() => {
    const el = host.current!,
      c = canvas.current!,
      ctx = c.getContext("2d")!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)");
    let w = 0,
      h = 0,
      frame = 0,
      active = false,
      last = 0;
    const pointer = { x: -9999, y: -9999 };
    const sample = document.createElement("canvas");
    sample.width = 600;
    sample.height = 210;
    const s = sample.getContext("2d", { willReadFrequently: true })!;
    s.fillStyle = "#fff";
    s.font = language === "zh" ? '900 155px "Microsoft YaHei", sans-serif' : "900 165px Arial";
    s.textAlign = "center";
    s.fillText(language === "zh" ? "形态" : "FORM", 300, 162);
    const pixels = s.getImageData(0, 0, 600, 210).data;
    const dots: {
      x: number;
      y: number;
      vx: number;
      vy: number;
      tx: number;
      ty: number;
      seed: number;
    }[] = [];
    const gap = innerWidth < 768 ? 8 : 6;
    for (let y = 0; y < 210; y += gap)
      for (let x = 0; x < 600; x += gap)
        if (pixels[(y * 600 + x) * 4 + 3] > 100)
          dots.push({
            x: Math.random() * 600,
            y: Math.random() * 210,
            vx: 0,
            vy: 0,
            tx: x,
            ty: y,
            seed: Math.random(),
          });
    const resize = () => {
      const r = el.getBoundingClientRect();
      const oldW = w,
        oldH = h;
      w = r.width;
      h = r.height;
      const dpr = Math.min(devicePixelRatio, 1.5);
      c.width = w * dpr;
      c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (oldW)
        dots.forEach((p) => {
          p.x *= w / oldW;
          p.y *= h / oldH;
        });
    };
    const ro = new ResizeObserver(resize);
    ro.observe(el);
    resize();
    const io = new IntersectionObserver(([e]) => {
      active = e.isIntersecting;
    });
    io.observe(el);
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      pointer.x = e.clientX - r.left;
      pointer.y = e.clientY - r.top;
    };
    const leave = () => {
      pointer.x = -9999;
      pointer.y = -9999;
    };
    const release = (e: PointerEvent) => {
      if (e.pointerType === "touch") leave();
    };
    burst.current = () => {
      if (reduced.matches) return;
      dots.forEach((p) => {
        const a = Math.atan2(p.y - h / 2, p.x - w / 2);
        p.vx += Math.cos(a) * (8 + p.seed * 15);
        p.vy += Math.sin(a) * (8 + p.seed * 15);
      });
    };
    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      if (
        !active ||
        document.hidden ||
        time - last < (innerWidth < 768 ? 30 : 15)
      )
        return;
      last = time;
      ctx.clearRect(0, 0, w, h);
      const scale = Math.min((w - 35) / 600, 0.95);
      dots.forEach((p, i) => {
        const angle = (i / dots.length) * Math.PI * 2;
        const clock = reduced.matches ? 0 : time * 0.0002;
        const tx = modeRef.current
          ? w / 2 +
            Math.cos(angle * 3 + clock) *
              Math.sin(angle) *
              Math.min(w * 0.36, 210)
          : w / 2 + (p.tx - 300) * scale;
        const ty = modeRef.current
          ? h / 2 + Math.sin(angle * 2 + clock) * Math.min(h * 0.35, 100)
          : h / 2 + (p.ty - 105) * scale;
        if (reduced.matches) {
          p.x = tx;
          p.y = ty;
        } else {
          const dx = p.x - pointer.x,
            dy = p.y - pointer.y,
            d = Math.hypot(dx, dy),
            radius = innerWidth < 768 ? 72 : 95;
          if (d < radius && d > 0.1) {
            const force = (1 - d / radius) * 2.4;
            p.vx += (dx / d) * force;
            p.vy += (dy / d) * force;
          }
          p.vx = (p.vx + (tx - p.x) * 0.022) * 0.88;
          p.vy = (p.vy + (ty - p.y) * 0.022) * 0.88;
          p.x += p.vx;
          p.y += p.vy;
        }
        ctx.fillStyle = p.seed > 0.91 ? "#e46a45" : "#c6ccba";
        ctx.beginPath();
        ctx.arc(p.x, p.y, innerWidth < 768 ? 1.35 : 1.5, 0, Math.PI * 2);
        ctx.fill();
      });
    };
    frame = requestAnimationFrame(draw);
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", leave);
    el.addEventListener("pointerdown", move, { passive: true });
    el.addEventListener("pointerup", release);
    el.addEventListener("pointercancel", leave);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("pointerdown", move);
      el.removeEventListener("pointerup", release);
      el.removeEventListener("pointercancel", leave);
    };
  }, [language]);
  return (
    <article className="particle-experiment">
      <div className="experiment-top">
        <span>{t("00 / A FIELD OF POSSIBILITIES", "粒子字形实验")}</span>
        <span>{t("TOUCH · SCATTER · REFORM", "触碰 · 散开 · 重组")}</span>
      </div>
      <div
        ref={host}
        className="particle-stage"
        data-cursor={t("PUSH", "推动")}
        role="button"
        tabIndex={0}
        aria-label={t("Scatter particle typography by touching or pressing Enter", "触碰或按回车键，让字形粒子散开")}
        onPointerDown={() => burst.current()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            burst.current();
          }
        }}
      >
        <canvas ref={canvas} aria-hidden="true" />
        <span className="particle-corner mono">{t("MATTER IN MOTION.", "运动中的粒子")}</span>
      </div>
      <div className="particle-toolbar">
        <p>{t("Push it apart. Watch it find its way back.", "点击让粒子散开，观察它们如何回到原位。")}</p>
        <button
          onClick={() => setFlow(!flow)}
          aria-pressed={flow}
          className="particle-toggle"
        >
          {flow ? t("RETURN TO FORM", "恢复字形") : t("TURN INTO FLOW", "切换为流动形态")}
          <Arrow size={15} />
        </button>
      </div>
    </article>
  );
}
