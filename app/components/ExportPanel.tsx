"use client";

import CopyButton from "@/app/components/CopyButton";
import Tabs from "@/app/components/Tabs";
import {exportTheme, type ExportTarget, type ValueFormat} from "@/lib/export";
import type {Theme} from "@/lib/theme";

const notes: Record<ExportTarget, string> = {
  tailwind4: "Paste over your globals.css, then use classes like bg-primary and text-muted.",
  tailwind3: "Two files. Opacity classes like bg-primary/50 work too.",
  css: "Use anywhere with var(--primary). Add the dark class to <html> to switch modes.",
};

type Props = {themes: {light: Theme; dark: Theme}; target: ExportTarget; format: ValueFormat; onFormat: (format: ValueFormat) => void};

export default function ExportPanel({themes, target, format, onFormat}: Props) {
  return (
    <div className="p-5">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="max-w-md text-sm text-dim">{notes[target]}</p>
        {target !== "tailwind3" && (
          <Tabs
            label="Color format"
            value={format}
            onChange={onFormat}
            options={[
              {value: "oklch", label: "OKLCH"},
              {value: "hex", label: "Hex"},
            ]}
          />
        )}
      </div>
      {exportTheme(themes, target, format).map((file) => (
        <section key={file.name} className="mt-5 bg-well">
          <div className="flex items-center justify-between pl-4">
            <h3 className="text-sm font-semibold">{file.name}</h3>
            <CopyButton text={file.code} label={`Copy ${file.name}`} className="h-11 bg-ink px-6 text-sm font-medium text-page">
              Copy
            </CopyButton>
          </div>
          <pre tabIndex={0} className="overflow-x-auto p-4 font-mono text-xs leading-relaxed">
            {file.code}
          </pre>
        </section>
      ))}
    </div>
  );
}
