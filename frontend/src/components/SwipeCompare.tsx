import { useRef, useState } from "react";
import { Svg } from "./Icons";

/** Draggable before/after comparison (pointer + keyboard accessible). */
export function SwipeCompare({ before, after, beforeAlt, afterAlt, beforeLabel = "BEFORE", afterLabel = "AFTER", aspect, start = 52 }: {
  before: string; after: string; beforeAlt: string; afterAlt: string; beforeLabel?: string; afterLabel?: string; aspect?: string; start?: number;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [pct, setPct] = useState(start);
  const dragging = useRef(false);
  const clamp = (n: number) => Math.max(6, Math.min(94, n));
  const fromX = (x: number) => { const r = wrap.current!.getBoundingClientRect(); setPct(clamp(((x - r.left) / r.width) * 100)); };

  return (
    <div ref={wrap} className="swipe-wrap" style={aspect ? { aspectRatio: aspect } : undefined}
      onPointerDown={(e) => { dragging.current = true; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); fromX(e.clientX); }}
      onPointerMove={(e) => dragging.current && fromX(e.clientX)}
      onPointerUp={() => (dragging.current = false)} onPointerCancel={() => (dragging.current = false)}>
      <div className="swipe-before">
        <img src={before} alt={beforeAlt} loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover" }} draggable={false} />
        <span className="swipe-tag" style={{ left: 16, bottom: 16, background: "rgba(22,38,28,.6)", color: "#fff" }}>{beforeLabel}</span>
      </div>
      <div className="swipe-after" style={{ clipPath: `inset(0 0 0 ${pct}%)` }}>
        <img src={after} alt={afterAlt} loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "cover" }} draggable={false} />
        <span className="swipe-tag" style={{ right: 16, bottom: 16, left: "auto", background: "rgba(198,154,78,.92)", color: "#16261c" }}>{afterLabel}</span>
      </div>
      <div className="swipe-handle" style={{ left: `${pct}%` }} role="slider" tabIndex={0} aria-label="Drag to compare before and after" aria-valuemin={6} aria-valuemax={94} aria-valuenow={Math.round(pct)}
        onKeyDown={(e) => { if (e.key === "ArrowLeft") setPct((p) => clamp(p - 4)); if (e.key === "ArrowRight") setPct((p) => clamp(p + 4)); }}>
        <div className="swipe-grip"><Svg size={20} stroke="#16261c" sw={2.2}><path d="M8 7 3 12l5 5M16 7l5 5-5 5" /></Svg></div>
      </div>
    </div>
  );
}
