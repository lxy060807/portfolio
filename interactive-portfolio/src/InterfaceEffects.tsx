import { useId, useState } from "react";
import { useLanguage } from "./language";
import "./interface-effects.css";

type Mode = "pull" | "ripple" | "tilt";
const clamp = (value: number, max: number) => Math.max(0, Math.min(max, value));

export function SignalText({ text }: { text: string }) {
  return <span className="signal-text">{text}</span>;
}

export function PixelVeil() {
  return <span className="pixel-veil" aria-hidden="true" />;
}

export function MagneticLines() {
  const { t } = useLanguage();
  const pattern = useId();
  const [target, setTarget] = useState({ x: 320, y: 170 });
  const [mode, setMode] = useState<Mode>("ripple");
  const [pulse, setPulse] = useState(0);
  const modes = [
    { id: "pull" as const, label: t("Pull", "吸引") },
    { id: "ripple" as const, label: t("Ripple", "涟漪") },
    { id: "tilt" as const, label: t("Tilt", "倾斜") },
  ];
  const sendPulse = () => setPulse(value => value + 1);
  return (
    <article className="open-field">
      <div className="open-field-copy">
        <h3>{t("An interactive line field", "交互线场")}</h3>
        <p>{t("Move across the grid or use the arrow keys. Press Enter to send a ripple.", "移动指针或按方向键改变线场，按回车触发涟漪。")}</p>
        <div className="open-field-controls" role="group" aria-label={t("Field mode", "线场模式")}>
          {modes.map(item => <button type="button" key={item.id} aria-pressed={mode === item.id} onClick={() => setMode(item.id)}>{item.label}</button>)}
        </div>
        <div className="open-field-controls">
          <button type="button" onClick={sendPulse}>{t("Send a pulse", "触发脉冲")}</button>
          <button type="button" onClick={() => { setTarget({ x: 320, y: 170 }); setPulse(0); }}>{t("Reset", "重置")}</button>
        </div>
      </div>
      <svg className="open-field-grid" viewBox="0 0 640 340" tabIndex={0} role="group"
        aria-label={t("Line field. Use the arrow keys to move and Enter to pulse.", "交互线场。方向键移动，回车触发脉冲。")}
        onPointerMove={event => {
          const bounds = event.currentTarget.getBoundingClientRect();
          setTarget({
            x: clamp((event.clientX - bounds.left) * 640 / bounds.width, 640),
            y: clamp((event.clientY - bounds.top) * 340 / bounds.height, 340),
          });
        }}
        onKeyDown={event => {
          const directions: Record<string, [number, number]> = {
            ArrowUp: [0, -26], ArrowDown: [0, 26], ArrowLeft: [-26, 0], ArrowRight: [26, 0],
          };
          const direction = directions[event.key];
          if (direction) {
            event.preventDefault();
            setTarget(previous => ({
              x: clamp(previous.x + direction[0], 640),
              y: clamp(previous.y + direction[1], 340),
            }));
          }
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            sendPulse();
          }
        }}>
        <defs><pattern id={pattern} width="32" height="30" patternUnits="userSpaceOnUse"><circle cx="16" cy="15" r="0.8" fill="#67745d" /></pattern></defs>
        <rect width="640" height="340" fill={"url(#" + pattern + ")"} />
        {Array.from({ length: 11 * 19 }, (_, index) => {
          const x = 32 * (index % 19 + 1);
          const y = 30 * Math.floor(index / 19) + 20;
          const dx = target.x - x;
          const dy = target.y - y;
          const distance = Math.hypot(dx, dy);
          const lift = Math.max(0, 1 - distance / 245);
          const angle = mode === "pull" ? Math.atan2(dy, dx)
            : mode === "tilt" ? lift * 2.3
              : Math.sin(distance / 30) * lift * 2.7;
          const half = 6 + lift * 8;
          const width = Math.cos(angle) * half;
          const height = Math.sin(angle) * half;
          return <line key={index} x1={x - width} y1={y - height} x2={x + width} y2={y + height}
            stroke={lift > 0.68 ? "#f1a087" : "#c5d0b8"} opacity={0.43 + lift * 0.57} strokeWidth="2" strokeLinecap="round" />;
        })}
        {pulse > 0 && <circle className="open-field-pulse" key={pulse} cx={target.x} cy={target.y} r="28" fill="none" stroke="#f1a087" />}
      </svg>
    </article>
  );
}
