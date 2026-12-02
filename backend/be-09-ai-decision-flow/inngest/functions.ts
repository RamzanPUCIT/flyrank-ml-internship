import { inngest } from "./client";
import { askYesNo } from "@/lib/llm";
import { failRun, finishRun, markActive, recordStep } from "@/lib/runs";
import { findStart, MAX_STEPS, nextNodeId, type Graph } from "@/lib/workflow";

type RunEvent = { runId: string; graph: Graph; input: string };

/**
 * Walks the graph from the start node. Every decision node is its own Inngest step:
 * the step sends the node's prompt to the LLM, which must answer YES or NO, and the
 * answer picks the outgoing edge. Inngest memoizes finished steps, so a retry or a
 * crash resumes at the failed node instead of paying for earlier LLM calls again.
 */
export const runWorkflow = inngest.createFunction(
  {
    id: "run-workflow",
    retries: 2, // a failed node (network error, non YES/NO reply) is retried twice
    onFailure: async ({ event, error }) => {
      const data = event.data.event.data as RunEvent;
      failRun(data.runId, error.message);
    },
  },
  { event: "workflow/run.requested" },
  async ({ event, step, attempt }) => {
    const { runId, graph, input } = event.data as RunEvent;
    let current = findStart(graph);
    const path: string[] = [];

    for (let i = 0; current && i < MAX_STEPS; i++) {
      const node = current;
      path.push(node.id);

      if (node.data.kind === "outcome") {
        const label = node.data.label;
        await step.run(`finish-${i}`, () => finishRun(runId, node.id, label));
        return { outcome: label, path };
      }

      const prompt = node.data.prompt;
      const decision = await step.run(`node-${i}-${node.id}`, async () => {
        markActive(runId, node.id, attempt);
        const started = Date.now();
        const d = await askYesNo(prompt, input);
        recordStep(runId, { index: i, nodeId: node.id, prompt, answer: d.answer, model: d.model, ms: Date.now() - started, attempt });
        return d;
      });

      const nextId = nextNodeId(graph, node.id, decision.answer);
      current = graph.nodes.find((n) => n.id === nextId);
      if (!current) {
        await step.run(`dead-end-${i}`, () =>
          finishRun(runId, null, null, `no ${decision.answer} path from "${node.id}"`)
        );
        return { outcome: null, path };
      }
    }
    await step.run("too-many-steps", () => failRun(runId, `stopped after ${MAX_STEPS} steps (cycle?)`));
    return { outcome: null, path };
  }
);

export const functions = [runWorkflow];
