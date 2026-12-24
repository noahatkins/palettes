import {notFound, redirect} from "next/navigation";
import {findPalette} from "@/lib/palettes";

/** Palettes used to have their own pages. Keep old links working by opening the solver on that family. */
export default async function PalettePage({params}: {params: Promise<{palette: string}>}) {
  const palette = findPalette((await params).palette);
  if (!palette) notFound();
  redirect(`/?c=${palette.colors[4].color.slice(1)}`);
}
