"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { emptyStore, loadStore, saveStore, type StoreData } from "@/lib/store";

type Ctx = { data: StoreData; ready: boolean; update: (fn: (d: StoreData) => StoreData) => boolean; reset: () => void };
const StoreContext = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<StoreData>(emptyStore);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setData(loadStore());
    setReady(true);
  }, []);

  const update = useCallback((fn: (d: StoreData) => StoreData) => {
    let ok = true;
    setData((d) => {
      const next = fn(d);
      ok = saveStore(next);
      return next;
    });
    return ok;
  }, []);

  const reset = useCallback(() => {
    const fresh = emptyStore();
    saveStore(fresh);
    setData(fresh);
  }, []);

  return <StoreContext.Provider value={{ data, ready, update, reset }}>{children}</StoreContext.Provider>;
}

export function useStore(): Ctx {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
}
