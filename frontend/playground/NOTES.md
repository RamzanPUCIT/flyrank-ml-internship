# FE-05 notes: my components vs shadcn/ui

I built `Modal.tsx`, `Tabs.tsx` and `Disclosure.tsx` by hand from the WAI-ARIA APG patterns, then added
shadcn/ui's `dialog` and `tabs` (in `components/ui/`) and read their source and the Radix primitives under them.
Live side by side at `/playground`.

**How shadcn got in:** `npx shadcn add dialog tabs` could not reach the registry from my build machine
(ui.shadcn.com was blocked), so I copied `dialog.tsx`, `tabs.tsx` and `button.tsx` from the official
`shadcn-ui/ui` repo (`apps/v4/registry/new-york-v4/ui`, commit `c666d3c`), which are the files the CLI writes,
and installed the same dependencies with npm (`radix-ui`, `lucide-react`, `class-variance-authority`, `clsx`, `tailwind-merge`).

## What I checked (keyboard only, real browser, plus 30 Vitest tests)

- Modal: Enter opens it, focus lands on **Cancel**, Tab and Shift+Tab wrap between Cancel and Delete, Escape closes and focus returns to "Delete product…". The rest of the page is `inert` while it is open.
- Tabs: ArrowRight/ArrowLeft move and wrap, Home/End jump, only the selected tab is in the Tab order, Tab goes into the panel.
- Disclosure: Enter and Space toggle it; `aria-expanded` stays in sync; hidden content is not focusable.

## What shadcn (Radix) handles that I missed

1. **Right-to-left arrow keys.** Radix `RovingFocusGroup` runs `getDirectionAwareKey(key, dir)`, so in `dir="rtl"` ArrowLeft means "next". My tabs always treat ArrowRight as next, which is backwards for an Urdu interface, and this app has Urdu users.
2. **Only the top layer closes on Escape.** Radix `DismissableLayer` keeps a stack of layers and ignores Escape unless `isHighestLayer`. My modal listens on `document`, so a confirm dialog opened from inside another dialog would close **both** with one Escape.
3. **Hidden elements in the focus trap.** Radix `FocusScope` skips focusables that are `display: none` or `visibility: hidden` (`isHidden()`). My `FOCUSABLE` selector does not, so if a dialog contains a hidden button, Tab can move to an element nobody can see.
4. **Focus guards.** Radix adds `<span data-radix-focus-guard>` at the start and end of `<body>` (I saw two `SPAN[aria-hidden]` in the DOM while it was open), so focus coming back from the browser's address bar lands inside the dialog. Mine relies only on `inert`.
5. **Scroll lock without layout shift.** Radix uses `react-remove-scroll`, which adds a margin for the removed scrollbar and blocks touch scrolling on iOS. I set `body.style.overflow = "hidden"`, which makes the page jump sideways on desktop and does not stop iOS Safari from scrolling.
6. **More tab options.** Vertical orientation (Up/Down keys), manual activation mode, controlled `value`, and `data-state` attributes for styling. Mine is horizontal and automatic only.
7. **Exit animations.** Radix `Presence` keeps the dialog mounted until its close animation ends; mine unmounts at once.

## Where mine is different on purpose

- I make the background `inert`; Radix uses `aria-hidden` plus `pointer-events: none` on `<body>`. `inert` also blocks focus and clicks in one attribute, but needs a modern browser.
- My `Modal` takes `title` as a required prop, so TypeScript stops a nameless dialog. Radix instead warns in the console at runtime when `DialogTitle` is missing.

## A mistake in my own integration

shadcn's `TabsList` uses `bg-muted` as a light background, but in my theme `muted` is the grey **text** colour,
so the tab strip rendered dark grey with unreadable labels at 375px. I fixed it with `className="bg-secondary"`
and will rename my token to `--color-ink-muted` before using more shadcn components.
