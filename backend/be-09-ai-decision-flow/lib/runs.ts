// Run state the editor polls while Inngest executes the flow.
// In memory on purpose: one local process (next dev / next start) serves both the
// Inngest function and the polling route. A deployed app would put this in a database.

import type { Answer } from "./workflow";

export type StepRecord = {
  index: number;
  nodeId: string;
  prompt: string;
  answer: Answer;
  model: string;
  ms: number;
  attempt: number;
};

export type Run = {
  id: string;
  status: "queued" | "running" | "done" | "failed";
  input: string;
  activeNodeId: string | null;
  steps: StepRecord[];
  outcomeNodeId: string | null;
  outcomeLabel: string | null;
  error: string | null;
  log: string[];
  createdAt: string;
};

const g = globalThis as unknown as { __runs?: Map<string, Run> };
const runs = (g.__runs ??= new Map<string, Run>());

const now = () => new Date().toISOString().slice(11, 23);

export function createRun(id: string, input: string): Run {
  const run: Run = {
    id,
    status: "queued",
    input,
    activeNodeId: null,
    steps: [],
    outcomeNodeId: null,
    outcomeLabel: null,
    error: null,
    log: [`${now()} queued`],
    createdAt: new Date().toISOString(),
  };
  runs.set(id, run);
  return run;
}

export const getRun = (id: string) => runs.get(id);

function update(id: string, fn: (r: Run) => void) {
  const r = runs.get(id);
  if (r) fn(r);
}

export function markActive(id: string, nodeId: string, attempt: number) {
  update(id, (r) => {
    r.status = "running";
    r.activeNodeId = nodeId;
    r.log.push(`${now()} → ${nodeId}${attempt > 0 ? ` (retry ${attempt})` : ""}`);
  });
}

/** Upsert by step index, so an Inngest retry never duplicates a step. */
export function recordStep(id: string, step: StepRecord) {
  update(id, (r) => {
    r.steps = r.steps.filter((s) => s.index !== step.index).concat(step).sort((a, b) => a.index - b.index);
    r.log.push(`${now()}   ${step.nodeId}: ${step.answer} (${step.ms} ms, ${step.model})`);
  });
}

export function finishRun(id: string, outcomeNodeId: string | null, outcomeLabel: string | null, note?: string) {
  update(id, (r) => {
    r.status = "done";
    r.activeNodeId = outcomeNodeId;
    r.outcomeNodeId = outcomeNodeId;
    r.outcomeLabel = outcomeLabel;
    r.log.push(`${now()} done → ${outcomeLabel ?? note ?? "no outcome"}`);
  });
}

export function failRun(id: string, error: string) {
  update(id, (r) => {
    r.status = "failed";
    r.error = error;
    r.log.push(`${now()} failed: ${error}`);
  });
}
