import { useLanguage } from "./language";
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as RPointerEvent,
} from "react";
import { Arrow, Reveal } from "./components";

function downloadSVG(svg: SVGSVGElement | null, name: string) {
  if (!svg) return;
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  copy.setAttribute("width", "1200");
  copy.setAttribute("height", "720");
  copy.querySelectorAll("[data-editor],animate").forEach((el) => el.remove());
  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(copy)], {
      type: "image/svg+xml",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
type Ball = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
};

function GravityRoom() {
  const { t } = useLanguage();
  const canvas = useRef<HTMLCanvasElement>(null),
    action = useRef<(name: string) => void>(() => {});
  const settings = useRef({ gravity: true, paused: false, mode: "throw" });
  const [gravity, setGravity] = useState(true),
    [paused, setPaused] = useState(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    ),
    [mode, setMode] = useState("throw"),
    [count, setCount] = useState(12);
  settings.current = { gravity, paused, mode };
  useEffect(() => {
    const c = canvas.current!,
      ctx = c.getContext("2d")!;
    let w = 600,
      h = 350,
      frame = 0,
      active = false,
      last = 0,
      drag = -1,
      held = false;
    const pointer = { x: 300, y: 150 };
    let balls: Ball[] = [];
    const add = (x = w / 2, y = 50) => {
      if (balls.length >= 28) return;
      const r = 14 + Math.random() * 15;
      balls.push({
        x: clamp(x, r, w - r),
        y: clamp(y, r, h - r),
        vx: (Math.random() - 0.5) * 2,
        vy: 0,
        r,
        color: balls.length % 4 === 0 ? "#e46a45" : "#c6ccba",
      });
      setCount(balls.length);
    };
    const reset = () => {
      balls = [];
      for (let i = 0; i < 12; i++)
        add(w * 0.15 + (i % 6) * w * 0.13, 55 + Math.floor(i / 6) * 85);
    };
    const resize = () => {
      const r = c.getBoundingClientRect();
      const old = w;
      w = r.width;
      h = r.height;
      const d = Math.min(devicePixelRatio, 1.5);
      c.width = w * d;
      c.height = h * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      balls.forEach((b) => {
        b.x = clamp((b.x * w) / old, b.r, w - b.r);
        b.y = clamp(b.y, b.r, h - b.r);
      });
    };
    const ro = new ResizeObserver(resize);
    ro.observe(c);
    resize();
    reset();
    const io = new IntersectionObserver(([e]) => {
      active = e.isIntersecting;
    });
    io.observe(c);
    const point = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const down = (e: PointerEvent) => {
      held = true;
      Object.assign(pointer, point(e));
      c.setPointerCapture(e.pointerId);
      if (settings.current.mode !== "throw") return;
      drag = balls.findIndex(
        (b) => Math.hypot(b.x - pointer.x, b.y - pointer.y) < b.r + 8,
      );
      if (drag < 0) {
        add(pointer.x, pointer.y);
        drag = balls.length - 1;
      }
      balls[drag].vx = 0;
      balls[drag].vy = 0;
    };
    const move = (e: PointerEvent) => {
      const p = point(e);
      Object.assign(pointer, p);
      if (held && drag >= 0) {
        const b = balls[drag];
        b.vx = clamp((p.x - b.x) * 0.65, -20, 20);
        b.vy = clamp((p.y - b.y) * 0.65, -20, 20);
        b.x = clamp(p.x, b.r, w - b.r);
        b.y = clamp(p.y, b.r, h - b.r);
      }
    };
    const up = () => {
      held = false;
      drag = -1;
    };
    action.current = (name) => {
      if (name === "reset") reset();
      if (name === "add") add();
      if (name === "clear") {
        balls = [];
        setCount(0);
      }
      if (name === "launch") {
        add(w / 2, h * 0.5);
        const b = balls.at(-1)!;
        b.vx = 7;
        b.vy = -10;
      }
    };
    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      if (!active || document.hidden || time - last < 16) return;
      const dt = clamp((time - last) / 16.67, 0.4, 2);
      last = time;
      if (!settings.current.paused) {
        for (let step = 0; step < 2; step++) {
          balls.forEach((b, i) => {
            if (i === drag) return;
            if (held && settings.current.mode !== "throw") {
              const dx = pointer.x - b.x,
                dy = pointer.y - b.y,
                d = Math.max(20, Math.hypot(dx, dy));
              const force =
                (settings.current.mode === "pull" ? 1 : -1) *
                Math.min(1.2, 70 / d);
              b.vx += (dx / d) * force;
              b.vy += (dy / d) * force;
            }
            b.vy += (settings.current.gravity ? 0.19 : 0) * dt;
            b.vx *= 0.997;
            b.vy *= 0.997;
            b.x += b.vx * dt * 0.5;
            b.y += b.vy * dt * 0.5;
            if (b.x < b.r || b.x > w - b.r) {
              b.x = clamp(b.x, b.r, w - b.r);
              b.vx *= -0.85;
            }
            if (b.y < b.r || b.y > h - b.r) {
              b.y = clamp(b.y, b.r, h - b.r);
              b.vy *= -0.8;
              b.vx *= 0.99;
            }
          });
          for (let i = 0; i < balls.length; i++)
            for (let j = i + 1; j < balls.length; j++) {
              const a = balls[i],
                b = balls[j],
                dx = b.x - a.x,
                dy = b.y - a.y,
                d = Math.max(0.01, Math.hypot(dx, dy));
              if (d >= a.r + b.r) continue;
              const nx = dx / d,
                ny = dy / d,
                overlap = a.r + b.r - d;
              const aFixed = i === drag,
                bFixed = j === drag;
              const share = aFixed || bFixed ? 1 : 0.5;
              if (!aFixed) {
                a.x -= nx * overlap * share;
                a.y -= ny * overlap * share;
              }
              if (!bFixed) {
                b.x += nx * overlap * share;
                b.y += ny * overlap * share;
              }
              const v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
              if (v < 0) {
                if (!aFixed) {
                  a.vx += v * nx * 0.85;
                  a.vy += v * ny * 0.85;
                }
                if (!bFixed) {
                  b.vx -= v * nx * 0.85;
                  b.vy -= v * ny * 0.85;
                }
              }
            }
        }
      }
      ctx.clearRect(0, 0, w, h);
      balls.forEach((b, i) => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.fill();
        ctx.strokeStyle = "#25282440";
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = "#252824";
        ctx.font = "8px Inter,Arial";
        ctx.textAlign = "center";
        ctx.fillText(String(i + 1).padStart(2, "0"), b.x, b.y + 3);
      });
      if (held && settings.current.mode !== "throw") {
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 35, 0, Math.PI * 2);
        ctx.strokeStyle = "#e46a45";
        ctx.setLineDash([3, 5]);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    };
    frame = requestAnimationFrame(draw);
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("pointercancel", up);
    };
  }, []);
  return (
    <>
      <div className="play-instruction">
        <span>{t("Drag & throw. Tap empty space to add matter.", "拖拽后抛出物体。点击空白处添加物体。")}</span>
        <span aria-live="polite">{count} / 28 {t("OBJECTS", "个物体")}</span>
      </div>
      <canvas
        className="play-canvas gravity-canvas"
        ref={canvas}
        tabIndex={0}
        role="application"
        aria-label={t("Physics sandbox. Drag objects to throw. Press Space to launch an object.", "物理沙盒。拖拽物体抛出。按空格发射物体。")}
        data-cursor={t("THROW", "抛出")}
        onKeyDown={(e) => {
          if (e.key === " ") {
            e.preventDefault();
            action.current("launch");
          }
        }}
      />
      <div className="play-controls">
        <div className="play-modes" aria-label={t("Force mode", "作用力模式")}>
          {(["throw", "pull", "push"] as const).map((m) => (
            <button
              key={m}
              aria-pressed={mode === m}
              onClick={() => setMode(m)}
            >
              {t(m.toUpperCase(), { throw: "抛掷", pull: "吸引", push: "排斥" }[m])}
            </button>
          ))}
        </div>
        <button aria-pressed={gravity} onClick={() => setGravity(!gravity)}>
          {t("GRAVITY", "重力")} {gravity ? t("ON", "开") : t("OFF", "关")}
        </button>
        <button onClick={() => setPaused(!paused)}>
          {paused ? t("RESUME", "继续") : t("PAUSE", "暂停")}
        </button>
        <button onClick={() => action.current("reset")}>{t("RESET OBJECTS", "重置物体")}</button>
        <button onClick={() => action.current("clear")}>{t("CLEAR OBJECTS", "清除物体")}</button>
      </div>
    </>
  );
}

