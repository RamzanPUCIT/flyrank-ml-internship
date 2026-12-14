import { describe, expect, it, vi, afterEach } from "vitest";
import { SEED_PRODUCTS } from "@/lib/catalog";
import { parseOrderRules, validateAiLines } from "@/lib/orderParser";
import { parseOrder, AI_KEY_STORAGE } from "@/lib/aiParser";
import { addBill, addPayment, balances, emptyStore } from "@/lib/store";

const ids = (r: { lines: { productId: string; qty: number }[] }) => r.lines.map((l) => `${l.productId}:${l.qty}`);

describe("parseOrderRules", () => {
  it("reads Roman Urdu with numbers and words", () => {
    expect(ids(parseOrderRules("2 kilo cheeni\ndo anday\nek atta", SEED_PRODUCTS))).toEqual(["sugar-1:2", "eggs-12:2", "atta-10:1"]);
  });
  it("reads Urdu script and Urdu digits", () => {
    expect(ids(parseOrderRules("۳ دودھ، نمک", SEED_PRODUCTS))).toEqual(["milk-1:3", "salt-800:1"]);
  });
  it("reads English, merges repeats and reports unknown items", () => {
    const r = parseOrderRules("rice 2, rice 1 and pampers", SEED_PRODUCTS);
    expect(ids(r)).toEqual(["rice-1:3"]);
    expect(r.unmatched).toEqual(["pampers"]);
  });
  it("prefers the longest alias (daal chana, not just chana-less daal)", () => {
    expect(ids(parseOrderRules("1 daal masoor", SEED_PRODUCTS))).toEqual(["daal-masoor:1"]);
  });
});

describe("validateAiLines", () => {
  it("drops invented products and bad quantities", () => {
    const r = validateAiLines({ items: [{ productId: "sugar-1", qty: 2 }, { productId: "iphone", qty: 1 }, { productId: "salt-800", qty: -1 }] }, SEED_PRODUCTS);
    expect(r.lines.map((l) => l.productId)).toEqual(["sugar-1"]);
    expect(r.rejected).toBe(2);
  });
});

describe("parseOrder (AI with fallback)", () => {
  afterEach(() => localStorage.clear());
  it("uses the offline parser when no key is set", async () => {
    expect((await parseOrder("2 cheeni", SEED_PRODUCTS)).engine).toBe("rules");
  });
  it("uses Claude's tool output when it is valid (API mocked)", async () => {
    localStorage.setItem(AI_KEY_STORAGE, "test-key");
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ content: [{ type: "tool_use", input: { items: [{ productId: "tea-450", qty: 1, source: "chai ki patti" }], unmatched: [] } }] })));
    const r = await parseOrder("chai ki patti", SEED_PRODUCTS, { fetchImpl });
    expect(r.engine).toBe("ai");
    expect(ids(r)).toEqual(["tea-450:1"]);
  });
  it("falls back to rules on a 429 or network error", async () => {
    localStorage.setItem(AI_KEY_STORAGE, "test-key");
    const r = await parseOrder("2 cheeni", SEED_PRODUCTS, { fetchImpl: async () => new Response("", { status: 429 }) });
    expect(r.engine).toBe("rules");
    expect(r.note).toMatch(/rate limited/);
    const r2 = await parseOrder("2 cheeni", SEED_PRODUCTS, { fetchImpl: async () => { throw new TypeError("Failed to fetch"); } });
    expect(ids(r2)).toEqual(["sugar-1:2"]);
  });
});

describe("store", () => {
  it("bills reduce stock and credit bills add udhaar until paid", () => {
    let s = emptyStore();
    s = addBill(s, { customer: "Ali", onCredit: true, lines: [{ productId: "oil-5", name: "Oil", qty: 5, pricePaisa: 100 }] });
    expect(s.products.find((p) => p.id === "oil-5")?.stock).toBe(0);
    expect(balances(s)).toEqual([{ customer: "Ali", owedPaisa: 500 }]);
    s = addPayment(s, "Ali", 500);
    expect(balances(s)).toEqual([]);
  });
});

describe("greetings", () => {
  it("ignores greeting lines instead of reporting them as unknown", () => {
    const r = parseOrderRules("Assalam o alaikum bhai\n2 cheeni\nshukriya", SEED_PRODUCTS);
    expect(r.unmatched).toEqual([]);
  });
});
