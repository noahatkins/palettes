"use client";

import {useEffect, useState} from "react";
import CopyButton from "@/app/components/CopyButton";
import {contrast, formatOklch, formatRgb, parseHex, readableOn} from "@/lib/color";
import {closestNamed, type NamedColor, palettes} from "@/lib/palettes";

export default function Picker({seed, onPick}: {seed: string; onPick: (hex: string) => void}) {
  const [draft, setDraft] = useState(seed);
  const [probe, setProbe] = useState<NamedColor | null>(null);
  const closest = closestNamed(seed);
  const isNamed = closest.distance === 0;
  const invalid = parseHex(draft) === null;

  useEffect(() => setDraft(seed), [seed]);

  const type = (value: string) => {
    setDraft(value);
    // Wait for all six digits while typing; "#abc" is expanded on blur.
    const hex = parseHex(value);
    if (hex && value.trim().replace("#", "").length === 6) onPick(hex);
  };
  const finish = () => {
    const hex = parseHex(draft);
    if (hex) onPick(hex);
    setDraft(hex ?? seed);
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex min-h-[260px] flex-col p-5" style={{background: seed, color: readableOn(seed)}}>
        <h1 className="text-sm font-semibold">Palettes</h1>
        <p className="display mt-auto text-6xl">{isNamed ? closest.named.name : "Your color"}</p>
        <p className="mt-2 text-sm">
          {invalid ? (
            "Enter a hex color, like #229539."
          ) : isNamed ? (
            closest.palette.title
          ) : (
            <>
              Closest to{" "}
              <button type="button" className="underline underline-offset-2" onClick={() => onPick(closest.named.color)}>
                {closest.named.name}
              </button>
            </>
          )}
        </p>
        <div className="mt-4 flex items-end gap-3 text-sm sm:gap-4">
          <input
            aria-label="Hex color"
            value={draft}
            spellCheck={false}
            autoComplete="off"
            aria-invalid={invalid}
            onChange={(event) => type(event.target.value)}
            onBlur={finish}
            onKeyDown={(event) => event.key === "Enter" && finish()}
            className="h-8 w-20 border-b-2 sm:w-24 border-current bg-transparent text-base font-semibold focus-visible:outline-offset-2"
          />
          <label className="relative flex h-8 cursor-pointer items-center font-medium underline-offset-4 hover:underline has-[:focus-visible]:underline">
            Choose
            <input
              type="color"
              aria-label="Choose any color"
              value={seed.toLowerCase()}
              onChange={(event) => onPick(event.target.value.toUpperCase())}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>
          <span className="ml-auto flex gap-2 sm:gap-4">
            {[
              {name: "Hex", text: seed},
              {name: "RGB", text: formatRgb(seed)},
              {name: "OKLCH", text: formatOklch(seed)},
            ].map(({name, text}) => (
              <CopyButton key={name} text={text} label={`Copy ${text}`} className="h-8 min-w-11 text-right font-medium underline-offset-4 hover:underline">
                {name}
              </CopyButton>
            ))}
          </span>
        </div>
      </div>

      <div
        role="radiogroup"
        aria-label="Named colors"
        className="grid min-h-[396px] flex-1 auto-cols-fr grid-flow-col grid-rows-9"
        onPointerLeave={() => setProbe(null)}
      >
        {palettes.flatMap((palette) =>
          palette.colors.map((named) => (
            <label
              key={named.color}
              onPointerEnter={() => setProbe(named)}
              className="flex cursor-pointer items-center justify-center has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-4 has-[:focus-visible]:outline-current"
              // Cells rarely land on whole pixels. Bleeding a pixel of the same color closes the hairline gaps.
              style={{background: named.color, color: readableOn(named.color), boxShadow: `1px 1px 0 ${named.color}`}}
            >
              <input
                type="radio"
                name="color"
                aria-label={`${named.name}, ${palette.title}`}
                className="sr-only"
                checked={seed === named.color}
                onChange={() => onPick(named.color)}
              />
              {seed === named.color && <span aria-hidden className="h-2.5 w-2.5 bg-current" />}
            </label>
          ))
        )}
      </div>

      <p className="flex h-11 shrink-0 items-center gap-3 px-5 text-sm">
        {probe ? (
          <>
            <span className="font-medium">{probe.name}</span>
            <span className="text-dim">{probe.color}</span>
            <span className="ml-auto text-dim">{contrast(probe.color, seed).toFixed(1)}:1 with yours</span>
          </>
        ) : (
          <span className="text-dim">Any two colors five rows apart are readable together.</span>
        )}
      </p>
    </div>
  );
}
