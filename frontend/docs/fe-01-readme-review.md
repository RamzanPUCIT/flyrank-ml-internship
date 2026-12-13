# FE-01: AI review of the README

I asked my AI assistant to critique `frontend/README.md` as a mentor seeing the repo for the first time.

## Critique it gave

1. **No "how to run it" section.** A reviewer cannot tell how to start the app or what it needs (Node version, backend URL).
2. The problem is implied, not stated: why does a grocery store need this instead of a paper register?
3. "Planned screens" has no link to a spec, so it is unclear which screens are in scope for the capstone.
4. Status line is good, but a small progress table per assignment would show the history at a glance.

## Improvement I applied

Point 1: added a **Run locally** section with prerequisites, the backend env var, and the commands.
It also states that the app is not scaffolded yet (FE-04), so nobody tries the commands too early.

Points 2-4 are noted for FE-02 (spec) and later README updates.
