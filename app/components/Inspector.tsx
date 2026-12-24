"use client";

import Curve from "@/app/components/Curve";
import {contrast} from "@/lib/color";
import {defaultTargets, maxTint, roles, type Mode, type Role, type Settings, type TargetKey, targetSpecs, type Theme} from "@/lib/theme";

const info: Record<Role, {title: string; use: string}> = {
  background: {title: "Background", use: "The page. Everything else is solved outward from here."},
  surface: {title: "Surface", use: "Cards and panels, one small step off the page."},
  border: {title: "Border", use: "Dividers and outlines."},
  foreground: {title: "Foreground", use: "Headings and body text."},
  muted: {title: "Muted", use: "Secondary text that still has to be readable."},
  primary: {title: "Primary", use: "Buttons and fills."},
  "primary-hover": {title: "Primary hover", use: "One step from primary, keeping the label readable."},
  "primary-foreground": {title: "Primary foreground", use: "Labels on primary. Near-white or near-black, whichever reads."},
  "primary-subtle": {title: "Primary subtle", use: "Tinted fill for tags and selected rows."},
  "primary-text": {title: "Primary text", use: "Links, and labels on the subtle tint."},
  success: {title: "Success", use: "A fixed green, solved for text."},
  warning: {title: "Warning", use: "A fixed amber, solved for text."},
  danger: {title: "Danger", use: "A fixed red, solved for text."},
};

type Props = {
  theme: Theme;
  mode: Mode;
  settings: Settings;
  colorName: string;
  selected: Role;
  onSelect: (role: Role) => void;
  onHighlight: (role: Role | null) => void;
  onTarget: (key: TargetKey, value: number) => void;
  onTint: (value: number) => void;
};

function explain({theme, mode, settings, colorName, selected}: Pick<Props, "theme" | "mode" | "settings" | "colorName" | "selected">) {
  const solved = theme[selected];
  if (!solved.target || !solved.against) return null;
  const against = info[solved.against].title.toLowerCase();
  const target = `${Number(solved.target.value.toFixed(2))}:1`;
  if (!solved.reached) return `Nothing at this hue reaches ${target} on ${against}. This is as close as it gets.`;
  if (selected === "primary" || selected === "primary-text") {
    if (solved.keptSeed) return `${colorName} already clears ${target} on ${against}, so it's used exactly as picked.`;
    const before = contrast(settings.seed, theme[solved.against].hex).toFixed(1);
    return `${colorName} only gets ${before}:1 on ${against}, so it was made ${mode === "light" ? "darker" : "lighter"} until it reached ${target}.`;
  }
  return `The nearest lightness to ${against} that reaches ${target}.`;
}

export default function Inspector(props: Props) {
  const {theme, settings, selected, onSelect, onHighlight, onTarget, onTint} = props;
  const solved = theme[selected];
  const spec = solved.target && targetSpecs[solved.target.key];

  const setTarget = (value: number) => {
    if (!solved.target || !spec) return;
    const stepped = Number((Math.round(value / spec.step) * spec.step).toFixed(2));
    onTarget(solved.target.key, Math.min(spec.max, Math.max(spec.min, stepped)));
  };

  return (
    <div>
      <div className="p-5 xl:min-h-[424px]">
        <h2 className="display text-3xl">{info[selected].title}</h2>
        <p className="mb-4 mt-2 text-sm text-dim">{explain(props) ?? info[selected].use}</p>

        {solved.against && (
          <Curve
            hex={solved.hex}
            againstHex={theme[solved.against].hex}
            hue={solved.hue}
            chroma={solved.chroma}
            target={solved.target?.value ?? null}
            onTarget={setTarget}
          />
        )}

        {solved.target && spec && (
          <div className="mt-3">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="target">Target contrast{solved.target.key === "status" && " for all three states"}</label>
              <span className="flex items-center gap-3">
                {solved.target.value !== defaultTargets[solved.target.key] && (
                  <button type="button" className="text-dim underline underline-offset-2 hover:text-ink" onClick={() => setTarget(spec.initial)}>
                    Reset
                  </button>
                )}
                <output htmlFor="target" className="font-semibold">
                  {solved.target.value}:1
                </output>
              </span>
            </div>
            <input
              id="target"
              type="range"
              className="mt-1"
              min={spec.min}
              max={spec.max}
              step={spec.step}
              value={solved.target.value}
              onChange={(event) => setTarget(Number(event.target.value))}
            />
          </div>
        )}

        {selected === "background" && (
          <div>
            <label htmlFor="tint" className="text-sm">
              How much of your color the neutrals pick up
            </label>
            <input
              id="tint"
              type="range"
              className="mt-1"
              min={0}
              max={maxTint}
              step={0.001}
              value={settings.tint}
              aria-valuetext={`${Math.round((settings.tint / maxTint) * 100)}%`}
              onChange={(event) => onTint(Number(event.target.value))}
            />
          </div>
        )}
      </div>

      <ul onPointerLeave={() => onHighlight(null)}>
        {roles.map((role) => {
          const {hex, ratio, reached} = theme[role];
          return (
            <li key={role}>
              <button
                type="button"
                aria-pressed={role === selected}
                onClick={() => onSelect(role)}
                onPointerEnter={() => onHighlight(role)}
                onFocus={(event) => event.target.matches(":focus-visible") && onHighlight(role)}
                onBlur={() => onHighlight(null)}
                className={`flex h-9 w-full items-center gap-3 pr-5 text-left text-sm ${role === selected ? "bg-ink font-semibold text-page" : "hover:bg-well"}`}
              >
                <span aria-hidden className="w-12 self-stretch" style={{background: hex, boxShadow: `0 1px 0 ${hex}`}} />
                {info[role].title}
                <span className={`ml-auto font-normal ${role === selected ? "" : "text-dim"}`}>{hex}</span>
                <span className="w-12 text-right font-normal">
                  {ratio === null ? "" : `${ratio.toFixed(1)}:1`}
                  {!reached && <span className="sr-only"> misses target</span>}
                  {!reached && <span aria-hidden>*</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
