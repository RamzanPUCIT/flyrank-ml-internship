# Round 2 prompt (precise, explore → plan → code → verify)

> Build the store settings form for `app/settings/page.tsx`. Read `AGENTS.md` first and follow it.
>
> **Files**
> - `lib/settings.ts`: types, defaults, a pure `validateSettings(input)` and `loadSettings()` / `saveSettings()`
> - `components/SettingsForm.tsx`: the client component (the only `"use client"` file)
> - `app/settings/page.tsx`: stays a Server Component that renders the heading and the form
> - `tests/settings.test.ts` and `tests/SettingsForm.test.tsx`
>
> **Fields and rules**
> - Store name: required, trimmed, 2–60 characters
> - Contact number: Pakistani mobile, accept `0300 1234567`, `0300-1234567`, `03001234567`, `+923001234567`;
>   reject anything else; save it normalised as `+923001234567`
> - Low-stock threshold: whole number 0–999. `"5"` is fine; `"-1"`, `"2.5"`, `""`, `"abc"` are errors
> - Receipt language: English, Urdu or both (radio group). The Urdu label must be `lang="ur" dir="rtl"`
>
> **Behaviour**
> - Validate on submit. Show each error under its field, linked with `aria-describedby`, set `aria-invalid`,
>   and move focus to the first invalid field. No `alert()`.
> - On success save to `localStorage` and show "Settings saved" in a `role="status"` region.
> - `localStorage` can throw (private mode, quota): catch it and show an error instead of crashing.
> - Load previously saved settings when the form mounts.
>
> **Verify**: write the unit and component tests, run `npm test`, `npx tsc --noEmit` and `npm run lint`,
> and fix anything that fails before you say it is done. Show me the plan before writing code.

## Plan the assistant proposed (approved)

1. Put all rules in `validateSettings()` so they are testable without React.
2. Keep form state as strings (what the inputs hold); convert to typed values only after validation.
3. `SettingsForm` keeps `errors` in state; after a failed submit, focus the first field with an error,
   using refs in field order.
4. Status line: one `aria-live` region; text changes on success or storage failure.
5. Tests: table tests for every example above, plus component tests for focus, ARIA links and success.
