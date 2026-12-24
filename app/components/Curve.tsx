"use client";

import {type PointerEvent, useMemo, useRef, useState} from "react";
import {contrast, hexToOklch, oklchToHex} from "@/lib/color";

type Props = {
  hex: string;
  againstHex: string;
  hue: number;
  chroma: number;
  target: number | null;
  onTarget?: (value: number) => void;
};

const width = 328;
const height = 214;
const plot = {left: 26, right: width - 8, top: 10, bottom: 176};
const steps = 82;
const ticks = [1, 2, 3, 4.5, 7, 12, 21];

const x = (l: number) => plot.left + l * (plot.right - plot.left);
// Contrast is a ratio, so a log scale gives 1 to 2 the same room as 10 to 20.
const y = (ratio: number) => plot.bottom - (Math.log(ratio) / Math.log(21)) * (plot.bottom - plot.top);
const ratioAt = (py: number) => 21 ** ((plot.bottom - py) / (plot.bottom - plot.top));

/** Contrast at every lightness of one hue. The strip shows the actual colors, faded where they miss the target. */
export default function Curve({hex, againstHex, hue, chroma, target, onTarget}: Props) {
  const svg = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);
  const [hover, setHover] = useState<number | null>(null);

  const samples = useMemo(
    () =>
      Array.from({length: steps + 1}, (_, i) => {
        const color = oklchToHex({l: i / steps, c: chroma, h: hue});
        return {l: i / steps, color, ratio: contrast(color, againstHex)};
      }),
    [againstHex, chroma, hue]
  );

  const point = (event: PointerEvent) => {
    const box = svg.current!.getBoundingClientRect();
    return {px: ((event.clientX - box.left) / box.width) * width, py: ((event.clientY - box.top) / box.height) * height};
  };
  const move = (event: PointerEvent) => {
    const {px, py} = point(event);
    if (dragging.current) return onTarget?.(ratioAt(py));
    const l = (px - plot.left) / (plot.right - plot.left);
    setHover(l >= 0 && l <= 1 ? Math.round(l * steps) : null);
  };
  const stop = () => {
    dragging.current = false;
  };

  const solved = {l: hexToOklch(hex).l, ratio: contrast(hex, againstHex)};
  const probe = hover === null ? null : samples[hover];
  const shown = probe ?? {...solved, color: hex};
  const cell = (plot.right - plot.left) / (steps + 1);

  return (
    <figure>
      <figcaption className="flex items-center gap-2 text-sm text-dim">
        <span aria-hidden className="h-3.5 w-3.5" style={{background: shown.color}} />
        {shown.color}
        <span className="ml-auto">lightness {Math.round(shown.l * 100)}%</span>
        <span className="w-16 text-right font-semibold text-ink">{shown.ratio.toFixed(2)}:1</span>
      </figcaption>
      <svg
        ref={svg}
        viewBox={`0 0 ${width} ${height}`}
        className="mt-2 w-full select-none"
        role="img"
        aria-label={`Contrast by lightness. The chosen color has ${Math.round(solved.l * 100)}% lightness and ${solved.ratio.toFixed(2)} to 1 contrast.`}
        onPointerMove={move}
        onPointerUp={stop}
        onPointerCancel={stop}
        onPointerLeave={() => setHover(null)}
      >
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={plot.left} x2={plot.right} y1={y(tick)} y2={y(tick)} className="stroke-line" strokeWidth={1} />
            <text x={plot.left - 6} y={y(tick) + 3.5} textAnchor="end" className="fill-dim text-[11px]">
              {tick}
            </text>
          </g>
        ))}

        <path
          d={samples.map((s, i) => `${i ? "L" : "M"}${x(s.l).toFixed(1)} ${y(s.ratio).toFixed(1)}`).join("")}
          fill="none"
          strokeWidth={2}
          strokeLinejoin="miter"
          className="stroke-ink"
        />

        {samples.map((s, i) => (
          <rect
            key={i}
            x={plot.left + i * cell}
            y={plot.bottom + 12}
            width={cell}
            shapeRendering="crispEdges"
            height={18}
            fill={s.color}
            opacity={target !== null && s.ratio < target ? 0.18 : 1}
          />
        ))}

        <line x1={x(solved.l)} x2={x(solved.l)} y1={y(solved.ratio)} y2={plot.bottom + 34} className="stroke-ink" strokeWidth={1} />
        {probe && <line x1={x(probe.l)} x2={x(probe.l)} y1={plot.top} y2={plot.bottom + 30} className="stroke-dim" strokeWidth={1} />}

        {target !== null && (
          <g
            className="cursor-ns-resize touch-none"
            onPointerDown={(event) => {
              dragging.current = true;
              setHover(null);
              svg.current!.setPointerCapture(event.pointerId);
            }}
          >
            <rect x={plot.left} y={y(target) - 11} width={plot.right - plot.left} height={22} fill="transparent" />
            <line x1={plot.left} x2={plot.right} y1={y(target)} y2={y(target)} className="stroke-ink" strokeWidth={1.5} strokeDasharray="5 4" />
            <rect x={plot.right - 8} y={y(target) - 8} width={8} height={16} className="fill-ink" />
          </g>
        )}

        <rect
          x={x(solved.l) - 6}
          y={y(solved.ratio) - 6}
          width={12}
          height={12}
          fill={hex}
          strokeWidth={2}
          className="pointer-events-none stroke-ink"
        />
      </svg>
    </figure>
  );
}
