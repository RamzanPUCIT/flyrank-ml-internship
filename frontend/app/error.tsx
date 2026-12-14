"use client";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="space-y-3 rounded-lg border border-danger/30 bg-white p-6">
      <h1 className="text-xl font-semibold">Something went wrong on this screen</h1>
      <p className="text-muted">Your saved bills are safe on this device. {error.message ? `(${error.message})` : ""}</p>
      <button type="button" onClick={reset} className="rounded-md bg-brand-700 px-4 py-2 font-medium text-white">Try again</button>
    </div>
  );
}
