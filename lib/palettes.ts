import {distance} from "./color.ts";
import {families} from "./palettes.data.ts";

export type NamedColor = {name: string; color: string};
export type Palette = {id: string; title: string; colors: NamedColor[]};

export const palettes: Palette[] = families;

/** Black became the dark end of grey, so its old links go there. */
export const findPalette = (id: string) => {
  const wanted = id.toLowerCase() === "black" ? "grey" : id.toLowerCase();
  return palettes.find((palette) => palette.id === wanted);
};

/** The named color that looks most like this one, and how far away it is. */
export function closestNamed(hex: string) {
  let best = {palette: palettes[0], named: palettes[0].colors[0], distance: Infinity};
  for (const palette of palettes) {
    for (const named of palette.colors) {
      const d = distance(hex, named.color);
      if (d < best.distance) best = {palette, named, distance: d};
    }
  }
  return best;
}
