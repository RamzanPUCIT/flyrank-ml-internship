# AI Decision Flow — React Flow + Inngest (FlyRank Backend AI Engineering, BE-09)

A visual workflow builder where every node is an AI decision step. Each node sends its question plus the input to an LLM, which must answer **YES** or **NO**, and the answer picks the next edge. You draw the flow in **React Flow**. Execution runs in **Inngest**, with each node as its own step, through the **OpenAI SDK** against any OpenAI-compatible model (Groq in CI). The UI uses **shadcn/ui** components.

```
Editor (React Flow) ──POST /api/runs──▶ inngest.send("workflow/run.requested")
                                              │
                         Inngest function "run-workflow"
                          for each node: step.run("node-i-<id>")
                              └─ LLM: "Question + Input → YES or NO"
                              └─ follow the YES / NO edge
Editor ◀──GET /api/runs/:id (polled every 600 ms)── live run state
```

## Run it locally

```bash
cd backend/be-09-ai-decision-flow
npm install
cp .env.example .env.local      # add OPENAI_API_KEY (a free Groq key works) — or set LLM_MODE=mock
npm run dev                     # terminal 1 → http://localhost:3000
npm run inngest                 # terminal 2 → Inngest dev server + dashboard at http://localhost:8288
```

Without a key, `LLM_MODE=mock` runs the whole pipeline offline with a keyword stand-in. It is clearly not an AI, but it is useful for testing the plumbing. `npm test` runs the unit tests. `bash scripts/e2e.sh` runs the example flow on four inputs against the running app.

## How it maps to the assignment

**Phase 1 — Setup.** Next.js 15 (App Router), `@xyflow/react`, `inngest`, `openai`, shadcn/ui (`components.json`; Button, Card, Textarea and Badge in `components/ui`), Tailwind v4. Environment variables are documented in `.env.example`.

**Phase 2 — Flow editor** (`components/flow-editor.tsx`)
- React Flow canvas with two custom node types. **Decision** nodes have an editable prompt and two outgoing handles, green **YES** and red **NO**. **Outcome** nodes are the end states.
- Add nodes, connect them, edit prompts in the side panel, and mark the start node. Each decision keeps exactly one YES and one NO path: connecting a new one replaces the old.
- The graph is stored in `localStorage` and survives a reload.

**Phase 3 — Execution** (`inngest/functions.ts`, `lib/llm.ts`)
- Each node is one `step.run`. Inngest memoizes finished steps, so a retry resumes at the failing node instead of paying for earlier LLM calls again.
- The prompt is sent with a system message that forces a one-word answer (`temperature: 0`, low reasoning effort for reasoning models). `normalizeAnswer` accepts `YES`, `no`, ` Yes.` or `**NO**`, and anything else throws, so Inngest retries the step.
- The answer chooses the outgoing edge. The execution order is recorded per step (`lib/runs.ts`) and shown live.
- Example from the brief: *"Is this a support request?"* YES leads to the support branch, NO to the sales branch.

**Phase 4 — Polish.** Seven of the listed options:

| Option | Where |
| --- | --- |
| Visual execution state | Active node pulses blue, answered nodes turn green (YES) or red (NO), the reached outcome turns blue |
| Animated active edges | Edges actually taken animate and thicken; the others fade |
| Execution logs panel | Timestamped log of every step: node, answer, latency, model, retries |
| Execution history | Last 10 runs (input to outcome), kept in `localStorage` |
| Save/load workflows | Automatic `localStorage` save, plus an **Example** button to restore the demo |
| JSON export/import | Download `workflow.json` and load it back |
| Error handling + retry failed nodes | Graph validation before Run (missing YES/NO path, empty prompt, no start node), 400 on a bad request, Inngest `retries: 2` per node, `onFailure` marks the run failed with the reason, and a 25-step guard against cycles |

## Screenshots

The editor after a run: the path taken is animated, and each node shows its answer.
*This screenshot comes from an offline run with `LLM_MODE=mock`. The real-model runs are in CI (below).*

![Run that ended at "Escalate to on-call support"](docs/run-escalate.png)

![Editor](docs/editor.png)

## End-to-end with a real LLM (CI)

[`.github/workflows/backend-be09-decision-flow.yml`](../../.github/workflows/backend-be09-decision-flow.yml) installs, tests and builds the app. It then starts the app and the Inngest dev server and runs [`scripts/e2e.sh`](scripts/e2e.sh) with a **real Groq model**; the key comes from the `GROQ_API_KEY` repository secret. Four messages go through the example flow, and each must end at the expected outcome:

| Input | Expected path |
| --- | --- |
| "checkout has been down for an hour and customers can't pay" | support YES → urgent YES → **Escalate to on-call support** |
| "export button shows an error… No rush." | support YES → urgent NO → **Support ticket queue** |
| "send me pricing for 20 seats and book a demo" | support NO → buying YES → **Sales team** |
| "Loved your talk… thanks for the slides" | support NO → buying NO → **General inbox** |

The job log prints every step with its answer, latency and the model used. Passing run with a real model: [backend-be09-decision-flow](https://github.com/RamzanPUCIT/flyrank-ml-internship/actions/runs/46817146280). Open the step "Run the workflow end to end with the real LLM".

## Notes and limitations

- Run state is kept in memory in the Next.js process. That is fine for the local `next dev` + Inngest dev server setup. A deployed version would store runs in a database such as Postgres from A3.
- The model is chosen from the provider's `/models` list (on Groq today that is `openai/gpt-oss-20b`; safety classifiers and speech models are skipped) unless `LLM_MODEL` is set, because hard-coded model names go stale.