type Point = { x: number; y: number };
const pinsInitial: Point[] = [
  { x: 100, y: 90 },
  { x: 300, y: 60 },
  { x: 500, y: 90 },
  { x: 530, y: 250 },
  { x: 400, y: 300 },
  { x: 200, y: 300 },
  { x: 70, y: 250 },
  { x: 300, y: 180 },
];
function StringGarden() {
  const { t } = useLanguage();
  const [pins, setPins] = useState(pinsInitial),
    [edges, setEdges] = useState([
      [0, 3],
      [1, 5],
      [2, 6],
    ]),
    [pending, setPending] = useState<number | null>(null),
    [plucked, setPlucked] = useState({ edge: -1, tick: 0 }),
    [sound, setSound] = useState(false);
  const svg = useRef<SVGSVGElement>(null),
    audio = useRef<AudioContext | null>(null),
    drag = useRef<{ id: number; start: Point; moved: boolean } | null>(null),
    soundOn = useRef(false);
  soundOn.current = sound;
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );
  const pluck = (i: number) => {
    setPlucked((v) => ({ edge: i, tick: v.tick + 1 }));
    if (soundOn.current && audio.current) {
      const ac = audio.current;
      void ac.resume();
      const osc = ac.createOscillator(),
        gain = ac.createGain();
      osc.type = "sine";
      osc.frequency.value = [
        220, 246.94, 293.66, 329.63, 392, 440, 493.88, 587.33,
      ][i % 8];
      gain.gain.setValueAtTime(0.0001, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.12, ac.currentTime + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.7);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + 0.75);
    }
  };
  const choose = (i: number) => {
    if (pending === null) setPending(i);
    else {
      if (
        pending !== i &&
        !edges.some((e) => e.includes(i) && e.includes(pending)) &&
        edges.length < 24
      )
        setEdges((v) => [...v, [pending, i]]);
      setPending(null);
    }
  };
  const pos = (e: RPointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return {
      x: clamp(((e.clientX - r.left) / r.width) * 600, 20, 580),
      y: clamp(((e.clientY - r.top) / r.height) * 360, 20, 340),
    };
  };
  return (
    <>
      <div className="play-instruction">
        <span>
          {t("Tap two pins to connect. Drag pins. Touch a string to pluck.", "依次点击两个针点连线。可拖动针点，点击弦线拨奏。")}
        </span>
        <span aria-live="polite">
          {edges.length} {t("STRINGS", "根弦")}{pending !== null ? t(" / CHOOSE NEXT PIN", " / 请选择下一个针点") : ""}
        </span>
      </div>
      <svg
        className="play-svg string-garden"
        ref={svg}
        viewBox="0 0 600 360"
        preserveAspectRatio="none"
        aria-label={t("Connectable string instrument", "可连线的弦乐器")}
        onPointerMove={(e) => {
          if (!drag.current) return;
          const p = pos(e);
          if (
            Math.hypot(p.x - drag.current.start.x, p.y - drag.current.start.y) >
            4
          )
            drag.current.moved = true;
          if (drag.current.moved)
            setPins((v) =>
              v.map((pin, i) => (i === drag.current!.id ? p : pin)),
            );
        }}
        onPointerUp={() => {
          if (drag.current) {
            if (!drag.current.moved) choose(drag.current.id);
            drag.current = null;
          }
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
      >
        {edges.map(([a, b], i) => {
          const p = pins[a],
            q = pins[b],
            mx = (p.x + q.x) / 2,
            my = (p.y + q.y) / 2;
          const d = `M${p.x},${p.y} Q${mx},${my} ${q.x},${q.y}`;
          return (
            <g
              key={`${a}-${b}`}
              className="string-edge"
              role="button"
              tabIndex={0}
              aria-label={t(`Pluck string ${i + 1}`, `拨动第 ${i + 1} 根弦`)}
              onPointerDown={(e) => {
                e.stopPropagation();
                pluck(i);
              }}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") pluck(i);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  pluck(i);
                }
              }}
            >
              <path d={d} fill="none" stroke="transparent" strokeWidth="22" />
              <path
                key={plucked.edge === i ? plucked.tick : 0}
                className="string-visible"
                d={d}
                fill="none"
                stroke={plucked.edge === i ? "#e46a45" : "#b6bfaa"}
                strokeWidth="1.5"
                pointerEvents="none"
              >
                {plucked.edge === i && (
                  <animate
                    attributeName="d"
                    values={`${d};M${p.x},${p.y} Q${mx + 12},${my + 40} ${q.x},${q.y};M${p.x},${p.y} Q${mx - 8},${my - 25} ${q.x},${q.y};M${p.x},${p.y} Q${mx + 4},${my + 12} ${q.x},${q.y};${d}`}
                    dur=".55s"
                  />
                )}
              </path>
            </g>
          );
        })}
        {pins.map((p, i) => (
          <g
            key={i}
            role="button"
            tabIndex={0}
            aria-label={t(`Connect pin ${i + 1}`, `连接第 ${i + 1} 个针点`)}
            className="string-pin"
            onPointerDown={(e) => {
              e.preventDefault();
              drag.current = { id: i, start: pos(e), moved: false };
              e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                choose(i);
              }
            }}
          >
            <circle cx={p.x} cy={p.y} r="20" fill="transparent" />
            <circle
              cx={p.x}
              cy={p.y}
              r={pending === i ? 10 : 6}
              fill={pending === i ? "#e46a45" : "#c6ccba"}
            />
            <text x={p.x + 13} y={p.y - 12} fill="#8f9985" fontSize="8">
              0{i + 1}
            </text>
          </g>
        ))}
      </svg>
      <div className="play-controls">
        <button
          aria-pressed={sound}
          onClick={() => {
            if (!sound) {
              try {
                audio.current ??= new AudioContext();
                void audio.current.resume();
                setSound(true);
              } catch {
                setSound(false);
              }
            } else setSound(false);
          }}
        >
          {t("SOUND", "声音")} {sound ? t("ON", "开") : t("OFF", "关")}
        </button>
        <button
          onClick={() => {
            setEdges(Array.from({ length: 8 }, (_, i) => [i, (i + 3) % 8]));
            setPending(null);
          }}
        >
          {t("WEAVE A WEB", "生成弦网")}
        </button>
        <button
          onClick={() => {
            setEdges([]);
            setPending(null);
          }}
        >
          {t("CLEAR STRINGS", "清除弦线")}
        </button>
        <button
          onClick={() => {
            setPins(pinsInitial);
            setEdges([
              [0, 3],
              [1, 5],
              [2, 6],
            ]);
            setPending(null);
          }}
        >
          {t("RESET PINS", "重置针点")}
        </button>
      </div>
      <span className="play-note">
        {sound
          ? t("Sound enabled — each string has a different note.", "声音已开启，每根弦对应不同音高。")
          : t("Sound is off. Enable it to play your own instrument.", "声音已关闭。打开后可听到拨弦声。")}
      </span>
    </>
  );
}

