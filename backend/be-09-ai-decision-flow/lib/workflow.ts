// Pure graph logic shared by the editor (browser) and the Inngest function (server).
// Kept free of React and network code so it can be unit-tested.

export type Answer = "YES" | "NO";

export type DecisionData = { kind: "decision"; prompt: string; isStart?: boolean };
export type OutcomeData = { kind: "outcome"; label: string };

export type FlowNode = {
  id: string;
  type: "decision" | "outcome";
  position: { x: number; y: number };
  data: DecisionData | OutcomeData;
};

// sourceHandle is "yes" or "no": every edge leaves a decision node through one of its two handles.
export type FlowEdge = {
  id: string;
  source: string;
  target: string;
  sourceHandle: "yes" | "no";
};

export type Graph = { nodes: FlowNode[]; edges: FlowEdge[] };

export const MAX_STEPS = 25; // guards against cycles in a hand-drawn graph

export function findStart(graph: Graph): FlowNode | undefined {
  const flagged = graph.nodes.find((n) => n.data.kind === "decision" && n.data.isStart);
  if (flagged) return flagged;
  // otherwise: the first decision node nothing points to
  const targets = new Set(graph.edges.map((e) => e.target));
  return graph.nodes.find((n) => n.type === "decision" && !targets.has(n.id));
}

export function nextNodeId(graph: Graph, nodeId: string, answer: Answer): string | null {
  const handle = answer === "YES" ? "yes" : "no";
  return graph.edges.find((e) => e.source === nodeId && e.sourceHandle === handle)?.target ?? null;
}

/** Turn a model reply into YES / NO, or null when it is neither. */
export function normalizeAnswer(raw: string): Answer | null {
  const word = raw.trim().replace(/^[^a-zA-Z]+/, "").split(/[^a-zA-Z]/)[0]?.toUpperCase();
  return word === "YES" || word === "NO" ? word : null;
}

/** Problems that would stop a run, shown in the editor before anyone presses Run. */
export function validateGraph(graph: Graph): string[] {
  const problems: string[] = [];
  const ids = new Set(graph.nodes.map((n) => n.id));
  if (!findStart(graph)) problems.push("No start node: mark one decision node as start.");
  for (const n of graph.nodes) {
    if (n.data.kind === "decision") {
      if (!n.data.prompt.trim()) problems.push(`Decision "${n.id}" has an empty prompt.`);
      for (const h of ["yes", "no"] as const) {
        if (!graph.edges.some((e) => e.source === n.id && e.sourceHandle === h))
          problems.push(`Decision "${shortLabel(n)}" has no ${h.toUpperCase()} path.`);
      }
    }
  }
  for (const e of graph.edges) {
    if (!ids.has(e.source) || !ids.has(e.target)) problems.push(`Edge ${e.id} points to a missing node.`);
  }
  return problems;
}

export function shortLabel(n: FlowNode): string {
  const text = n.data.kind === "decision" ? n.data.prompt : n.data.label;
  return text.length > 40 ? text.slice(0, 37) + "…" : text;
}

/** The example from the assignment: support vs. sales routing. */
export const exampleGraph: Graph = {
  nodes: [
    {
      id: "is-support",
      type: "decision",
      position: { x: 260, y: 0 },
      data: {
        kind: "decision",
        isStart: true,
        prompt: "Is this message a support request — the sender already uses the product and has a problem with it?",
      },
    },
    {
      id: "is-urgent",
      type: "decision",
      position: { x: 0, y: 220 },
      data: {
        kind: "decision",
        prompt: "Is the problem urgent — the service is down, payments fail, or data is lost?",
      },
    },
    {
      id: "is-buying",
      type: "decision",
      position: { x: 520, y: 220 },
      data: { kind: "decision", prompt: "Is the sender asking about pricing, a demo, or buying the product?" },
    },
    { id: "escalate", type: "outcome", position: { x: -120, y: 450 }, data: { kind: "outcome", label: "Escalate to on-call support" } },
    { id: "ticket", type: "outcome", position: { x: 140, y: 450 }, data: { kind: "outcome", label: "Support ticket queue" } },
    { id: "sales", type: "outcome", position: { x: 420, y: 450 }, data: { kind: "outcome", label: "Sales team" } },
    { id: "inbox", type: "outcome", position: { x: 680, y: 450 }, data: { kind: "outcome", label: "General inbox" } },
  ],
  edges: [
    { id: "e1", source: "is-support", sourceHandle: "yes", target: "is-urgent" },
    { id: "e2", source: "is-support", sourceHandle: "no", target: "is-buying" },
    { id: "e3", source: "is-urgent", sourceHandle: "yes", target: "escalate" },
    { id: "e4", source: "is-urgent", sourceHandle: "no", target: "ticket" },
    { id: "e5", source: "is-buying", sourceHandle: "yes", target: "sales" },
    { id: "e6", source: "is-buying", sourceHandle: "no", target: "inbox" },
  ],
};
