import { describe, expect, it } from "vitest";
import { exampleGraph, findStart, nextNodeId, normalizeAnswer, validateGraph, type Graph } from "@/lib/workflow";

describe("graph traversal", () => {
  it("finds the start node", () => {
    expect(findStart(exampleGraph)?.id).toBe("is-support");
  });
  it("follows the YES and NO edges", () => {
    expect(nextNodeId(exampleGraph, "is-support", "YES")).toBe("is-urgent");
    expect(nextNodeId(exampleGraph, "is-support", "NO")).toBe("is-buying");
    expect(nextNodeId(exampleGraph, "is-buying", "YES")).toBe("sales");
  });
  it("returns null when a decision has no edge for the answer", () => {
    expect(nextNodeId(exampleGraph, "escalate", "YES")).toBeNull();
  });
});

describe("normalizeAnswer", () => {
  it.each([
    ["YES", "YES"],
    ["no", "NO"],
    [" Yes.", "YES"],
    ["**NO**", "NO"],
    ["Maybe", null],
    ["", null],
  ])("%j → %j", (raw, expected) => {
    expect(normalizeAnswer(raw)).toBe(expected);
  });
});

describe("validateGraph", () => {
  it("accepts the example", () => {
    expect(validateGraph(exampleGraph)).toEqual([]);
  });
  it("reports a missing NO path and an empty prompt", () => {
    const g: Graph = structuredClone(exampleGraph);
    g.edges = g.edges.filter((e) => e.id !== "e2");
    const start = g.nodes.find((n) => n.id === "is-support")!;
    if (start.data.kind === "decision") start.data.prompt = " ";
    const problems = validateGraph(g);
    expect(problems.some((p) => p.includes("no NO path"))).toBe(true);
    expect(problems.some((p) => p.includes("empty prompt"))).toBe(true);
  });
});
