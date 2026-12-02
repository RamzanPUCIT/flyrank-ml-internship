import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "AI Decision Flow", description: "React Flow + Inngest + LLM YES/NO workflow" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
