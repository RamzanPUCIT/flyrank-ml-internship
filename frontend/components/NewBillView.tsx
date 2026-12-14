"use client";

import { useState } from "react";
import Link from "next/link";
import { useStore } from "@/components/StoreProvider";
import StateButton from "@/components/StateButton";
import { parseOrder } from "@/lib/aiParser";
import { addBill, billTotal, type BillLine } from "@/lib/store";
import type { ParseResult } from "@/lib/orderParser";
import { formatRupees } from "@/lib/money";
import { btn, btn2, input, Skeleton } from "@/components/Ui";

const EXAMPLE = "Assalam o alaikum bhai\n2 kilo cheeni\ndo anday\n1 atta ka bag, chai ki patti aur ۳ دودھ\nek pampers";

export default function NewBillView() {
  const { data, ready, update } = useStore();
  const [text, setText] = useState("");
  const [result, setResult] = useState<ParseResult | null>(null);
  const [lines, setLines] = useState<BillLine[]>([]);
  const [customer, setCustomer] = useState("");
  const [onCredit, setOnCredit] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");

  if (!ready) return <Skeleton rows={4} />;

  async function draft() {
    setSaved("");
    setError("");
    if (!text.trim()) {
      setError("Paste or type the order first.");
      document.getElementById("order")?.focus();
      throw new Error("empty");
    }
    const r = await parseOrder(text, data.products);
    setResult(r);
    setLines(
      r.lines.map((l) => {
        const p = data.products.find((x) => x.id === l.productId)!;
        return { productId: p.id, name: p.name, qty: l.qty, pricePaisa: p.pricePaisa };
      }),
    );
    if (r.lines.length === 0) throw new Error("nothing matched");
  }

  function setQty(i: number, v: string) {
    const n = Number(v);
    setLines((ls) => ls.map((l, j) => (j === i ? { ...l, qty: Number.isFinite(n) && n > 0 ? n : l.qty } : l)));
  }

  function save() {
    if (onCredit && !customer.trim()) {
      setError("Udhaar needs the customer's name.");
      document.getElementById("customer")?.focus();
      return;
    }
    const ok = update((d) => addBill(d, { customer: customer.trim() || "Walk-in", onCredit, lines }));
    if (!ok) return setError("Bill could not be saved on this device. Check that browser storage is allowed.");
    setSaved(`Bill saved: ${formatRupees(billTotal(lines))}${onCredit ? ` added to ${customer.trim()}'s udhaar` : ""}.`);
    setText(""); setLines([]); setResult(null); setCustomer(""); setOnCredit(false);
  }

  const stockOf = (id: string) => data.products.find((p) => p.id === id)?.stock ?? 0;

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-3">
        <label htmlFor="order" className="block font-medium">Customer&apos;s order</label>
        <p id="order-hint" className="text-sm text-muted">English, Urdu or Roman Urdu, one item per line or with commas.</p>
        <textarea id="order" rows={7} value={text} onChange={(e) => setText(e.target.value)} aria-describedby="order-hint" aria-invalid={error === "Paste or type the order first." || undefined} className={`${input} w-full`} />
        <div className="flex flex-wrap gap-2">
          <StateButton label="Draft the bill" loadingLabel="Reading order…" successLabel="Drafted" errorLabel="Try again" action={draft} />
          <button type="button" className={btn2} onClick={() => setText(EXAMPLE)}>Use an example order</button>
        </div>
        {error ? <p role="alert" className="text-danger">{error}</p> : null}
        {saved ? (
          <p role="status" className="rounded bg-brand-50 p-3 text-brand-900">{saved} <Link href="/" className="underline">See today</Link></p>
        ) : null}
      </div>

      <section aria-labelledby="draft-title" className="space-y-3">
        <h2 id="draft-title" className="text-lg font-semibold">Draft bill</h2>
        {!result ? (
          <p className="rounded border border-dashed border-line bg-white p-4 text-muted">The draft appears here. You check it before saving.</p>
        ) : (
          <>
            <p className="text-sm text-muted">
              Read by: <strong>{result.engine === "ai" ? "Claude (AI)" : "offline parser"}</strong>
              {result.note ? <span className="block text-warn">{result.note}</span> : null}
            </p>
            {lines.length === 0 ? (
              <p className="text-danger">No item matched the catalogue. Check spelling, or add the product in Inventory.</p>
            ) : (
              <table className="w-full rounded-lg border border-line bg-white text-sm">
                <caption className="sr-only">Draft bill lines</caption>
                <thead className="bg-paper text-left"><tr><th scope="col" className="px-3 py-2">Item</th><th scope="col" className="px-3 py-2">Qty</th><th scope="col" className="px-3 py-2 text-right">Amount</th><th scope="col"><span className="sr-only">Remove</span></th></tr></thead>
                <tbody className="divide-y divide-line">
                  {lines.map((l, i) => (
                    <tr key={l.productId}>
                      <th scope="row" className="px-3 py-2 text-left font-normal">
                        {l.name}
                        {stockOf(l.productId) < l.qty ? <span className="block text-xs text-danger">Only {stockOf(l.productId)} in stock</span> : null}
                      </th>
                      <td className="px-3 py-2">
                        <label htmlFor={`qty-${l.productId}`} className="sr-only">Quantity of {l.name}</label>
                        <input id={`qty-${l.productId}`} inputMode="decimal" value={l.qty} onChange={(e) => setQty(i, e.target.value)} className={`${input} w-16 py-1`} />
                      </td>
                      <td className="px-3 py-2 text-right">{formatRupees(l.qty * l.pricePaisa)}</td>
                      <td className="px-2"><button type="button" aria-label={`Remove ${l.name}`} className="rounded px-2 py-1 hover:bg-paper" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}>✕</button></td>
                    </tr>
                  ))}
                </tbody>
                <tfoot><tr><th scope="row" colSpan={2} className="px-3 py-2 text-left">Total</th><td className="px-3 py-2 text-right font-semibold">{formatRupees(billTotal(lines))}</td><td /></tr></tfoot>
              </table>
            )}
            {result.unmatched.length ? (
              <div className="rounded border border-line bg-white p-3 text-sm">
                <p className="font-medium">Not understood ({result.unmatched.length})</p>
                <ul className="list-disc pl-5 text-muted">{result.unmatched.map((u) => <li key={u}>{u}</li>)}</ul>
              </div>
            ) : null}
            {lines.length ? (
              <div className="space-y-3 rounded-lg border border-line bg-white p-4">
                <div>
                  <label htmlFor="customer" className="mb-1 block font-medium">Customer name</label>
                  <input id="customer" value={customer} onChange={(e) => setCustomer(e.target.value)} className={`${input} w-full`} autoComplete="off" />
                </div>
                <label className="flex items-center gap-2"><input type="checkbox" checked={onCredit} onChange={(e) => setOnCredit(e.target.checked)} /> Add to udhaar (pay later)</label>
                <button type="button" className={btn} onClick={save}>Save bill · {formatRupees(billTotal(lines))}</button>
              </div>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
