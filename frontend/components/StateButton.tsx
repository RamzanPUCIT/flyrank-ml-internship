"use client";

import { useEffect, useRef, useState } from "react";

export type ButtonState = "idle" | "loading" | "success" | "error";

export type StateButtonProps = {
  label: string;
  loadingLabel: string;
  successLabel: string;
  errorLabel: string;
  /** The async work. Resolve = success, reject = error. */
  action: () => Promise<void>;
  disabled?: boolean;
  /** How long success stays on screen before going back to idle (ms). */
  successHoldMs?: number;
  variant?: "primary" | "secondary";
};

/**
 * A button that shows its whole lifecycle: idle → hover/focus → press → loading → success | error → idle.
 * Only transform and opacity animate (compositor-friendly). Each layer is always mounted and cross-fades,
 * so a state change is never a snap. Clicks during loading are ignored; a click during success starts a
 * new run and cancels the pending reset (interruptible). Reduced motion keeps colour and text, drops movement.
 */
export default function StateButton({
  label,
  loadingLabel,
  successLabel,
  errorLabel,
  action,
  disabled = false,
  successHoldMs = 1200,
  variant = "primary",
}: StateButtonProps) {
  const [state, setState] = useState<ButtonState>("idle");
  const runId = useRef(0);
  const resetTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(resetTimer.current), []);

  async function handleClick() {
    if (disabled || state === "loading") return;
    clearTimeout(resetTimer.current);
    const id = ++runId.current;
    setState("loading");
    try {
      await action();
      if (id !== runId.current) return;
      setState("success");
      resetTimer.current = setTimeout(() => {
        if (id === runId.current) setState("idle");
      }, successHoldMs);
    } catch {
      if (id !== runId.current) return;
      setState("error");
    }
  }

  const tone =
    state === "success"
      ? "bg-brand-600 text-white"
      : state === "error"
        ? "bg-danger text-white"
        : variant === "primary"
          ? "bg-brand-700 text-white hover:bg-brand-900"
          : "bg-white text-ink border border-line hover:bg-brand-50";

  const layer = (active: boolean, from: "up" | "down") =>
    `absolute inset-0 flex items-center justify-center gap-2 transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:transition-opacity motion-reduce:duration-100 ${
      active
        ? "opacity-100 translate-y-0"
        : `opacity-0 motion-reduce:translate-y-0 ${from === "up" ? "-translate-y-2" : "translate-y-2"}`
    }`;

  const shown = state === "error" ? "error" : state;

  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled}
        aria-busy={state === "loading"}
        aria-disabled={state === "loading" || undefined}
        data-state={state}
        className={`relative h-11 min-w-44 overflow-hidden rounded-md px-5 font-medium select-none
          transition-[background-color,transform,box-shadow] duration-150 ease-out
          active:scale-[0.97] active:duration-75 motion-reduce:active:scale-100
          disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100
          ${state === "error" ? "motion-safe:animate-[shake_400ms_cubic-bezier(0.36,0.07,0.19,0.97)_1]" : ""}
          ${tone}`}
      >
        {/* invisible sizer keeps the width stable: no layout shift between states */}
        <span aria-hidden="true" className="invisible">
          {[label, loadingLabel, successLabel, errorLabel].sort((a, b) => b.length - a.length)[0]}
        </span>
        <span aria-hidden={shown !== "idle"} className={layer(shown === "idle", "up")}>
          {label}
        </span>
        <span aria-hidden={shown !== "loading"} className={layer(shown === "loading", "down")}>
          <span className="size-4 rounded-full border-2 border-white/40 border-t-white motion-safe:animate-spin motion-reduce:border-t-white/40" />
          {loadingLabel}
        </span>
        <span aria-hidden={shown !== "success"} className={layer(shown === "success", "down")}>
          <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true">
            <path
              d="M3 8.5l3 3 7-7"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              className={`[stroke-dasharray:1] transition-[stroke-dashoffset] duration-300 ease-out delay-100 motion-reduce:transition-none ${
                shown === "success" ? "[stroke-dashoffset:0]" : "[stroke-dashoffset:1]"
              }`}
            />
          </svg>
          {successLabel}
        </span>
        <span aria-hidden={shown !== "error"} className={layer(shown === "error", "down")}>
          <span aria-hidden="true">↻</span> {errorLabel}
        </span>
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {state === "loading" ? loadingLabel : state === "success" ? successLabel : state === "error" ? errorLabel : ""}
      </span>
    </span>
  );
}
