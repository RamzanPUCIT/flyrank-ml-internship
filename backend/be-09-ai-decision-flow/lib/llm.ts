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
  // Model names change over time, so ask the provider what it serves today and
  // skip non-chat models (safety classifiers, speech) that reject chat requests.
  const NOT_CHAT = /guard|whisper|orpheus|tts|embed|moderation/i;
  const ids = (await client.models.list()).data.map((m) => m.id).filter((id) => !NOT_CHAT.test(id));
  const prefer = [/gpt-oss-20b/, /gpt-oss-120b/, /gpt-4o-mini/, /llama-3\.3-70b/, /qwen/, /llama/];
  cachedModel = prefer.map((re) => ids.find((id) => re.test(id))).find(Boolean) ?? ids[0];
  if (!cachedModel) throw new Error("The provider lists no chat model");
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
  // Reasoning models (gpt-oss) spend tokens thinking before the one-word answer,
  // so leave room and keep the reasoning short.
  const reasoning = /gpt-oss|o\d/.test(model) ? { reasoning_effort: "low" as const } : {};
  const res = await client.chat.completions.create({
    model,
    temperature: 0,
    max_tokens: 512,
    ...reasoning,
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
