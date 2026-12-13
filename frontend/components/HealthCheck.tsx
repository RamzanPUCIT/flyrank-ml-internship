"use client";

import { useEffect, useState } from "react";

type BuildInfo = { app: string; version: string; commit: string; builtAt: string; status: string };
type Check<T> = { state: "loading" } | { state: "ok"; data: T } | { state: "error"; message: string } | { state: "skipped" };

const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "";
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

export default function HealthCheck() {
  const [build, setBuild] = useState<Check<BuildInfo>>({ state: "loading" });
  const [api, setApi] = useState<Check<unknown>>(apiUrl ? { state: "loading" } : { state: "skipped" });

  useEffect(() => {
    getJson<BuildInfo>(`${basePath}/health.json`)
      .then((data) => setBuild({ state: "ok", data }))
      .catch((e: Error) => setBuild({ state: "error", message: e.message }));
    if (apiUrl) {
      getJson<unknown>(`${apiUrl}/health`)
        .then((data) => setApi({ state: "ok", data }))
        .catch((e: Error) => setApi({ state: "error", message: e.message }));
    }
  }, []);

  return (
    <dl className="grid max-w-lg grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded border border-line bg-white p-4 text-sm">
      <dt className="font-medium">Frontend build</dt>
      <dd aria-live="polite">
        {build.state === "loading" && "Checking…"}
        {build.state === "error" && <span className="text-danger">Not reachable ({build.message})</span>}
        {build.state === "ok" && (
          <span>
            <span className="font-medium text-brand-700">● {build.data.status}</span> · v{build.data.version} · commit{" "}
            <code>{build.data.commit}</code> · built {new Date(build.data.builtAt).toLocaleString("en-PK")}
          </span>
        )}
      </dd>
      <dt className="font-medium">Store backend</dt>
      <dd aria-live="polite">
        {api.state === "skipped" && <span className="text-muted">Not configured (set NEXT_PUBLIC_API_URL)</span>}
        {api.state === "loading" && "Checking…"}
        {api.state === "error" && <span className="text-danger">Not reachable ({api.message})</span>}
        {api.state === "ok" && <span className="font-medium text-brand-700">● ok</span>}
      </dd>
    </dl>
  );
}
