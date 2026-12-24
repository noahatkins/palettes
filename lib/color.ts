/**
 * Color math, no dependencies.
 *
 * OKLCH describes a color by lightness (0-1), chroma (how colorful) and hue
 * (degrees). Equal steps in OKLCH look roughly equal, which HSL can't promise.
 * Matrices: Björn Ottosson, https://bottosson.github.io/posts/oklab/
 */

export type Oklch = {l: number; c: number; h: number};
type Triple = [number, number, number];

const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n));

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

/** Accepts "#abc", "abc", "#aabbcc" or "aabbcc". Returns "#AABBCC", or null if invalid. */
export function parseHex(input: string): string | null {
  const raw = input.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(raw)) return `#${raw.replace(/./g, "$&$&")}`.toUpperCase();
  if (/^[0-9a-f]{6}$/i.test(raw)) return `#${raw}`.toUpperCase();
  return null;
}

export function hexToRgb(hex: string): Triple {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

const hexToLinear = (hex: string) => hexToRgb(hex).map((v) => toLinear(v / 255)) as Triple;

function linearToOklab([r, g, b]: Triple): Triple {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function oklchToLinear({l, c, h}: Oklch): Triple {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ];
}

export function hexToOklch(hex: string): Oklch {
  const [l, a, b] = linearToOklab(hexToLinear(hex));
  const c = Math.hypot(a, b);
  // Greys have no meaningful hue; rounding noise would otherwise invent one.
  if (c < 0.0005) return {l, c: 0, h: 0};
  return {l, c, h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360};
}

const inGamut = (rgb: Triple) => rgb.every((v) => v >= -0.0001 && v <= 1.0001);

/** Screens can't show every OKLCH color. Keep lightness and hue, and give up only as much chroma as needed. */
export function fitGamut(color: Oklch): Oklch {
  if (color.l <= 0 || color.l >= 1) return {l: clamp(color.l), c: 0, h: color.h};
  if (inGamut(oklchToLinear(color))) return color;
  let low = 0;
  let high = color.c;
  for (let i = 0; i < 18; i++) {
    const mid = (low + high) / 2;
    if (inGamut(oklchToLinear({...color, c: mid}))) low = mid;
    else high = mid;
  }
  return {...color, c: low};
}

export function oklchToHex(color: Oklch): string {
  const channels = oklchToLinear(fitGamut(color)).map((v) => Math.round(toGamma(clamp(v)) * 255));
  return `#${channels.map((v) => v.toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

/** WCAG relative luminance. */
export function luminance(hex: string): number {
  const [r, g, b] = hexToLinear(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, from 1 (identical) to 21 (black on white). */
export function contrast(a: string, b: string): number {
  const x = luminance(a);
  const y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Perceptual distance: straight-line distance in OKLab, times 100. Around 2 is just noticeable. */
export function distance(a: string, b: string): number {
  const p = linearToOklab(hexToLinear(a));
  const q = linearToOklab(hexToLinear(b));
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) * 100;
}

export type Direction = "lighter" | "darker";
export type Solution = {hex: string; reached: boolean};

/**
 * Find the lightness, at a fixed hue and chroma, whose contrast against `against`
 * meets `target` while straying as little as possible.
 *
 * With `prefer`, that lightness is kept untouched when it already passes.
 */
export function solveLightness(options: {against: string; hue: number; chroma: number; target: number; direction: Direction; prefer?: number}): Solution {
  const {against, hue, chroma, target, direction, prefer} = options;
  const at = (l: number) => oklchToHex({l, c: chroma, h: hue});
  const start = hexToOklch(against).l;
  const limit = direction === "lighter" ? 1 : 0;
  const sign = direction === "lighter" ? 1 : -1;

  if (prefer !== undefined && (prefer - start) * sign > 0 && contrast(at(prefer), against) >= target) {
    return {hex: at(prefer), reached: true};
  }
  if (contrast(at(limit), against) < target) return {hex: at(limit), reached: false};

  let near = start; // too little contrast
  let far = limit; // enough contrast
  for (let i = 0; i < 20; i++) {
    const mid = (near + far) / 2;
    if (contrast(at(mid), against) >= target) far = mid;
    else near = mid;
  }
  return {hex: at(far), reached: true};
}

/** Whichever of near-white or near-black reads on this color. One always clears 4.5:1. */
export function readableOn(hex: string, hue = 0, chroma = 0): string {
  const light = oklchToHex({l: 0.99, c: Math.min(chroma, 0.01), h: hue});
  if (contrast(light, hex) >= 4.5) return light;
  if (contrast("#FFFFFF", hex) >= 4.5) return "#FFFFFF";
  const dark = oklchToHex({l: 0.18, c: Math.min(chroma, 0.03), h: hue});
  return contrast(dark, hex) >= 4.5 ? dark : "#000000";
}

const trim = (n: number, digits: number) => String(Number(n.toFixed(digits)));

export function formatOklch(hex: string): string {
  const {l, c, h} = hexToOklch(hex);
  return `oklch(${trim(l, 4)} ${trim(c, 4)} ${trim(h, 2)})`;
}

export const formatRgb = (hex: string) => `rgb(${hexToRgb(hex).join(", ")})`;
