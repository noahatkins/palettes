"use client";

import {useTheme} from "next-themes";
import {useEffect, useMemo, useState} from "react";
import CopyButton from "@/app/components/CopyButton";
import ExportPanel from "@/app/components/ExportPanel";
import Inspector from "@/app/components/Inspector";
import Picker from "@/app/components/Picker";
import Preview from "@/app/components/Preview";
import Tabs from "@/app/components/Tabs";
import type {ExportTarget, ValueFormat} from "@/lib/export";
import {closestNamed} from "@/lib/palettes";
import {type Role, roles, type Settings, settingsToQuery, solveTheme, type Theme} from "@/lib/theme";

const declarations = (theme: Theme) => roles.map((role) => `--${role}:${theme[role].hex}`).join(";");

export default function Solver({initial}: {initial: Settings}) {
  const {resolvedTheme, setTheme} = useTheme();
  const [mounted, setMounted] = useState(false);
  const [settings, setSettings] = useState(initial);
  const [view, setView] = useState<"preview" | ExportTarget>("preview");
  const [format, setFormat] = useState<ValueFormat>("oklch");
  const [selected, setSelected] = useState<Role>("primary");
  const [highlight, setHighlight] = useState<Role | null>(null);

  const themes = useMemo(() => ({light: solveTheme(settings, "light"), dark: solveTheme(settings, "dark")}), [settings]);
  const query = settingsToQuery(settings);
  const closest = closestNamed(settings.seed);
  const colorName = closest.distance === 0 ? closest.named.name : settings.seed;

  // The server can't know the visitor's theme, so assume light until mounted.
  const mode = mounted && resolvedTheme === "dark" ? "dark" : "light";
  useEffect(() => setMounted(true), []);

  // Wait for a pause: browsers limit how often the address can change, and dragging is constant.
  useEffect(() => {
    const timer = setTimeout(() => window.history.replaceState(null, "", `?${query}`), 250);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <main className="grid min-h-screen lg:grid-cols-[400px_minmax(0,1fr)] xl:h-screen xl:grid-cols-[400px_minmax(0,1fr)_340px]">
      <style>{`.solved{${declarations(themes.light)}}.dark .solved{${declarations(themes.dark)}}`}</style>

      <section aria-label="Pick a color" className="lg:sticky lg:top-0 lg:row-span-2 lg:h-screen lg:overflow-y-auto xl:row-span-1">
        <Picker seed={settings.seed} onPick={(seed) => setSettings((now) => ({...now, seed}))} />
      </section>

      <section aria-label="Theme" className="flex min-w-0 flex-col xl:min-h-0">
        <div className="flex shrink-0 flex-wrap justify-between">
          <Tabs
            label="View"
            value={view}
            onChange={setView}
            options={[
              {value: "preview", label: "Preview"},
              {value: "tailwind4", label: "Tailwind 4"},
              {value: "tailwind3", label: "Tailwind 3"},
              {value: "css", label: "CSS"},
            ]}
          />
          <div className="flex text-sm font-medium">
            <CopyButton text={() => `${window.location.origin}/?${query}`} label="Copy link to this theme" className="h-11 px-3 hover:bg-well sm:px-4">
              Copy link
            </CopyButton>
            <button type="button" onClick={() => setTheme(mode === "dark" ? "light" : "dark")} className="h-11 px-3 hover:bg-well sm:px-4">
              {mode === "dark" ? "Light" : "Dark"}
            </button>
          </div>
        </div>
        <div className="flex-1 xl:min-h-0 xl:overflow-y-auto">
          {view === "preview" ? (
            <Preview colorName={colorName} highlight={highlight} onInspect={setSelected} />
          ) : (
            <ExportPanel themes={themes} target={view} format={format} onFormat={setFormat} />
          )}
        </div>
      </section>

      <section aria-label="Solved colors" className="xl:overflow-y-auto">
        <Inspector
          theme={themes[mode]}
          mode={mode}
          settings={settings}
          colorName={colorName}
          selected={selected}
          onSelect={setSelected}
          onHighlight={setHighlight}
          onTarget={(key, value) => setSettings((now) => ({...now, targets: {...now.targets, [key]: value}}))}
          onTint={(tint) => setSettings((now) => ({...now, tint}))}
        />
      </section>
    </main>
  );
}
