# FE-03: The AI-assisted workflow drill

**Feature:** the store settings form (store name, contact number, low-stock threshold, receipt language).
I built it twice from the same starting commit (`267f0ee`).

| | Round 1: vague prompt | Round 2: precise prompt |
|---|---|---|
| Branch | [`drill/round-1-vague`](https://github.com/RamzanPUCIT/flyrank-ml-internship/tree/drill/round-1-vague/frontend) | [`drill/round-2-precise`](https://github.com/RamzanPUCIT/flyrank-ml-internship/tree/drill/round-2-precise/frontend) (merged to `main`) |
| Prompt | one line, [round-1-prompt.md](docs/drill/round-1-prompt.md) | files, rules, examples, verify step, [round-2-prompt.md](docs/drill/round-2-prompt.md) |
| Code | 78 lines, all in `app/settings/page.tsx` | `lib/settings.ts` (108), `components/SettingsForm.tsx` (183) |
| Tests | none | 24 passing (`npm test`) |

I tested Round 1 in a real browser (Playwright, 375px) instead of reading it.

## Correctness

- **Phone:** Round 1 only checks the field is not empty. It saved `"12345"` with "Settings saved!". Round 2's `normalisePhone()` accepts `0300 1234567`, `0300-1234567`, `03001234567`, `+923001234567` and stores all of them as `+923001234567`.
- **Threshold:** Round 1 uses `parseInt(e.target.value)`. Typing `2.5` silently saved `2`; clearing the box saved `"threshold": null` (NaN). Round 2 keeps the raw string and rejects `-1`, `2.5`, `""`, `abc`, `1000`, with a table test for each.
- **Storage:** Round 1 calls `localStorage.setItem` with no `try`; in private mode it would crash the page. Round 2's `saveSettings()` returns `false` and the form shows an error (tested with a storage that throws).

## Accessibility

- Round 1's four `<label>`s have no `htmlFor` and the inputs no `id`, so screen readers announce unnamed fields. The browser probe returned `labels_linked: ["(none)" ×4]`.
- Round 1 reports errors with `alert()` and leaves focus on the Save button; no field gets `aria-invalid` (count: 0). Round 2 sets `aria-invalid`, links each message with `aria-describedby`, moves focus to the first invalid field and announces the result in a `role="status"` region. The Urdu option is marked `lang="ur" dir="rtl"`.
- Round 1 uses `bg-blue-500` with white text (contrast about 3.7:1, below 4.5:1). Round 2 uses `brand-700` (about 5.5:1).

## Edge cases

Round 2 handles: whitespace-only name, name over 60 characters, unknown language value, corrupt saved JSON (falls back to defaults), and server rendering (storage is read after mount). Round 1 handles none of them.

## Review effort

Round 1 took one minute to generate, but reviewing it properly meant finding five defects and rewriting most of it. Round 2 took longer to prompt (about ten minutes on the spec and plan), but review was mostly reading tests. One review still mattered: **the AI's first Round 2 version kept the inputs in a `refs` object and read it during render**, which the React Compiler lint rule `react-hooks/refs` rejected. I replaced the refs with id-based focus in the submit handler.

## Rules added to AGENTS.md

See the "Learned in the FE-03 drill" section: keep form state as strings, put validation in a pure `lib/` function with table tests, never use `alert()`, and wrap `localStorage` in `try/catch`.
