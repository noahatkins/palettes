import {contrast, hexToOklch, oklchToHex, readableOn, solveLightness, type Direction} from "./color.ts";

export type Mode = "light" | "dark";

export const roles = [
  "background",
  "surface",
  "border",
  "foreground",
  "muted",
  "primary",
  "primary-hover",
  "primary-foreground",
  "primary-subtle",
  "primary-text",
  "success",
  "warning",
  "danger",
] as const;
export type Role = (typeof roles)[number];

/** Contrast targets you can change. The three status colors share one. */
export const targetSpecs = {
  surface: {initial: 1.06, min: 1, max: 1.5, step: 0.01},
  border: {initial: 1.35, min: 1, max: 5, step: 0.05},
  foreground: {initial: 14, min: 4.5, max: 21, step: 0.1},
  muted: {initial: 5.5, min: 3, max: 14, step: 0.1},
  // A button is identified by its label, so the fill only has to be visible. Raise this to 3 for
  // fills that carry meaning alone, like progress bars.
  primary: {initial: 1.4, min: 1, max: 14, step: 0.1},
  subtle: {initial: 1.18, min: 1, max: 3, step: 0.01},
  link: {initial: 4.5, min: 3, max: 14, step: 0.1},
  status: {initial: 4.5, min: 3, max: 14, step: 0.1},
} as const;
export type TargetKey = keyof typeof targetSpecs;
export const targetKeys = Object.keys(targetSpecs) as TargetKey[];
export type Targets = Record<TargetKey, number>;

export type Settings = {seed: string; tint: number; targets: Targets};

export const maxTint = 0.03;
export const defaultSeed = "#229539"; // Dad's Lawn
export const defaultTargets = Object.fromEntries(targetKeys.map((key) => [key, targetSpecs[key].initial])) as Targets;
export const defaultSettings: Settings = {seed: defaultSeed, tint: 0.008, targets: defaultTargets};

export type Solved = {
  hex: string;
  /** The role this color has to stand out from. */
  against: Role | null;
  ratio: number | null;
  target: {key: TargetKey; value: number} | null;
  reached: boolean;
  /** The chosen color made it into the theme exactly as picked. */
  keptSeed: boolean;
  hue: number;
  chroma: number;
};
export type Theme = Record<Role, Solved>;

const statusHues = {success: 150, warning: 70, danger: 27};

export function solveTheme({seed, tint, targets}: Settings, mode: Mode): Theme {
  const picked = hexToOklch(seed);
  const hue = picked.h;
  const neutral = Math.min(tint, picked.c);
  const direction: Direction = mode === "light" ? "darker" : "lighter";
  const theme = {} as Theme;

  const solve = (role: Role, against: Role, key: TargetKey, color: {hue?: number; chroma: number; prefer?: number}) => {
    const solution = solveLightness({
      against: theme[against].hex,
      hue: color.hue ?? hue,
      chroma: color.chroma,
      target: targets[key],
      direction,
      prefer: color.prefer,
    });
    theme[role] = {
      hex: solution.hex,
      against,
      ratio: contrast(solution.hex, theme[against].hex),
      target: {key, value: targets[key]},
      reached: solution.reached,
      keptSeed: solution.hex === seed,
      hue: color.hue ?? hue,
      chroma: color.chroma,
    };
  };

  // The page is the one fixed point. Everything else is solved outward from it.
  theme.background = {
    hex: oklchToHex({l: mode === "light" ? 0.988 : 0.165, c: neutral, h: hue}),
    against: null,
    ratio: null,
    target: null,
    reached: true,
    keptSeed: false,
    hue,
    chroma: neutral,
  };
  solve("surface", "background", "surface", {chroma: neutral});

  // Surface is closer to the text than the page is, so passing on surface means passing on both.
  solve("border", "surface", "border", {chroma: neutral * 1.5});
  solve("foreground", "surface", "foreground", {chroma: neutral * 1.5});
  solve("muted", "surface", "muted", {chroma: neutral * 2});

  solve("primary", "background", "primary", {chroma: picked.c, prefer: picked.l});
  const primary = theme.primary.hex;
  const onPrimary = readableOn(primary, hue, picked.c);
  theme["primary-foreground"] = {
    hex: onPrimary,
    against: "primary",
    ratio: contrast(onPrimary, primary),
    target: null,
    reached: true,
    keptSeed: false,
    hue,
    chroma: hexToOklch(onPrimary).c,
  };

  // Hover steps away from the label so it only gets easier to read. Near black, white or the
  // edge of what screens can show, that step would vanish or wash out, so go the other way.
  const {l, c} = hexToOklch(primary);
  const away = hexToOklch(onPrimary).l > l ? -1 : 1;
  const shift = (amount: number) => oklchToHex({l: l + amount * away, c: picked.c, h: hue});
  const outward = shift(0.05);
  const inward = shift(l < 0.25 ? -0.12 : -0.07);
  const outwardWorks = l + 0.05 * away > 0.2 && l + 0.05 * away < 1 && hexToOklch(outward).c >= c * 0.7;
  const hover = outwardWorks || contrast(inward, onPrimary) < 4.5 ? outward : inward;
  theme["primary-hover"] = {
    hex: hover,
    against: "primary-foreground",
    ratio: contrast(hover, onPrimary),
    target: null,
    reached: true,
    keptSeed: false,
    hue,
    chroma: picked.c,
  };

  solve("primary-subtle", "background", "subtle", {chroma: Math.min(picked.c, 0.06)});
  // Links sit on both the tinted and plain surfaces. Solve against the harder one.
  const pageContrast = (role: Role) => contrast(theme[role].hex, theme.background.hex);
  const hardest = pageContrast("primary-subtle") > pageContrast("surface") ? "primary-subtle" : "surface";
  solve("primary-text", hardest, "link", {chroma: picked.c, prefer: picked.l});

  for (const role of ["success", "warning", "danger"] as const) {
    solve(role, "surface", "status", {hue: statusHues[role], chroma: role === "danger" ? 0.19 : 0.14});
  }
  return theme;
}

type Params = Record<string, string | string[] | undefined>;

/** Read settings from a shared URL. Anything missing or invalid falls back to the default. */
export function settingsFromParams(params: Params): Settings {
  const read = (key: string) => (typeof params[key] === "string" ? (params[key] as string) : undefined);
  const number = (key: string, fallback: number, min: number, max: number) => {
    const raw = read(key);
    const value = raw?.trim() ? Number(raw) : NaN;
    return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
  };
  return {
    seed: parseSeed(read("c")),
    tint: number("tint", defaultSettings.tint, 0, maxTint),
    targets: Object.fromEntries(
      targetKeys.map((key) => [key, number(key, targetSpecs[key].initial, targetSpecs[key].min, targetSpecs[key].max)])
    ) as Targets,
  };
}

const parseSeed = (raw?: string) => (raw && /^#?[0-9a-f]{6}$/i.test(raw) ? `#${raw.replace("#", "")}`.toUpperCase() : defaultSeed);

/** Only what differs from the defaults goes in the URL, so links stay short. */
export function settingsToQuery({seed, tint, targets}: Settings): string {
  const params = new URLSearchParams({c: seed.slice(1)});
  if (tint !== defaultSettings.tint) params.set("tint", String(tint));
  for (const key of targetKeys) {
    if (targets[key] !== defaultTargets[key]) params.set(key, String(targets[key]));
  }
  return params.toString();
}
