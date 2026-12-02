import { useLanguage } from "./language";
import { useRef, useState } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  useReducedMotion,
  useScroll,
} from "motion/react";
import { Arrow, Magnetic } from "./components";
import Playground from "./Playground";
import { MagneticLines } from "./InterfaceEffects";

function Tilt() {
  const { t } = useLanguage();
  const x = useMotionValue(0),
    y = useMotionValue(0);
  const rx = useSpring(x, { stiffness: 140, damping: 18 }),
    ry = useSpring(y, { stiffness: 140, damping: 18 });
  const reduced = useReducedMotion();
  return (
    <div
      className="tilt-stage"
      data-cursor={t("TILT", "倾斜")}
      tabIndex={0}
      aria-label={t("3D tilt card. Move pointer or use arrow keys to tilt.", "三维倾斜卡片。移动指针或按方向键使卡片倾斜。")}
      onKeyDown={(e) => {
        if (e.key.startsWith("Arrow")) {
          e.preventDefault();
          x.set(e.key === "ArrowUp" ? 15 : e.key === "ArrowDown" ? -15 : 0);
          y.set(e.key === "ArrowLeft" ? -15 : e.key === "ArrowRight" ? 15 : 0);
        }
      }}
      onBlur={() => {
        x.set(0);
        y.set(0);
      }}
      onPointerMove={(e) => {
        if (reduced) return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set((-(e.clientY - r.top - r.height / 2) / r.height) * 30);
        y.set(((e.clientX - r.left - r.width / 2) / r.width) * 30);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      <motion.div className="tilt-card" style={{ rotateX: rx, rotateY: ry }}>
        <span className="mono">{t("LIANG. / EXPERIMENT 02", "LIANG. / 实验 02")}</span>
        <div className="tilt-symbol">✳</div>
        <div className="tilt-bottom">
          <span>
            {t("Another", "换个角度")}
            <br />
            {t("perspective.", "看形态。")}
          </span>
          <Arrow size={25} />
        </div>
      </motion.div>
    </div>
  );
}
function Liquid() {
  const { t } = useLanguage();
  const bounds = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0),
    y = useMotionValue(0);
  const [drag, setDrag] = useState(false);
  const skew = useTransform(x, [-100, 100], [-12, 12]);
  const rotate = useTransform(x, [-100, 100], [-18, 18]);
  return (
    <div ref={bounds} className="liquid-stage">
      <div className="liquid-outline" />
      <motion.button
        aria-label={t("Drag liquid shape; arrow keys move it, Escape resets", "拖动液态形体。方向键移动，Escape 重置。")}
        className="liquid-blob"
        data-cursor={t("DRAG", "拖动")}
        drag
        dragConstraints={bounds}
        dragElastic={0.2}
        dragMomentum={false}
        style={{ x, y, skewX: skew, rotate }}
        animate={{
          borderRadius: drag
            ? "36% 64% 45% 55% / 52% 34% 66% 48%"
            : "48% 52% 52% 48% / 44% 45% 55% 56%",
          scaleX: drag ? 1.1 : 1,
          scaleY: drag ? 0.9 : 1,
        }}
        onDragStart={() => setDrag(true)}
        onDragEnd={() => setDrag(false)}
        onKeyDown={(e) => {
          if (e.key.startsWith("Arrow")) {
            e.preventDefault();
            if (e.key === "ArrowRight") x.set(Math.min(x.get() + 15, 80));
            if (e.key === "ArrowLeft") x.set(Math.max(x.get() - 15, -80));
            if (e.key === "ArrowDown") y.set(Math.min(y.get() + 15, 45));
            if (e.key === "ArrowUp") y.set(Math.max(y.get() - 15, -45));
          }
          if (e.key === "Escape") {
            x.set(0);
            y.set(0);
          }
        }}
      >
        <span>
          {t("move me", "拖动我")}
          <Arrow size={18} />
        </span>
      </motion.button>
    </div>
  );
}
function Kinetic() {
  const { t } = useLanguage();
  const host = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: host,
    offset: ["start end", "end start"],
  });
  const scrollShift = useTransform(scrollYProgress, [0, 1], [18, -18]);
  const x = useMotionValue(0);
  const spring = useSpring(x, { stiffness: 110, damping: 20 });
  const reverse = useTransform(spring, (v) => -v);
  const reduced = useReducedMotion();
  return (
    <div
      ref={host}
      className="kinetic-stage"
      tabIndex={0}
      aria-label={t("Kinetic typography. Move pointer or use arrow keys.", "动态字体。移动指针或按方向键。")}
      data-cursor={t("PLAY", "试一试")}
      onPointerMove={(e) => {
        if (reduced) return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * 0.18);
      }}
      onPointerLeave={() => x.set(0)}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          x.set(e.key === "ArrowLeft" ? -25 : 25);
        }
      }}
      onBlur={() => x.set(0)}
    >
      <motion.div style={{ x: spring, y: reduced ? 0 : scrollShift }}>
        {t("MAKE IT", "让字形")}
      </motion.div>
      <motion.div
        className="outline-type"
        style={{ x: reverse, y: reduced ? 0 : scrollShift }}
      >
        {t("MOVE.", "动起来。")}
      </motion.div>
      <span className="mono">{t("TYPE IS A MATERIAL, TOO.", "文字也是一种材料。")}</span>
    </div>
  );
}
function Distortion() {
  const { t } = useLanguage();
  const ref = useRef<HTMLButtonElement>(null);
  return (
    <button
      className="distort-stage"
      ref={ref}
      data-cursor={t("BEND", "弯曲")}
      aria-label={t("Hover or touch to distort the line field", "悬停或触碰，使线条弯折")}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty(
          "--bend",
          `${((e.clientX - r.left) / r.width) * 100}%`,
        );
      }}
      onPointerDown={(e) => e.currentTarget.classList.add("bending")}
      onPointerUp={(e) => e.currentTarget.classList.remove("bending")}
      onPointerLeave={(e) => e.currentTarget.classList.remove("bending")}
    >
      <div className="distort-lines">
        {Array.from({ length: 21 }, (_, i) => (
          <i key={i} style={{ "--i": i } as React.CSSProperties} />
        ))}
      </div>
      <span className="distort-label">
        {t("NOTHING", "线条")}
        <br />
        {t("IS STATIC.", "从不静止。")}
      </span>
    </button>
  );
}
export default function Lab() {
  const { t } = useLanguage();
  const [pulse, setPulse] = useState(false);
  const constraints = useRef<HTMLDivElement>(null);
  return (
    <div className="lab-section">
      <div className="container">
        <MagneticLines />
        <Playground />
        <div className="lab-grid">
          <article className="experiment">
            <div className="experiment-top">
              <span>{t("01 / MAGNETIC FIELD", "01 / 磁力反馈")}</span>
              <span>{t("HOVER + PRESS", "悬停并点击")}</span>
            </div>
            <div className="magnet-stage">
              <motion.div
                className="magnet-ring"
                animate={{
                  scale: pulse ? [1, 1.4, 1] : 1,
                  opacity: pulse ? [0.4, 1, 0.4] : 0.4,
                }}
                transition={{ duration: 0.6 }}
              />
              <Magnetic
                className="lab-magnet"
                label={t("Activate magnetic pulse", "触发磁力反馈")}
                onClick={() => {
                  setPulse(false);
                  requestAnimationFrame(() => setPulse(true));
                }}
              >
                {t("GET CLOSER", "触发磁力")}
                <Arrow />
              </Magnetic>
            </div>
            <p>{t("A small attraction. A natural return.", "靠近时吸附，离开后复位。")}</p>
          </article>
          <article className="experiment">
            <div className="experiment-top">
              <span>{t("02 / NEW PERSPECTIVES", "02 / 视角变化")}</span>
              <span>{t("MOVE TO TILT", "移动指针使其倾斜")}</span>
            </div>
            <Tilt />
            <p>{t("Depth changes the way we see.", "转动观察角度，体会纵深变化。")}</p>
          </article>
          <article className="experiment">
            <div className="experiment-top">
              <span>{t("03 / SOFT MATTER", "03 / 柔性形变")}</span>
              <span>{t("DRAG TO DEFORM", "拖拽改变形状")}</span>
            </div>
            <Liquid />
            <p>{t("A shape that responds to your touch.", "形状会随拖拽动作改变。")}</p>
          </article>
          <article className="experiment">
            <div className="experiment-top">
              <span>{t("04 / KINETIC TYPE", "04 / 动态字体")}</span>
              <span>{t("MOVE TO EXPLORE", "移动指针探索")}</span>
            </div>
            <Kinetic />
            <p>{t("Words with a sense of movement.", "观察文字如何跟随指针和滚动。")}</p>
          </article>
          <article className="experiment">
            <div className="experiment-top">
              <span>{t("05 / FREE COMPOSITION", "05 / 自由构图")}</span>
              <span>{t("DRAG TO ARRANGE", "拖拽调整布局")}</span>
            </div>
            <div className="objects-stage" ref={constraints}>
              {["sphere", "square", "donut"].map((shape, i) => (
                <motion.button
                  key={shape}
                  className={`draggable ${shape}`}
                  data-cursor={t("DRAG", "拖动")}
                  drag
                  dragConstraints={constraints}
                  dragElastic={0.12}
                  dragMomentum={false}
                  whileDrag={{ scale: 1.08, zIndex: 5 }}
                  aria-label={t(`Draggable ${shape}. Arrow keys move, Escape resets.`, `可拖动的${["球体", "方块", "圆环"][i]}。方向键移动，Escape 重置。`)}
                  onKeyDown={(e) => {
                    const el = e.currentTarget;
                    const dx = Number(el.dataset.x || 0),
                      dy = Number(el.dataset.y || 0);
                    if (e.key.startsWith("Arrow")) {
                      e.preventDefault();
                      const nx = Math.max(
                        -40,
                        Math.min(
                          40,
                          dx +
                            (e.key === "ArrowLeft"
                              ? -12
                              : e.key === "ArrowRight"
                                ? 12
                                : 0),
                        ),
                      );
                      const ny = Math.max(
                        -35,
                        Math.min(
                          35,
                          dy +
                            (e.key === "ArrowUp"
                              ? -12
                              : e.key === "ArrowDown"
                                ? 12
                                : 0),
                        ),
                      );
                      el.dataset.x = String(nx);
                      el.dataset.y = String(ny);
                      el.style.translate = `${nx}px ${ny}px`;
                    }
                    if (e.key === "Escape") {
                      el.style.translate = "0px 0px";
                      el.dataset.x = "0";
                      el.dataset.y = "0";
                    }
                  }}
                >
                  <span>0{i + 1}</span>
                </motion.button>
              ))}
            </div>
            <p>{t("No right answer. Find your own balance.", "调整三个形体的位置，试试不同构图。")}</p>
          </article>
          <article className="experiment">
            <div className="experiment-top">
              <span>{t("06 / OPTICAL PLAY", "06 / 线条变形")}</span>
              <span>{t("HOVER TO BEND", "悬停使线条弯曲")}</span>
            </div>
            <Distortion />
            <p>{t("A field of lines. A different rhythm.", "改变线条的疏密与弯折。")}</p>
          </article>
        </div>
        <div className="lab-foot mono">
          <span>{t("BUILT TO BE TOUCHED.", "可用鼠标、触屏或键盘操作。")}</span>
        </div>
      </div>
    </div>
  );
}
