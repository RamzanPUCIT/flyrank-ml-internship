"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";

/**
 * Tabs, built by hand against the WAI-ARIA APG "Tabs" pattern (automatic activation):
 * https://www.w3.org/WAI/ARIA/apg/patterns/tabs/
 *
 * - role="tablist" (named), role="tab" with aria-selected + aria-controls, role="tabpanel"
 * - roving tabindex: only the selected tab is in the Tab order
 * - ArrowLeft / ArrowRight move and wrap, Home / End jump; the focused tab is selected
 * - Tab from the tab list moves into the visible panel (tabIndex=0)
 */
export type TabItem = {
  id: string;
  label: string;
  content: ReactNode;
};

export type TabsProps = {
  label: string;
  items: TabItem[];
  defaultTabId?: string;
};

export default function Tabs({ label, items, defaultTabId }: TabsProps) {
  const baseId = useId();
  const [selectedId, setSelectedId] = useState<string>(defaultTabId ?? items[0]?.id ?? "");
  const tabRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  function select(index: number) {
    const item = items[(index + items.length) % items.length];
    setSelectedId(item.id);
    tabRefs.current.get(item.id)?.focus();
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const keys: Record<string, () => void> = {
      ArrowRight: () => select(index + 1),
      ArrowLeft: () => select(index - 1),
      Home: () => select(0),
      End: () => select(items.length - 1),
    };
    const action = keys[event.key];
    if (action) {
      event.preventDefault();
      action();
    }
  }

  return (
    <div>
      <div role="tablist" aria-label={label} className="flex gap-1 border-b border-line">
        {items.map((item, index) => {
          const selected = item.id === selectedId;
          return (
            <button
              key={item.id}
              ref={(el) => {
                if (el) tabRefs.current.set(item.id, el);
                else tabRefs.current.delete(item.id);
              }}
              type="button"
              role="tab"
              id={`${baseId}-tab-${item.id}`}
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${item.id}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setSelectedId(item.id)}
              onKeyDown={(e) => onKeyDown(e, index)}
              className={`-mb-px border-b-2 px-3 py-2 text-sm ${
                selected ? "border-brand-700 font-semibold text-brand-900" : "border-transparent text-muted"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
      {items.map((item) => (
        <div
          key={item.id}
          role="tabpanel"
          id={`${baseId}-panel-${item.id}`}
          aria-labelledby={`${baseId}-tab-${item.id}`}
          tabIndex={0}
          hidden={item.id !== selectedId}
          className="py-4"
        >
          {item.content}
        </div>
      ))}
    </div>
  );
}
