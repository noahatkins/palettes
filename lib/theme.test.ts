import assert from "node:assert/strict";
import {test} from "node:test";
import {contrast, distance, formatOklch, hexToOklch, oklchToHex, parseHex, readableOn, solveLightness} from "./color.ts";
import {exportTheme} from "./export.ts";
import {closestNamed, palettes} from "./palettes.ts";
import {defaultSettings, defaultTargets, roles, settingsFromParams, settingsToQuery, solveTheme} from "./theme.ts";

const named = palettes.flatMap((palette) => palette.colors.map((color) => color.color));
const edges = ["#000000", "#FFFFFF", "#FF0000", "#00FF00", "#0000FF", "#FFFF00", "#00FFFF", "#FF00FF", "#808080", "#010203"];
const seeds = [...named, ...edges];
const modes = ["light", "dark"] as const;

const parseOklch = (text: string) => {
  const [l, c, h] = text.match(/[\d.]+/g)!.map(Number);
  return oklchToHex({l, c, h});
};

test("matches published reference values", () => {
  assert.equal(contrast("#000000", "#FFFFFF").toFixed(2), "21.00");
  assert.equal(contrast("#777777", "#FFFFFF").toFixed(2), "4.48");
  const red = hexToOklch("#FF0000");
  assert.deepEqual([red.l.toFixed(3), red.c.toFixed(3), red.h.toFixed(1)], ["0.628", "0.258", "29.2"]);
});

test("exported oklch values convert back to the same hex", () => {
  for (const hex of seeds) {
    assert.equal(oklchToHex(hexToOklch(hex)), hex);
    assert.equal(parseOklch(formatOklch(hex)), hex);
    for (const mode of modes) {
      const theme = solveTheme({...defaultSettings, seed: hex}, mode);
      for (const role of roles) assert.equal(parseOklch(formatOklch(theme[role].hex)), theme[role].hex);
    }
  }
});

test("parses hex input", () => {
  assert.equal(parseHex(" abc "), "#AABBCC");
  assert.equal(parseHex("#2dd91a"), "#2DD91A");
  for (const bad of ["", "#12", "#1234", "zzzzzz", "#1234567"]) assert.equal(parseHex(bad), null);
});

test("solver lands on the target, not past it", () => {
  const {hex, reached} = solveLightness({against: "#FFFFFF", hue: 250, chroma: 0.1, target: 4.5, direction: "darker"});
  assert.ok(reached);
  const ratio = contrast(hex, "#FFFFFF");
  assert.ok(ratio >= 4.5 && ratio < 4.6, String(ratio));
});

test("solver reports targets no color can reach", () => {
  const {hex, reached} = solveLightness({against: "#777777", hue: 0, chroma: 0, target: 10, direction: "darker"});
  assert.equal(reached, false);
  assert.equal(hex, "#000000");
});

test("every theme from every color meets its targets in both modes", () => {
  for (const seed of seeds) {
    for (const mode of modes) {
      const theme = solveTheme({...defaultSettings, seed}, mode);
      for (const role of roles) {
        const {hex, against, target, reached} = theme[role];
        const label = `${seed} ${mode} ${role}`;
        assert.ok(reached, label);
        if (against && target) assert.ok(contrast(hex, theme[against].hex) >= target.value, label);
      }
      const on = theme["primary-foreground"].hex;
      assert.ok(contrast(on, theme.primary.hex) >= 4.5, `${seed} ${mode} label`);
      assert.ok(contrast(on, theme["primary-hover"].hex) >= 4.5, `${seed} ${mode} hover label`);
      assert.notEqual(theme["primary-hover"].hex, theme.primary.hex);
      for (const text of ["foreground", "muted", "primary-text", "success", "warning", "danger"] as const) {
        for (const base of ["background", "surface"] as const) {
          assert.ok(contrast(theme[text].hex, theme[base].hex) >= 4.5, `${seed} ${mode} ${text} on ${base}`);
        }
      }
    }
  }
});

test("a color that already passes is left alone", () => {
  const theme = solveTheme({...defaultSettings, seed: "#0171B7"}, "light");
  assert.equal(theme.primary.hex, "#0171B7");
  assert.ok(theme.primary.keptSeed);
});

test("every swatch gets a readable label", () => {
  for (const hex of seeds) assert.ok(contrast(readableOn(hex), hex) >= 4.5, hex);
});

test("rows of the chart are a contrast ladder across every family", () => {
  for (const a of palettes) {
    for (const b of palettes) {
      a.colors.forEach((light, i) => {
        b.colors.forEach((dark, j) => {
          const ratio = contrast(light.color, dark.color);
          if (j - i >= 5) assert.ok(ratio >= 4.5, `${light.name} and ${dark.name}: ${ratio}`);
          if (j - i === 4) assert.ok(ratio >= 3, `${light.name} and ${dark.name}: ${ratio}`);
        });
      });
    }
  }
});

test("no two named colors share a name or look the same", () => {
  assert.equal(new Set(palettes.flatMap((palette) => palette.colors.map((color) => color.name))).size, 90);
  named.forEach((a, i) => named.slice(i + 1).forEach((b) => assert.ok(distance(a, b) > 1, `${a} ${b}`)));
});

test("closest named color finds exact matches", () => {
  for (const hex of named) assert.equal(closestNamed(hex).distance, 0);
  assert.equal(distance("#123456", "#123456"), 0);
});

test("settings survive a round trip through the URL, and bad input is ignored", () => {
  const settings = {seed: "#FF129C", tint: 0.02, targets: {...defaultTargets, muted: 7, border: 2}};
  assert.deepEqual(settingsFromParams(Object.fromEntries(new URLSearchParams(settingsToQuery(settings)))), settings);
  assert.deepEqual(settingsFromParams({c: "</style>", tint: "x", muted: "", border: ["2", "3"]}), defaultSettings);
  assert.equal(settingsFromParams({muted: "999"}).targets.muted, 14);
});

test("exports define every role", () => {
  const themes = {light: solveTheme(defaultSettings, "light"), dark: solveTheme(defaultSettings, "dark")};
  for (const target of ["css", "tailwind4", "tailwind3"] as const) {
    const [css, config] = exportTheme(themes, target, "oklch");
    for (const role of roles) {
      assert.equal(css.code.split(`  --${role}: `).length - 1, 2, `${target} ${role}`);
      if (target === "tailwind4") assert.ok(css.code.includes(`--color-${role}: var(--${role});`));
      if (target === "tailwind3") assert.ok(config.code.includes(`"${role}": "rgb(var(--${role}) / <alpha-value>)"`));
    }
  }
});
