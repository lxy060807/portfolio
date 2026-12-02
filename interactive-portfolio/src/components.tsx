import { useLanguage } from "./language";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useReducedMotion,
} from "motion/react";
import { ArrowUpRight } from "lucide-react";

export const ease = [0.22, 1, 0.36, 1] as const;
export function Reveal({
  children,
  className = "",
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduced = useReducedMotion();
  // Observe the unclipped outer box. Observing a fully clipped element can keep
  // IntersectionObserver from ever reporting it visible on mobile Chromium.
  return (
    <motion.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-25px" }}
    >
      <motion.div
        variants={{
          hidden: { clipPath: "inset(0 0 100% 0)", y: reduced ? 0 : 45 },
          visible: { clipPath: "inset(0 0 0% 0)", y: 0 },
        }}
        transition={{ duration: reduced ? 0.01 : 0.9, ease, delay }}
      >
        {children}
      </motion.div>
    </motion.div>
  );
}
export function Magnetic({
  children,
  className = "",
  onClick,
  label,
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  label?: string;
}) {
  const x = useMotionValue(0),
    y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 170, damping: 16 }),
    sy = useSpring(y, { stiffness: 170, damping: 16 });
  const reduced = useReducedMotion();
  return (
    <motion.button
      aria-label={label}
      data-cursor="PUSH"
      className={`magnetic ${className}`}
      style={{ x: sx, y: sy }}
      onClick={onClick}
      onPointerMove={(e) => {
        if (e.pointerType === "touch" || reduced) return;
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * 0.27);
        y.set((e.clientY - r.top - r.height / 2) * 0.27);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
      whileTap={{ scale: 0.94 }}
    >
      {children}
    </motion.button>
  );
}
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (
      !matchMedia("(hover: hover) and (pointer: fine)").matches ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    document.documentElement.classList.add("custom-cursor");
    const move = (e: PointerEvent) => {
      const node = ref.current!;
      node.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`;
      node.style.opacity = "1";
      const target = (e.target as HTMLElement).closest(
        "[data-cursor],button,a",
      );
      const label = target?.getAttribute("data-cursor") || "";
      node.dataset.active = target ? "true" : "false";
      node.querySelector("span")!.textContent = label;
    };
    const leave = () => {
      if (ref.current) ref.current.style.opacity = "0";
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("mouseleave", leave);
    return () => {
      document.documentElement.classList.remove("custom-cursor");
      window.removeEventListener("pointermove", move);
      document.removeEventListener("mouseleave", leave);
    };
  }, []);
  return (
    <div className="cursor" ref={ref}>
      <div>
        <span />
      </div>
    </div>
  );
}
export function Artwork({
  variant,
  className = "",
}: {
  variant: string;
  className?: string;
}) {
  return (
    <div className={`artwork art-${variant} ${className}`} aria-hidden="true">
      <div className="art-gridlines" />
      <div className="art-object">
        {Array.from(
          { length: variant === "wave" ? 14 : variant === "grid" ? 16 : 5 },
          (_, i) => (
            <i key={i} style={{ "--i": i } as React.CSSProperties} />
          ),
        )}
      </div>
      <span className="art-cross cross-one">+</span>
      <span className="art-cross cross-two">+</span>
      <span className="art-caption">FORM STUDY — {variant.toUpperCase()}</span>
      <span className="art-mark">L.</span>
    </div>
  );
}
export function Arrow({ size = 20 }: { size?: number }) {
  return <ArrowUpRight size={size} strokeWidth={1.5} />;
}
export function Loader() {
  const { t } = useLanguage();
  const [done, setDone] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setDone(true), 1150);
    return () => clearTimeout(t);
  }, []);
  return (
    <motion.div
      aria-hidden="true"
      className="loader"
      animate={done ? { y: "-101%" } : { y: "0%" }}
      transition={{ duration: 0.75, ease }}
    >
      <motion.div
        initial={{ clipPath: "inset(0 100% 0 0)" }}
        animate={{ clipPath: "inset(0 0% 0 0)" }}
        transition={{ duration: 0.8, ease }}
        className="loader-logo"
      >
        LIANG<span>.</span>
      </motion.div>
      <div className="loader-track">
        <motion.i
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ duration: 1, ease }}
        />
      </div>
      <span className="mono">{t("OBJECTS. PEOPLE. POSSIBILITIES.", "物、人和可能性。")}</span>
    </motion.div>
  );
}
