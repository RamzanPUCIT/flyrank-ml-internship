import OpenAI from "openai";
import { normalizeAnswer, type Answer } from "./workflow";

// Any OpenAI-compatible provider: OpenAI itself, or Groq via OPENAI_BASE_URL.
const SYSTEM =
  "You are one decision step in an automated workflow. Read the question and the input, " +
  "then answer with exactly one word: YES or NO. No punctuation, no explanation.";

let cachedModel: string | null = null;

async function pickModel(client: OpenAI): Promise<string> {
  if (process.env.LLM_MODEL) return process.env.LLM_MODEL;
  if (cachedModel) return cachedModel;
  // Model names change over time, so ask the provider what it serves today.
  const ids = (await client.models.list()).data.map((m) => m.id);
  cachedModel =
    ids.find((id) => /llama-3\.3-70b/.test(id)) ??
    ids.find((id) => /llama/.test(id) && !/guard|vision|whisper/.test(id)) ??
    ids.find((id) => /gpt-4o-mini/.test(id)) ??
    ids[0];
  return cachedModel;
}

/** Keyword stand-in for offline runs (LLM_MODE=mock). Clearly not an AI — only for testing the plumbing. */
function mockAnswer(question: string, input: string): Answer {
  const q = question.toLowerCase();
  const text = input.toLowerCase();
  const has = (...words: string[]) => words.some((w) => text.includes(w));
  if (q.includes("support")) return has("broken", "error", "can't", "cannot", "not working", "down", "fail") ? "YES" : "NO";
  if (q.includes("urgent")) return has("down", "payment", "lost", "urgent", "outage") ? "YES" : "NO";
  if (q.includes("pricing") || q.includes("buying")) return has("price", "pricing", "demo", "buy", "plan", "quote") ? "YES" : "NO";
  return "NO";
}

export type Decision = { answer: Answer; model: string; raw: string };

export async function askYesNo(question: string, input: string): Promise<Decision> {
  if (process.env.LLM_MODE === "mock") {
    const answer = mockAnswer(question, input);
    return { answer, model: "mock (keywords)", raw: answer };
  }
  const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL || undefined,
  });
  const model = await pickModel(client);
  const res = await client.chat.completions.create({
    model,
    temperature: 0,
    max_tokens: 3,
    messages: [
      { role: "system", content: SYSTEM },
      { role: "user", content: `Question: ${question}\n\nInput:\n${input}` },
    ],
  });
  const raw = res.choices[0]?.message?.content ?? "";
  const answer = normalizeAnswer(raw);
  // Throwing lets Inngest retry the step (the model occasionally adds words).
  if (!answer) throw new Error(`Model did not answer YES or NO: "${raw}"`);
  return { answer, model, raw };
}
