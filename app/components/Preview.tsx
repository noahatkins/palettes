"use client";

import type {MouseEvent} from "react";
import {roles, type Role} from "@/lib/theme";

type Props = {colorName: string; highlight: Role | null; onInspect: (role: Role) => void};

const shops = [
  {name: "Elm Street", stock: "14 in stock", role: "success"},
  {name: "Harbour Road", stock: "Last 2 tins", role: "warning"},
  {name: "Mill Lane", stock: "Sold out", role: "danger"},
] as const;

/** A paint shop painted only with solved variables. Clicking any part inspects the color it uses. */
export default function Preview({colorName, highlight, onInspect}: Props) {
  const inspect = (event: MouseEvent) => {
    const role = (event.target as Element).closest<HTMLElement>("[data-role]")?.dataset.role;
    if (role && (roles as readonly string[]).includes(role)) onInspect(role as Role);
  };
  const part = (role: Role) => ({
    "data-role": role,
    style: highlight === role ? {outline: "2px solid var(--foreground)", outlineOffset: 2} : undefined,
  });

  return (
    <div
      {...part("background")}
      style={undefined}
      onClick={inspect}
      role="region"
      aria-label="Theme preview"
      className="solved flex min-h-full cursor-default flex-col bg-[var(--background)] text-[var(--foreground)]"
    >
      <div className="flex items-baseline gap-5 px-6 py-5 text-sm">
        <span {...part("foreground")} className="mr-auto text-base font-bold">
          Second Coat
        </span>
        <span {...part("primary-text")} className="font-medium text-[var(--primary-text)]">
          Paint
        </span>
        <span {...part("muted")} className="text-[var(--muted)]">
          Primer
        </span>
        <span {...part("muted")} className="text-[var(--muted)]">
          Brushes
        </span>
      </div>

      <div className="grid flex-1 sm:grid-cols-2">
        <div {...part("primary")} className="flex min-h-[280px] flex-col justify-end bg-[var(--primary)] p-6">
          <span {...part("primary-foreground")} className="text-[var(--primary-foreground)]">
            <span className="display block text-6xl xl:text-7xl">{colorName}</span>
            <span className="mt-3 block text-sm">Exterior satin</span>
          </span>
        </div>

        <div {...part("surface")} className="flex flex-col justify-center bg-[var(--surface)] p-6">
          <p className="display text-4xl">
            <span {...part("foreground")}>$38 a tin</span>
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
            <span {...part("muted")}>Covers 14 m² per litre. Dry to the touch in two hours, ready for a second coat in six.</span>
          </p>

          <div className="mt-6 grid grid-cols-3 gap-2 text-center text-sm font-medium">
            <div {...part("border")} className="border border-[var(--border)] py-2.5">
              1 L
            </div>
            <div {...part("primary-subtle")} className="bg-[var(--primary-subtle)] py-2.5">
              <span {...part("primary-text")} className="text-[var(--primary-text)]">
                2.5 L
              </span>
            </div>
            <div {...part("border")} className="border border-[var(--border)] py-2.5">
              5 L
            </div>
          </div>

          <div className="mt-2 text-center text-sm font-semibold">
            <div {...part("primary")} className="bg-[var(--primary)] py-3 hover:bg-[var(--primary-hover)]">
              <span {...part("primary-foreground")} className="text-[var(--primary-foreground)]">
                Add to basket
              </span>
            </div>
            <div {...part("primary-hover")} className="mt-2 bg-[var(--primary-hover)] py-3">
              <span {...part("primary-foreground")} className="text-[var(--primary-foreground)]">
                Add to basket, hovered
              </span>
            </div>
          </div>

          <p className="mt-5 text-sm">
            <span {...part("primary-text")} className="font-medium text-[var(--primary-text)] underline underline-offset-4">
              Order a sample card
            </span>
          </p>
        </div>
      </div>

      <div className="px-6 py-5 text-sm">
        {shops.map(({name, stock, role}, index) => (
          <div key={name} className={`flex justify-between py-3 ${index ? "border-t border-[var(--border)]" : ""}`}>
            <span {...part("foreground")} className="font-medium">
              {name}
            </span>
            <span {...part(role)} style={{...part(role).style, color: `var(--${role})`}} className="font-medium">
              {stock}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
