import { NextResponse } from "next/server";
import { getRun } from "@/lib/runs";

// GET /api/runs/:id  →  current state of one run (the editor polls this)
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const run = getRun(id);
  return run ? NextResponse.json(run) : NextResponse.json({ error: "run not found" }, { status: 404 });
}
