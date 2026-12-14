import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { StoreProvider } from "@/components/StoreProvider";

export const metadata: Metadata = {
  title: "Kiryana Store Dashboard",
  description: "Internal dashboard for Shahbaz General & Grocery Store",
};

const NAV = [
  { href: "/", label: "Today" },
  { href: "/inventory", label: "Inventory" },
  { href: "/bills/new", label: "New bill" },
  { href: "/udhaar", label: "Udhaar khata" },
  { href: "/reports", label: "Reports" },
  { href: "/settings", label: "Settings" },
  { href: "/health", label: "Health" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:rounded focus:bg-white focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        <header className="border-b border-line bg-white">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
            <Link href="/" className="font-semibold text-brand-900">
              Shahbaz Store{" "}
              <span lang="ur" dir="rtl" className="font-urdu text-sm text-muted">
                شہباز کریانہ
              </span>
            </Link>
            <nav aria-label="Main">
              <ul className="flex flex-wrap gap-1 text-sm">
                {NAV.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="block rounded px-2 py-1 text-muted hover:bg-brand-50 hover:text-brand-900"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
          <StoreProvider>{children}</StoreProvider>
        </main>
      </body>
    </html>
  );
}
