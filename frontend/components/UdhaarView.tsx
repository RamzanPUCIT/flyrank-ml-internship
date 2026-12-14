"use client";

import { useState } from "react";
import { useStore } from "@/components/StoreProvider";
import { addPayment, balances } from "@/lib/store";
import { formatRupees } from "@/lib/money";
import { btn, EmptyState, input, Skeleton } from "@/components/Ui";

export default function UdhaarView() {
  const { data, ready, update } = useStore();
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [status, setStatus] = useState("");
  if (!ready) return <Skeleton rows={3} />;
  const list = balances(data);
  if (list.length === 0) return <EmptyState title="Nobody owes anything" text="Save a bill with “Add to udhaar” and it shows up here." href="/bills/new" action="Make a bill" />;

  function pay(customer: string, owed: number) {
    const raw = (amounts[customer] ?? "").trim();
    const rupees = Number(raw);
    if (!/^\d+(\.\d{1,2})?$/.test(raw) || rupees <= 0) return setStatus(`Enter the amount ${customer} paid, in rupees.`);
    const paisa = Math.round(rupees * 100);
    if (paisa > owed) return setStatus(`${customer} only owes ${formatRupees(owed)}.`);
    update((d) => addPayment(d, customer, paisa));
    setAmounts((a) => ({ ...a, [customer]: "" }));
    setStatus(`${formatRupees(paisa)} received from ${customer}.`);
  }

  return (
    <div className="space-y-3">
      <p role="status" className="min-h-5 text-sm">{status}</p>
      <ul className="divide-y divide-line rounded-lg border border-line bg-white">
        {list.map((b) => (
          <li key={b.customer} className="flex flex-wrap items-end justify-between gap-3 px-4 py-3">
            <div><p className="font-medium">{b.customer}</p><p className="text-danger">{formatRupees(b.owedPaisa)} owed</p></div>
            <form className="flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); pay(b.customer, b.owedPaisa); }}>
              <div>
                <label htmlFor={`pay-${b.customer}`} className="block text-sm">Paid (Rs)</label>
                <input id={`pay-${b.customer}`} inputMode="decimal" value={amounts[b.customer] ?? ""} onChange={(e) => setAmounts((a) => ({ ...a, [b.customer]: e.target.value }))} className={`${input} w-28`} />
              </div>
              <button type="submit" className={btn}>Record payment</button>
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