function pathFor(points: Point[]) {
  return points
    .map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");
}
function GestureStudio() {
  const { t } = useLanguage();
  const svg = useRef<SVGSVGElement>(null),
    drawing = useRef(false);
  const [strokes, setStrokes] = useState<Point[][]>([]),
    [symmetry, setSymmetry] = useState(1),
    [replay, setReplay] = useState(0),
    [width, setWidth] = useState(2);
  const point = (e: RPointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return {
      x: clamp(((e.clientX - r.left) / r.width) * 600, 0, 600),
      y: clamp(((e.clientY - r.top) / r.height) * 360, 0, 360),
    };
  };
  return (
    <>
      <div className="play-instruction">
        <span>{t("Draw a gesture. Multiply it. Replay your movement.", "画一笔，生成对称线条，再回放绘制动作。")}</span>
        <span aria-live="polite">{strokes.length} / 20 {t("STROKES", "笔")}</span>
      </div>
      <svg
        className="play-svg gesture-pad"
        ref={svg}
        viewBox="0 0 600 360"
        preserveAspectRatio="none"
        role="img"
        aria-label={t("Symmetric gesture drawing pad", "对称画板")}
        onPointerDown={(e) => {
          if (strokes.length >= 20) return;
          drawing.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          setReplay(0);
          setStrokes((v) => [...v, [point(e)]]);
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          const p = point(e);
          setStrokes((v) => {
            const last = v.at(-1);
            if (!last || last.length >= 500) return v;
            const prev = last.at(-1)!;
            if (Math.hypot(p.x - prev.x, p.y - prev.y) < 2) return v;
            return [...v.slice(0, -1), [...last, p]];
          });
        }}
        onPointerUp={() => {
          drawing.current = false;
        }}
        onPointerCancel={() => {
          drawing.current = false;
        }}
      >
        <rect width="600" height="360" fill="#252824" />
        <g data-editor="true" stroke="#b6bfaa25" strokeWidth=".6">
          <path d="M300 0V360M0 180H600" />
          <circle cx="300" cy="180" r="100" fill="none" strokeDasharray="3 8" />
        </g>
        {Array.from({ length: symmetry }, (_, s) => (
          <g
            key={`${s}-${replay}`}
            transform={`rotate(${(s * 360) / symmetry} 300 180)`}
          >
            {strokes.map((points, i) => (
              <path
                key={i}
                d={pathFor(points)}
                fill="none"
                stroke={i % 3 === 0 ? "#e46a45" : "#c6ccba"}
                strokeWidth={width}
                strokeLinecap="round"
                strokeLinejoin="round"
                pathLength="1"
              >
                {replay > 0 && (
                  <animate
                    attributeName="stroke-dashoffset"
                    from="1"
                    to="0"
                    dur="1.7s"
                    fill="freeze"
                  />
                )}
                {replay > 0 && (
                  <animate
                    attributeName="stroke-dasharray"
                    values="1;1"
                    dur="1.7s"
                  />
                )}
              </path>
            ))}
          </g>
        ))}
      </svg>
      <div className="play-controls">
        <div className="play-modes" aria-label={t("Drawing symmetry", "对称倍数")}>
          {[1, 4, 8].map((n) => (
            <button
              key={n}
              aria-pressed={symmetry === n}
              onClick={() => setSymmetry(n)}
            >
              {n}×
            </button>
          ))}
        </div>
        <label className="play-slider">
          {t("INK", "笔触粗细")}
          <input
            type="range"
            min="1"
            max="7"
            value={width}
            onChange={(e) => setWidth(Number(e.target.value))}
          />
        </label>
        <button
          disabled={!strokes.length}
          onClick={() => setReplay((v) => v + 1)}
        >
          {t("REPLAY", "回放")}
        </button>
        <button
          disabled={!strokes.length}
          onClick={() => setStrokes((v) => v.slice(0, -1))}
        >
          {t("UNDO", "撤销")}
        </button>
        <button disabled={!strokes.length} onClick={() => setStrokes([])}>
          {t("CLEAR DRAWING", "清空画布")}
        </button>
        <button
          disabled={!strokes.length}
          onClick={() => downloadSVG(svg.current, "LIANG-gesture.svg")}
        >
          {t("SAVE SVG", "保存 SVG")} <Arrow size={12} />
        </button>
      </div>
    </>
  );
}

