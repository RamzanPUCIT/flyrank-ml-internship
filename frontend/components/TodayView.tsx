"use client";

import Link from "next/link";
import { useStore } from "@/components/StoreProvider";
import { balances, todaySales } from "@/lib/store";
import { loadSettings } from "@/lib/settings";
import { formatRupees } from "@/lib/money";
import { EmptyState, Skeleton } from "@/components/Ui";

export default function TodayView() {
  const { data, ready } = useStore();
  if (!ready) return <Skeleton rows={4} />;
  const sales = todaySales(data);
  const threshold = loadSettings().lowStockThreshold;
  const low = data.products.filter((p) => p.stock <= threshold).sort((a, b) => a.stock - b.stock);
  const owed = balances(data);
  const owedTotal = owed.reduce((s, b) => s + b.owedPaisa, 0);

  return (
    <div className="space-y-6">
      <dl className="grid gap-3 sm:grid-cols-3">
        {[
          ["Sales today", formatRupees(sales.totalPaisa), `${sales.count} bill${sales.count === 1 ? "" : "s"}`],
          ["Low on stock", String(low.length), `at or below ${threshold}`],
          ["Udhaar owed", formatRupees(owedTotal), `${owed.length} customer${owed.length === 1 ? "" : "s"}`],
        ].map(([k, v, sub]) => (
          <div key={k} className="rounded-lg border border-line bg-white p-4">
            <dt className="text-sm text-muted">{k}</dt>
            <dd className="text-2xl font-semibold">{v}</dd>
            <dd className="text-sm text-muted">{sub}</dd>
          </div>
        ))}
      </dl>

      {sales.count === 0 ? (
        <EmptyState title="No bills yet today" text="Paste a customer's WhatsApp order and the dashboard drafts the bill." href="/bills/new" action="Make the first bill" />
      ) : null}

      <section aria-labelledby="low-title" className="space-y-2">
        <h2 id="low-title" className="text-lg font-semibold">Reorder soon</h2>
        {low.length === 0 ? (
          <p className="text-muted">Everything is above the threshold.</p>
        ) : (
          <ul className="divide-y divide-line rounded-lg border border-line bg-white">
            {low.map((p) => (
              <li key={p.id} className="flex justify-between px-4 py-2">
                <span>{p.name} <span lang="ur" dir="rtl" className="font-urdu text-sm text-muted">{p.urdu}</span></span>
                <span className={p.stock === 0 ? "font-semibold text-danger" : "text-warn"}>{p.stock === 0 ? "Out of stock" : `${p.stock} left`}</span>
              </li>
            ))}
          </ul>
        )}
        <Link href="/inventory" className="text-sm text-brand-700 underline">Update stock</Link>
      </section>
    </div>
  );
}
