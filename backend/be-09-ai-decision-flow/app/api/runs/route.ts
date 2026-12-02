import { NextResponse } from "next/server";
import { inngest } from "@/inngest/client";
import { createRun } from "@/lib/runs";
import { validateGraph, type Graph } from "@/lib/workflow";

// POST /api/runs  { graph, input }  →  202 { runId }
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { graph?: Graph; input?: string } | null;
  if (!body?.graph || typeof body.input !== "string" || !body.input.trim()) {
    return NextResponse.json({ error: "graph and a non-empty input are required" }, { status: 400 });
  }
  const problems = validateGraph(body.graph);
  if (problems.length) return NextResponse.json({ error: "invalid graph", problems }, { status: 400 });

  const runId = crypto.randomUUID();
  createRun(runId, body.input);
  await inngest.send({ name: "workflow/run.requested", data: { runId, graph: body.graph, input: body.input } });
  return NextResponse.json({ runId }, { status: 202 });
}
