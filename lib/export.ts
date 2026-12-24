import {formatOklch, hexToRgb} from "./color.ts";
import {roles, type Theme} from "./theme.ts";

export type ExportTarget = "css" | "tailwind4" | "tailwind3";
export type ValueFormat = "oklch" | "hex";
export type ExportFile = {name: string; code: string};
type Themes = {light: Theme; dark: Theme};

const block = (selector: string, theme: Theme, value: (hex: string) => string) =>
  `${selector} {\n${roles.map((role) => `  --${role}: ${value(theme[role].hex)};`).join("\n")}\n}`;

function variables(themes: Themes, value: (hex: string) => string) {
  return `${block(":root", themes.light, value)}\n\n${block(".dark", themes.dark, value)}`;
}

export function exportTheme(themes: Themes, target: ExportTarget, format: ValueFormat): ExportFile[] {
  const value = format === "oklch" ? formatOklch : (hex: string) => hex.toLowerCase();

  if (target === "css") return [{name: "theme.css", code: `${variables(themes, value)}\n`}];

  if (target === "tailwind4") {
    const mapped = roles.map((role) => `  --color-${role}: var(--${role});`).join("\n");
    return [
      {
        name: "globals.css",
        code: `@import "tailwindcss";\n\n@custom-variant dark (&:where(.dark, .dark *));\n\n${variables(themes, value)}\n\n@theme inline {\n${mapped}\n}\n`,
      },
    ];
  }

  // Tailwind 3 needs bare channels for opacity utilities such as bg-primary/50.
  const channels = (hex: string) => hexToRgb(hex).join(" ");
  const colors = roles.map((role) => `        "${role}": "rgb(var(--${role}) / <alpha-value>)",`).join("\n");
  return [
    {
      name: "globals.css",
      code: `@tailwind base;\n@tailwind components;\n@tailwind utilities;\n\n${variables(themes, channels)}\n`,
    },
    {
      name: "tailwind.config.js",
      code: `/** @type {import('tailwindcss').Config} */\nmodule.exports = {\n  darkMode: "class",\n  content: ["./app/**/*.{js,ts,jsx,tsx}", "./src/**/*.{js,ts,jsx,tsx}"],\n  theme: {\n    extend: {\n      colors: {\n${colors}\n      },\n    },\n  },\n};\n`,
    },
  ];
}
