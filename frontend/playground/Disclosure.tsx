"use client";

import { useId, useState, type ReactNode } from "react";

/**
 * Disclosure (show/hide), built by hand against the WAI-ARIA APG "Disclosure" pattern:
 * https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/
 *
 * - a real <button> toggles it, so Enter and Space work and it is in the Tab order
 * - aria-expanded reflects the state, aria-controls points at the content
 * - hidden content uses the `hidden` attribute so it is not read or focusable
 */
export type DisclosureProps = {
  summary: string;
  children: ReactNode;
  defaultOpen?: boolean;
};

export default function Disclosure({ summary, children, defaultOpen = false }: DisclosureProps) {
  const contentId = useId();
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded border border-line bg-white">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={contentId}
          onClick={() => setOpen((o) => !o)}
          className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left font-medium"
        >
          {summary}
          <span aria-hidden="true" className={`transition-transform ${open ? "rotate-90" : ""}`}>
            ▸
          </span>
        </button>
      </h3>
      <div id={contentId} hidden={!open} className="border-t border-line px-4 py-3 text-muted">
        {children}
      </div>
    </div>
  );
}
