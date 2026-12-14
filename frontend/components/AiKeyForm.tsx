"use client";

import { useEffect, useState } from "react";
import { AI_KEY_STORAGE, getApiKey } from "@/lib/aiParser";
import { btn, btn2, input } from "@/components/Ui";

export default function AiKeyForm() {
  const [key, setKey] = useState("");
  const [has, setHas] = useState(false);
  const [status, setStatus] = useState("");
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setHas(Boolean(getApiKey())), []);

  function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      if (!key.trim().startsWith("sk-")) return setStatus("That does not look like an Anthropic API key (it starts with sk-).");
      localStorage.setItem(AI_KEY_STORAGE, key.trim());
      setKey(""); setHas(true); setStatus("Key saved on this device only.");
    } catch {
      setStatus("Could not save on this device.");
    }
  }

  return (
    <section aria-labelledby="ai-title" className="max-w-md space-y-3 rounded-lg border border-line bg-white p-4">
      <h2 id="ai-title" className="text-lg font-semibold">AI order reading</h2>
      <p className="text-sm text-muted">
        With an Anthropic API key, new bills are read by Claude. Without one, the offline parser is used. The key stays in this browser and is sent only to api.anthropic.com.
      </p>
      <p className="text-sm">Status: <strong>{has ? "Claude is on" : "offline parser"}</strong></p>
      <form onSubmit={save} className="flex flex-wrap items-end gap-2">
        <div className="grow">
          <label htmlFor="apikey" className="mb-1 block text-sm font-medium">API key</label>
          <input id="apikey" type="password" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} className={`${input} w-full`} />
        </div>
        <button type="submit" className={btn}>Save key</button>
        {has ? <button type="button" className={btn2} onClick={() => { try { localStorage.removeItem(AI_KEY_STORAGE); } catch {} setHas(false); setStatus("Key removed."); }}>Remove key</button> : null}
      </form>
      <p role="status" className="min-h-5 text-sm">{status}</p>
    </section>
  );
}
