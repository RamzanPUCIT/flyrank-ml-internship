"use client";

import { useState } from "react";
import { useStore } from "@/components/StoreProvider";
import { formatRupees } from "@/lib/money";
import { input, Skeleton } from "@/components/Ui";

export default function InventoryView() {
  const { data, ready, update } = useStore();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  if (!ready) return <Skeleton rows={6} />;
  const term = q.trim().toLowerCase();
  const rows = data.products.filter((p) => !term || [p.name, p.urdu, ...p.aliases].some((a) => a.toLowerCase().includes(term)));

  function setStock(id: string, value: string) {
    const n = Number(value);
    if (!/^\d+$/.test(value) || n > 9999) return setStatus("Stock must be a whole number from 0 to 9999.");
    const ok = update((d) => ({ ...d, products: d.products.map((p) => (p.id === id ? { ...p, stock: n } : p)) }));
    setStatus(ok ? "Stock saved." : "Could not save on this device.");
  }

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="search" className="mb-1 block font-medium">Search products</label>
        <input id="search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="atta, cheeni, دودھ…" className={`${input} w-full max-w-sm`} />
      </div>
      <p role="status" className="min-h-5 text-sm">{status}</p>
      {rows.length === 0 ? (
        <p className="rounded border border-dashed border-line bg-white p-4 text-muted">No product matches “{q}”. Try a Roman Urdu or Urdu name.</p>
      ) : (
        <div tabIndex={0} role="region" aria-label="Products table, scrolls sideways" className="overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Products and stock</caption>
            <thead className="bg-paper">
              <tr><th scope="col" className="px-3 py-2">Product</th><th scope="col" className="px-3 py-2">Price</th><th scope="col" className="px-3 py-2">Stock</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((p) => (
                <tr key={p.id}>
                  <th scope="row" className="px-3 py-2 text-left font-normal">
                    {p.name}<br /><span lang="ur" dir="rtl" className="font-urdu text-muted">{p.urdu}</span>
                  </th>
                  <td className="px-3 py-2 whitespace-nowrap">{formatRupees(p.pricePaisa)} / {p.unit}</td>
                  <td className="px-3 py-2">
                    <label className="sr-only" htmlFor={`stock-${p.id}`}>Stock of {p.name}</label>
                    <input id={`stock-${p.id}`} inputMode="numeric" defaultValue={p.stock} onBlur={(e) => e.target.value !== String(p.stock) && setStock(p.id, e.target.value)} className={`${input} w-20`} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
