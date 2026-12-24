"use client";

import {type ReactNode, useEffect, useRef, useState} from "react";

type Props = {text: string | (() => string); label: string; className?: string; children: ReactNode};

export default function CopyButton({text, label, className = "", children}: Props) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(typeof text === "function" ? text() : text);
      setState("copied");
    } catch {
      setState("failed");
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), 1500);
  };

  // The message sits on top of the label, so the button never changes size.
  return (
    <button type="button" onClick={copy} aria-label={label} className={`relative text-left ${className}`}>
      <span className={state === "idle" ? "" : "invisible"}>{children}</span>
      <span role="status" className="absolute inset-0 flex items-center justify-center whitespace-nowrap">
        {state === "copied" ? "Copied" : state === "failed" ? "Blocked" : ""}
      </span>
    </button>
  );
}
