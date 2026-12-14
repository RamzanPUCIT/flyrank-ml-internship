import type { Product } from "@/lib/catalog";

export type DraftLine = { productId: string; qty: number; source: string };
export type ParseResult = { lines: DraftLine[]; unmatched: string[]; engine: "ai" | "rules"; note?: string };

const URDU_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
const WORD_NUMBERS: Record<string, number> = {
  ek: 1, aik: 1, one: 1, do: 2, two: 2, teen: 3, three: 3, char: 4, chaar: 4, four: 4, panch: 5, paanch: 5, five: 5,
  chay: 6, chhe: 6, six: 6, saat: 7, seven: 7, aath: 8, eight: 8, nau: 9, nine: 9, das: 10, ten: 10, adha: 0.5, aadha: 0.5,
};

const normalise = (s: string) =>
  s.toLowerCase().replace(/[۰-۹]/g, (d) => String(URDU_DIGITS.indexOf(d))).replace(/[.,!?؛،]/g, " ").replace(/\s+/g, " ").trim();

const GREETING = /^(assalam|asalam|salam|aoa|hello|hi|bhai|bhai jan|please|plz|shukriya|thanks|thank you|السلام)\b[^\d]*$/i;

/** Splits a WhatsApp-style message into order lines. */
export function splitOrder(text: string): string[] {
  return text.split(/\n|,|،|\band\b|\baur\b|\+|اور/i).map((s) => s.trim()).filter((s) => /[\p{L}\d]/u.test(s) && !GREETING.test(s));
}

function findProduct(line: string, products: Product[]): Product | undefined {
  let best: { p: Product; len: number } | undefined;
  for (const p of products) {
    for (const a of [p.name.toLowerCase(), ...p.aliases]) {
      const alias = normalise(a);
      const hit = /[؀-ۿ]/.test(alias) ? line.includes(alias) : new RegExp(`(^|\\s)${alias}s?(\\s|$)`).test(line);
      if (hit && (!best || alias.length > best.len)) best = { p, len: alias.length };
    }
  }
  return best?.p;
}

function findQty(line: string): number {
  const num = line.match(/(\d+(?:\.\d+)?)/);
  if (num) return Number(num[1]);
  for (const w of line.split(" ")) if (w in WORD_NUMBERS) return WORD_NUMBERS[w];
  return 1;
}

/** Offline parser: works without a network or API key. */
export function parseOrderRules(text: string, products: Product[]): ParseResult {
  const lines: DraftLine[] = [];
  const unmatched: string[] = [];
  for (const raw of splitOrder(text)) {
    const line = normalise(raw);
    const p = findProduct(line, products);
    if (!p) {
      unmatched.push(raw);
      continue;
    }
    const qty = findQty(line);
    const existing = lines.find((l) => l.productId === p.id);
    if (existing) existing.qty += qty;
    else lines.push({ productId: p.id, qty, source: raw });
  }
  return { lines, unmatched, engine: "rules" };
}

/** Checks an AI answer against the catalogue; anything that does not fit is dropped and reported. */
export function validateAiLines(value: unknown, products: Product[]): { lines: DraftLine[]; rejected: number } {
  const ids = new Set(products.map((p) => p.id));
  const out: DraftLine[] = [];
  let rejected = 0;
  const items = (value as { items?: unknown })?.items;
  if (!Array.isArray(items)) return { lines: [], rejected: 1 };
  for (const it of items as { productId?: unknown; qty?: unknown; source?: unknown }[]) {
    const ok = typeof it.productId === "string" && ids.has(it.productId) && typeof it.qty === "number" && it.qty > 0 && it.qty <= 999;
    if (ok) out.push({ productId: it.productId as string, qty: it.qty as number, source: typeof it.source === "string" ? it.source : "" });
    else rejected++;
  }
  return { lines: out, rejected };
}
