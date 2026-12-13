"use client";

import { useState } from "react";
import StateButton from "@/components/StateButton";

type Mode = "random" | "success" | "failure";

function fakeRequest(mode: Mode): Promise<void> {
  const delay = 600 + Math.random() * 1200;
  const fail = mode === "failure" || (mode === "random" && Math.random() < 0.2);
  return new Promise((resolve, reject) => setTimeout(() => (fail ? reject(new Error("failed")) : resolve()), delay));
}

export default function MotionDemo() {
  const [mode, setMode] = useState<Mode>("random");

  return (
    <div className="space-y-5">
      <fieldset className="space-y-1">
        <legend className="font-medium">Next request</legend>
        <div className="flex flex-wrap gap-4 text-sm">
          {(
            [
              ["random", "Random (20% fail)"],
              ["success", "Always succeed"],
              ["failure", "Always fail"],
            ] as const
          ).map(([value, text]) => (
            <label key={value} className="flex items-center gap-2">
              <input type="radio" name="mode" value={value} checked={mode === value} onChange={() => setMode(value)} />
              {text}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-start gap-4">
        <StateButton
          label="Save bill"
          loadingLabel="Saving…"
          successLabel="Saved"
          errorLabel="Try again"
          action={() => fakeRequest(mode)}
        />
        <StateButton
          variant="secondary"
          label="Add to bill"
          loadingLabel="Adding…"
          successLabel="Added"
          errorLabel="Try again"
          action={() => fakeRequest(mode)}
        />
        <StateButton
          label="Print receipt"
          loadingLabel="Printing…"
          successLabel="Printed"
          errorLabel="Try again"
          action={() => fakeRequest(mode)}
          disabled
        />
      </div>
    </div>
  );
}
