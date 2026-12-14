"use client";

import { useStore } from "@/components/StoreProvider";
import { formatRupees } from "@/lib/money";
import { btn, btn2, EmptyState, Skeleton } from "@/components/Ui";

export default function ReportsView() {
  const { data, ready, reset } = useStore();
  if (!ready) return <Skeleton rows={4} />;
  if (data.bills.length === 0) return <EmptyState title="No bills to report yet" text="Reports fill in as you save bills." href="/bills/new" action="Make a bill" />;

  function downloadCsv() {
    const rows = [["date", "customer", "items", "total_rs", "udhaar"], ...data.bills.map((b) => [b.createdAt, b.customer, b.lines.map((l) => `${l.qty} x ${l.name}`).join("; "), (b.totalPaisa / 100).toFixed(2), b.onCredit ? "yes" : "no"])];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: "kiryana-bills.csv" });
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 print:hidden">
        <button type="button" className={btn} onClick={downloadCsv}>Download CSV</button>
        <button type="button" className={btn2} onClick={() => window.print()}>Print</button>
        <button type="button" className={btn2} onClick={() => { if (window.prompt('Type RESET to clear all demo data') === "RESET") reset(); }}>Reset demo data</button>
      </div>
      <div tabIndex={0} role="region" aria-label="Bills table, scrolls sideways" className="overflow-x-auto rounded-lg border border-line bg-white">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">All bills, newest first</caption>
          <thead className="bg-paper"><tr><th scope="col" className="px-3 py-2">When</th><th scope="col" className="px-3 py-2">Customer</th><th scope="col" className="px-3 py-2">Items</th><th scope="col" className="px-3 py-2 text-right">Total</th></tr></thead>
          <tbody className="divide-y divide-line">
            {data.bills.map((b) => (
              <tr key={b.id}>
                <td className="px-3 py-2 whitespace-nowrap">{new Date(b.createdAt).toLocaleString("en-PK", { dateStyle: "medium", timeStyle: "short" })}</td>
                <td className="px-3 py-2">{b.customer}{b.onCredit ? <span className="ml-1 rounded border border-warn px-1 text-xs text-ink">udhaar</span> : null}</td>
                <td className="px-3 py-2">{b.lines.map((l) => `${l.qty} × ${l.name}`).join(", ")}</td>
                <td className="px-3 py-2 text-right">{formatRupees(b.totalPaisa)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