function PatternMachine() {
  const { t } = useLanguage();
  const svg = useRef<SVGSVGElement>(null);
  const [count, setCount] = useState(18),
    [twist, setTwist] = useState(28),
    [spread, setSpread] = useState(74),
    [shape, setShape] = useState("ring");
  return (
    <>
      <div className="play-instruction">
        <span>{t("Turn the dials. Discover a form that feels yours.", "调整滑块，生成自己的图案。")}</span>
        <span>{t("GENERATIVE / LIVE", "实时生成")}</span>
      </div>
      <svg
        ref={svg}
        className="play-svg pattern-machine"
        viewBox="0 0 600 360"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={t("Generative pattern controlled by count twist and spread", "由数量、旋转和扩散控制的生成图案")}
      >
        <rect width="600" height="360" fill="#252824" />
        {Array.from({ length: count }, (_, i) => {
          const angle = (i * twist * Math.PI) / 180,
            r = (spread * i) / count;
          return (
            <g
              key={i}
              transform={`translate(${300 + Math.cos(angle) * r} ${180 + Math.sin(angle) * r}) rotate(${i * twist})`}
              fill="none"
              stroke={i % 5 === 0 ? "#e46a45" : "#c6ccba"}
              strokeWidth="1.2"
              opacity={0.35 + (i / count) * 0.65}
            >
              {shape === "ring" ? (
                <ellipse rx={25 + i * 1.1} ry={45} />
              ) : (
                <rect x={-30 - i * 0.5} y="-30" width={60 + i} height="60" />
              )}
            </g>
          );
        })}
      </svg>
      <div className="play-controls pattern-controls">
        <label className="play-slider">
          {t("COUNT", "数量")} <span>{count}</span>
          <input
            aria-label={t("Pattern count", "图案数量")}
            type="range"
            min="4"
            max="40"
            value={count}
            onChange={(e) => setCount(+e.target.value)}
          />
        </label>
        <label className="play-slider">
          {t("TWIST", "旋转")} <span>{twist}°</span>
          <input
            aria-label={t("Pattern twist", "旋转角度")}
            type="range"
            min="0"
            max="180"
            value={twist}
            onChange={(e) => setTwist(+e.target.value)}
          />
        </label>
        <label className="play-slider">
          {t("SPREAD", "扩散")} <span>{spread}</span>
          <input
            aria-label={t("Pattern spread", "扩散范围")}
            type="range"
            min="0"
            max="110"
            value={spread}
            onChange={(e) => setSpread(+e.target.value)}
          />
        </label>
        <button onClick={() => setShape(shape === "ring" ? "square" : "ring")}>
          {shape === "ring" ? t("USE SQUARES", "改用方形") : t("USE RINGS", "改用圆环")}
        </button>
        <button
          onClick={() => {
            setCount(8 + Math.floor(Math.random() * 30));
            setTwist(Math.floor(Math.random() * 180));
            setSpread(20 + Math.floor(Math.random() * 90));
          }}
        >
          {t("SURPRISE ME", "随机生成")}
        </button>
        <button onClick={() => downloadSVG(svg.current, "LIANG-pattern.svg")}>
          {t("SAVE PATTERN", "保存图案")} <Arrow size={12} />
        </button>
      </div>
    </>
  );
}

