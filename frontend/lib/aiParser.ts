import type { Product } from "@/lib/catalog";
import { parseOrderRules, validateAiLines, type ParseResult } from "@/lib/orderParser";

export const AI_KEY_STORAGE = "kiryana.anthropicKey";
export const AI_MODEL = "claude-haiku-5-5";

export function getApiKey(): string {
  try {
    return globalThis.localStorage?.getItem(AI_KEY_STORAGE) ?? "";
  } catch {
    return "";
  }
}

const SYSTEM = `You turn grocery orders from a small Pakistani shop's WhatsApp into bill lines.
Orders may be English, Urdu script or Roman Urdu, with spelling mistakes ("cheeni", "anday", "2 kilo chawal").
Only use productId values from the catalogue. Never invent products or prices.
If a line does not match any product, put it in "unmatched". Quantities are numbers in the product's unit.`;

const TOOL = {
  name: "draft_bill",
  description: "Return the order as bill lines matched to the catalogue.",
  input_schema: {
    type: "object",
    properties: {
      items: {
        type: "array",
        items: {
          type: "object",
          properties: {
            productId: { type: "string" },
            qty: { type: "number" },
            source: { type: "string", description: "the part of the message this came from" },
          },
          required: ["productId", "qty", "source"],
        },
      },
      unmatched: { type: "array", items: { type: "string" } },
    },
    required: ["items", "unmatched"],
  },
};

/**
 * Parses with Claude (tool use = structured output) when an API key is set, and validates the answer
 * against the catalogue. Any failure falls back to the offline rule parser, so a bill can always be made.
 */
export async function parseOrder(text: string, products: Product[], opts: { signal?: AbortSignal; fetchImpl?: typeof fetch } = {}): Promise<ParseResult> {
  const key = getApiKey();
  if (!key) return { ...parseOrderRules(text, products), note: "Offline parser (add an API key in Settings for AI parsing)." };
  const catalogue = products.map((p) => `${p.id} | ${p.name} | ${p.urdu} | ${p.aliases.join(", ")}`).join("\n");
  try {
    const res = await (opts.fetchImpl ?? fetch)("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: opts.signal ?? AbortSignal.timeout(15000),
      headers: {
        "content-type": "application/json",
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model: AI_MODEL,
        max_tokens: 800,
        system: SYSTEM,
        tools: [TOOL],
        tool_choice: { type: "tool", name: "draft_bill" },
        messages: [{ role: "user", content: `Catalogue (productId | name | urdu | aliases):\n${catalogue}\n\nOrder:\n${text}` }],
      }),
    });
    if (res.status === 429) throw new Error("rate limited");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = (await res.json()) as { content?: { type: string; input?: unknown }[] };
    const tool = body.content?.find((c) => c.type === "tool_use");
    const { lines, rejected } = validateAiLines(tool?.input, products);
    const unmatched = ((tool?.input as { unmatched?: unknown })?.unmatched as string[] | undefined)?.filter((u) => typeof u === "string") ?? [];
    if (lines.length === 0 && unmatched.length === 0) throw new Error("empty answer");
    return { lines, unmatched, engine: "ai", note: rejected ? `${rejected} AI line(s) did not match the catalogue and were dropped.` : undefined };
  } catch (e) {
    const reason = e instanceof Error ? e.message : "error";
    return { ...parseOrderRules(text, products), note: `AI unavailable (${reason}); used the offline parser instead.` };
  }
}
