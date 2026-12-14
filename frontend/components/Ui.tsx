import Link from "next/link";
import type { ReactNode } from "react";

export const btn = "inline-flex items-center justify-center rounded-md bg-brand-700 px-4 py-2 font-medium text-white hover:bg-brand-900 disabled:opacity-50";
export const btn2 = "inline-flex items-center justify-center rounded-md border border-line bg-white px-3 py-2 font-medium hover:bg-brand-50";
export const input = "rounded border border-line bg-white px-3 py-2";

export function PageTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-5 space-y-1">
      <h1 id="page-title" className="text-2xl font-semibold">{title}</h1>
      {children ? <p className="text-muted">{children}</p> : null}
    </div>
  );
}

export function EmptyState({ title, text, href, action }: { title: string; text: string; href: string; action: string }) {
  return (
    <div className="rounded-lg border border-dashed border-line bg-white p-6 text-center">
      <p className="font-medium">{title}</p>
      <p className="mt-1 text-sm text-muted">{text}</p>
      <Link href={href} className={`${btn} mt-3`}>{action}</Link>
    </div>
  );
}

export function Skeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-2">
      {Array.from({ length: rows }, (_, i) => <div key={i} className="h-10 animate-pulse rounded bg-line motion-reduce:animate-none" />)}
    </div>
  );
}