const games = [
  { name: "MATTER", sub: "Throw. Pull. Collide.", component: GravityRoom },
  { name: "STRINGS", sub: "Connect. Pluck. Listen.", component: StringGarden },
  {
    name: "GESTURES",
    sub: "Draw. Multiply. Replay.",
    component: GestureStudio,
  },
  {
    name: "PATTERNS",
    sub: "Adjust. Discover. Keep.",
    component: PatternMachine,
  },
];
export default function Playground() {
  const { t } = useLanguage();
  const [game, setGame] = useState(0);
  const Game = games[game].component;
  return (
    <div className="playground">
      <div className="playground-intro">
        <Reveal>
          <h3>
            {t("Less watching.", "少旁观。")}
            <br />
            <span>{t("More making.", "多动手。")}</span>
          </h3>
        </Reveal>
        <p>
          {t("Four small worlds. Your rules.", "四种互动练习。")}
          <br />
          {t("Choose a mode and make something happen.", "选一种模式，开始试一试。")}
        </p>
      </div>
      <div
        className="game-tabs"
        role="tablist"
        aria-label={t("Interactive playground", "交互游乐场")}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            const next = (game + (e.key === "ArrowRight" ? 1 : 3)) % 4;
            setGame(next);
            document.getElementById(`game-tab-${next}`)?.focus();
          }
        }}
      >
        {games.map((g, i) => (
          <button
            key={g.name}
            id={`game-tab-${i}`}
            role="tab"
            aria-selected={game === i}
            aria-controls="game-panel"
            tabIndex={game === i ? 0 : -1}
            onClick={() => setGame(i)}
          >
            <small>0{i + 1}</small>
            <span>
              {t(g.name, ["物理", "弦线", "手势", "图案"][i])}
              <em>{t(g.sub, ["抛掷、吸引、碰撞", "连线、拨弦、聆听", "绘制、对称、回放", "调整、探索、保存"][i])}</em>
            </span>
            <Arrow size={18} />
          </button>
        ))}
      </div>
      <div
        id="game-panel"
        role="tabpanel"
        aria-labelledby={`game-tab-${game}`}
        className="game-panel"
      >
        <Game key={game} />
      </div>
      <div className="playground-bottom mono">
        <span>{t("YOUR INPUT IS THE MATERIAL.", "操作输入就是素材。")}</span>
        <span>{t("PLAY WITH TOUCH, MOUSE OR KEYS.", "支持触屏、鼠标或键盘。")}</span>
      </div>
    </div>
  );
}
