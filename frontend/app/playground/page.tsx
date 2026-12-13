import PlaygroundDemo from "@/playground/PlaygroundDemo";

export const metadata = { title: "Component playground · Kiryana Store Dashboard" };

export default function PlaygroundPage() {
  return (
    <section aria-labelledby="pg-title" className="space-y-6">
      <div>
        <h1 id="pg-title" className="text-2xl font-semibold">
          Component playground (FE-05)
        </h1>
        <p className="text-muted">
          Hand-built modal, tabs and disclosure next to shadcn/ui&apos;s dialog and tabs. Try them with the keyboard only.
        </p>
      </div>
      <PlaygroundDemo />
    </section>
  );
}
