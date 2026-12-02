"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  addEdge,
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Download, Play, Plus, RotateCcw, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { exampleGraph, validateGraph, type DecisionData, type FlowEdge, type Graph, type OutcomeData } from "@/lib/workflow";
import type { Run } from "@/lib/runs";

const STORE = "ai-decision-flow:graph";
const HISTORY = "ai-decision-flow:history";

type RunState = { status?: Run["status"]; active?: string | null; answers: Record<string, "YES" | "NO">; outcome?: string | null };
type NodeData = (DecisionData | OutcomeData) & { run?: RunState };
type HistoryItem = { id: string; input: string; outcome: string | null; status: Run["status"]; at: string };

const edgeStyle = (handle: "yes" | "no") => ({
  label: handle.toUpperCase(),
  style: { stroke: handle === "yes" ? "#16a34a" : "#dc2626", strokeWidth: 2 },
  labelStyle: { fill: handle === "yes" ? "#16a34a" : "#dc2626", fontWeight: 700 },
  markerEnd: { type: MarkerType.ArrowClosed, color: handle === "yes" ? "#16a34a" : "#dc2626" },
});

function toRfEdges(edges: FlowEdge[]): Edge[] {
  return edges.map((e) => ({ ...e, ...edgeStyle(e.sourceHandle) }));
}

function nodeState(id: string, run?: RunState) {
  if (!run?.status) return "idle";
  if (run.active === id && run.status === "running") return "active";
  if (run.outcome === id) return "outcome";
  if (run.answers[id]) return run.answers[id] === "YES" ? "yes" : "no";
  return "idle";
}

function DecisionNode({ id, data, selected }: NodeProps<Node<NodeData>>) {
  const d = data as DecisionData & { run?: RunState };
  const state = nodeState(id, d.run);
  return (
    <div
      className={cn(
        "w-56 rounded-lg border-2 bg-white p-3 text-xs shadow-sm",
        selected && "ring-2 ring-neutral-400",
        state === "active" && "animate-pulse border-blue-500",
        state === "yes" && "border-green-600 bg-green-50",
        state === "no" && "border-red-600 bg-red-50",
        state === "idle" && "border-neutral-300"
      )}
    >
      <Handle type="target" position={Position.Top} />
      <div className="mb-1 flex items-center justify-between">
        <span className="font-semibold">Decision</span>
        {d.isStart && <Badge className="border-blue-500 text-blue-600">start</Badge>}
        {state === "yes" && <Badge className="border-green-600 text-green-700">YES</Badge>}
        {state === "no" && <Badge className="border-red-600 text-red-700">NO</Badge>}
      </div>
      <p className="leading-snug">{d.prompt || <em className="text-neutral-400">empty prompt</em>}</p>
      <div className="mt-2 flex justify-between font-bold">
        <span className="text-green-600">YES</span>
        <span className="text-red-600">NO</span>
      </div>
      <Handle id="yes" type="source" position={Position.Bottom} style={{ left: "20%", background: "#16a34a" }} />
      <Handle id="no" type="source" position={Position.Bottom} style={{ left: "80%", background: "#dc2626" }} />
    </div>
  );
}

function OutcomeNode({ id, data, selected }: NodeProps<Node<NodeData>>) {
  const d = data as OutcomeData & { run?: RunState };
  const reached = nodeState(id, d.run) === "outcome";
  return (
    <div
      className={cn(
        "w-44 rounded-full border-2 bg-white px-3 py-2 text-center text-xs font-semibold shadow-sm",
        selected && "ring-2 ring-neutral-400",
        reached ? "border-blue-600 bg-blue-50 text-blue-700" : "border-neutral-300"
      )}
    >
      <Handle type="target" position={Position.Top} />
      {d.label}
    </div>
  );
}

const nodeTypes = { decision: DecisionNode, outcome: OutcomeNode };

