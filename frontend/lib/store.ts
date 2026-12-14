import { SEED_PRODUCTS, type Product } from "@/lib/catalog";

export type BillLine = { productId: string; name: string; qty: number; pricePaisa: number };
export type Bill = { id: string; createdAt: string; customer: string; lines: BillLine[]; totalPaisa: number; onCredit: boolean };
export type Payment = { id: string; createdAt: string; customer: string; amountPaisa: number };
export type StoreData = { products: Product[]; bills: Bill[]; payments: Payment[] };

const KEY = "kiryana.store.v1";

export const emptyStore = (): StoreData => ({ products: SEED_PRODUCTS.map((p) => ({ ...p })), bills: [], payments: [] });

export function loadStore(): StoreData {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (!raw) return emptyStore();
    const data = JSON.parse(raw) as StoreData;
    if (!Array.isArray(data.products) || !Array.isArray(data.bills) || !Array.isArray(data.payments)) return emptyStore();
    return data;
  } catch {
    return emptyStore();
  }
}

export function saveStore(data: StoreData): boolean {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export const billTotal = (lines: BillLine[]) => lines.reduce((s, l) => s + l.qty * l.pricePaisa, 0);

/** Adds a bill and takes its items out of stock (never below 0). */
export function addBill(data: StoreData, bill: Omit<Bill, "id" | "createdAt" | "totalPaisa">, now = new Date()): StoreData {
  const full: Bill = { ...bill, id: `b${now.getTime()}`, createdAt: now.toISOString(), totalPaisa: billTotal(bill.lines) };
  const products = data.products.map((p) => {
    const sold = bill.lines.filter((l) => l.productId === p.id).reduce((s, l) => s + l.qty, 0);
    return sold ? { ...p, stock: Math.max(0, p.stock - sold) } : p;
  });
  return { ...data, products, bills: [full, ...data.bills] };
}

export function addPayment(data: StoreData, customer: string, amountPaisa: number, now = new Date()): StoreData {
  const p: Payment = { id: `p${now.getTime()}`, createdAt: now.toISOString(), customer, amountPaisa };
  return { ...data, payments: [p, ...data.payments] };
}

/** Udhaar balance per customer: credit bills minus payments. */
export function balances(data: StoreData): { customer: string; owedPaisa: number }[] {
  const map = new Map<string, number>();
  for (const b of data.bills) if (b.onCredit) map.set(b.customer, (map.get(b.customer) ?? 0) + b.totalPaisa);
  for (const p of data.payments) map.set(p.customer, (map.get(p.customer) ?? 0) - p.amountPaisa);
  return [...map].map(([customer, owedPaisa]) => ({ customer, owedPaisa })).filter((b) => b.owedPaisa > 0).sort((a, b) => b.owedPaisa - a.owedPaisa);
}

export function todaySales(data: StoreData, now = new Date()) {
  const day = now.toISOString().slice(0, 10);
  const bills = data.bills.filter((b) => b.createdAt.slice(0, 10) === day);
  return { count: bills.length, totalPaisa: bills.reduce((s, b) => s + b.totalPaisa, 0) };
}