export default function FlowEditor() {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node<NodeData>>(exampleGraph.nodes as Node<NodeData>[]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(toRfEdges(exampleGraph.edges));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [input, setInput] = useState("Hi, our checkout has been down for an hour and customers can't pay. Please help!");
  const [run, setRun] = useState<Run | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // ----- save / load (localStorage) -----
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORE);
      if (saved) loadGraph(JSON.parse(saved) as Graph);
      setHistory(JSON.parse(localStorage.getItem(HISTORY) ?? "[]"));
    } catch {
      /* storage unavailable: start from the example */
    }
    setLoaded(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const graph: Graph = useMemo(
    () => ({
      nodes: nodes.map(({ id, type, position, data }) => {
        const { run: _run, ...rest } = data;
        return { id, type: type as "decision" | "outcome", position, data: rest as DecisionData | OutcomeData };
      }),
      edges: edges.map((e) => ({ id: e.id, source: e.source, target: e.target, sourceHandle: e.sourceHandle as "yes" | "no" })),
    }),
    [nodes, edges]
  );

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORE, JSON.stringify(graph));
    } catch {
      /* ignore */
    }
  }, [graph, loaded]);

  function loadGraph(g: Graph) {
    setNodes(g.nodes as Node<NodeData>[]);
    setEdges(toRfEdges(g.edges));
    setRun(null);
  }

  // ----- editing -----
  const onConnect = useCallback(
    (c: Connection) => {
      if (c.sourceHandle !== "yes" && c.sourceHandle !== "no") return;
      const handle = c.sourceHandle;
      setEdges((eds) =>
        addEdge(
          { ...c, id: `e-${c.source}-${handle}-${Date.now()}`, ...edgeStyle(handle) },
          // one YES path and one NO path per decision: replace the old one
          eds.filter((e) => !(e.source === c.source && e.sourceHandle === handle))
        )
      );
    },
    [setEdges]
  );

  const addNode = (type: "decision" | "outcome") => {
    const id = `${type}-${Math.random().toString(36).slice(2, 7)}`;
    const data: NodeData = type === "decision" ? { kind: "decision", prompt: "New question?" } : { kind: "outcome", label: "New outcome" };
    setNodes((ns) => [...ns, { id, type, position: { x: 200 + Math.random() * 200, y: 120 + Math.random() * 120 }, data }]);
    setSelectedId(id);
  };

  const selected = nodes.find((n) => n.id === selectedId);
  const patchSelected = (patch: { prompt?: string; label?: string }) =>
    setNodes((ns) => ns.map((n) => (n.id === selectedId ? { ...n, data: { ...n.data, ...patch } as NodeData } : n)));
  const makeStart = () =>
    setNodes((ns) =>
      ns.map((n) =>
        n.data.kind === "decision" ? { ...n, data: { ...n.data, isStart: n.id === selectedId } as NodeData } : n
      )
    );
  const deleteSelected = () => {
    setNodes((ns) => ns.filter((n) => n.id !== selectedId));
    setEdges((es) => es.filter((e) => e.source !== selectedId && e.target !== selectedId));
    setSelectedId(null);
  };

  // ----- JSON export / import -----
  const exportJson = () => {
    const blob = new Blob([JSON.stringify(graph, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "workflow.json";
    a.click();
  };
  const importJson = async (file: File) => {
    try {
      loadGraph(JSON.parse(await file.text()) as Graph);
    } catch {
      alert("That file is not a workflow JSON export.");
    }
  };

  // ----- run + poll -----
  const problems = validateGraph(graph);
  const running = run?.status === "queued" || run?.status === "running";

  async function startRun() {
    setRun(null);
    const res = await fetch("/api/runs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ graph, input }) });
    const body = await res.json();
    if (!res.ok) {
      setRun({ id: "-", status: "failed", input, activeNodeId: null, steps: [], outcomeNodeId: null, outcomeLabel: null, error: body.error, log: body.problems ?? [body.error], createdAt: "" });
      return;
    }
    poll(body.runId);
  }

  function poll(runId: string) {
    const tick = async () => {
      const r = (await (await fetch(`/api/runs/${runId}`)).json()) as Run;
      setRun(r);
      if (r.status === "done" || r.status === "failed") {
        const item: HistoryItem = { id: r.id, input: r.input, outcome: r.outcomeLabel, status: r.status, at: new Date().toLocaleTimeString() };
        setHistory((h) => {
          const next = [item, ...h].slice(0, 10);
          try {
            localStorage.setItem(HISTORY, JSON.stringify(next));
          } catch {
            /* ignore */
          }
          return next;
        });
      } else setTimeout(tick, 600);
    };
    tick();
  }

  // ----- reflect run state on the canvas -----
  const runState: RunState | undefined = run
    ? {
        status: run.status,
        active: run.activeNodeId,
        answers: Object.fromEntries(run.steps.map((s) => [s.nodeId, s.answer])),
        outcome: run.outcomeNodeId,
      }
    : undefined;
  const viewNodes = nodes.map((n) => ({ ...n, data: { ...n.data, run: runState } }));
  const viewEdges = edges.map((e) => {
    const taken = runState?.answers[e.source] && runState.answers[e.source].toLowerCase() === e.sourceHandle;
    return { ...e, animated: Boolean(taken), style: { ...e.style, strokeWidth: taken ? 4 : 2, opacity: runState && !taken ? 0.35 : 1 } };
  });

  return (
    <div className="flex h-screen">
      <div className="relative flex-1">
        <ReactFlow
          nodes={viewNodes}
          edges={viewEdges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={(_, n) => setSelectedId(n.id)}
          onPaneClick={() => setSelectedId(null)}
          fitView
        >
          <Background />
          <Controls />
        </ReactFlow>
        <div className="absolute left-3 top-3 flex gap-2">
          <Button size="sm" variant="outline" onClick={() => addNode("decision")}><Plus /> Decision</Button>
          <Button size="sm" variant="outline" onClick={() => addNode("outcome")}><Plus /> Outcome</Button>
          <Button size="sm" variant="outline" onClick={exportJson}><Download /> Export JSON</Button>
          <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()}><Upload /> Import JSON</Button>
          <Button size="sm" variant="ghost" onClick={() => loadGraph(exampleGraph)}><RotateCcw /> Example</Button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importJson(e.target.files[0])} />
        </div>
      </div>

      <aside className="flex w-96 flex-col gap-3 overflow-y-auto border-l border-border bg-neutral-50 p-3">
        <Card>
          <CardHeader><CardTitle>{selected ? `Edit ${selected.type}` : "Select a node to edit it"}</CardTitle></CardHeader>
          {selected && (
            <CardContent className="flex flex-col gap-2">
              {selected.data.kind === "decision" ? (
                <>
                  <Textarea rows={4} value={selected.data.prompt} onChange={(e) => patchSelected({ prompt: e.target.value })} />
                  <p className="text-xs text-muted-foreground">Drag from the green handle for the YES path, from the red one for NO.</p>
                  <Button size="sm" variant="outline" onClick={makeStart} disabled={selected.data.isStart}>Make start node</Button>
                </>
              ) : (
                <Textarea rows={2} value={selected.data.label} onChange={(e) => patchSelected({ label: e.target.value })} />
              )}
              <Button size="sm" variant="ghost" className="text-red-600" onClick={deleteSelected}>Delete node</Button>
            </CardContent>
          )}
        </Card>

        <Card>
          <CardHeader><CardTitle>Run the workflow</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Textarea rows={4} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Input the AI will judge at every node" />
            {problems.length > 0 && (
              <ul className="list-disc pl-4 text-xs text-red-600">{problems.map((p) => <li key={p}>{p}</li>)}</ul>
            )}
            <Button onClick={startRun} disabled={running || problems.length > 0 || !input.trim()}>
              <Play /> {running ? "Running…" : "Run"}
            </Button>
            {run && (
              <div className="text-xs">
                Status: <Badge>{run.status}</Badge>{" "}
                {run.outcomeLabel && <>→ <strong>{run.outcomeLabel}</strong></>}
                {run.error && <p className="mt-1 text-red-600">{run.error}</p>}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Execution log</CardTitle></CardHeader>
          <CardContent>
            <pre className="max-h-48 overflow-auto whitespace-pre-wrap rounded bg-neutral-900 p-2 text-[11px] text-green-300">
              {run ? run.log.join("\n") : "Press Run to see each Inngest step here."}
            </pre>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Execution history</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-1 text-xs">
            {history.length === 0 && <span className="text-muted-foreground">No runs yet.</span>}
            {history.map((h) => (
              <div key={h.id} className="flex justify-between gap-2 border-b border-border py-1">
                <span className="truncate">{h.input}</span>
                <span className={h.status === "failed" ? "text-red-600" : "font-semibold"}>{h.outcome ?? h.status}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </aside>
    </div>
  );
}
