"use client";

import { useEffect, useState } from "react";
import {
  loadSettings,
  saveSettings,
  toInput,
  validateSettings,
  type SettingsErrors,
  type SettingsField,
  type SettingsInput,
} from "@/lib/settings";

const TEXT = {
  storeName: "Store name",
  phone: "Contact number",
  phoneHint: "Mobile number, for example 0300 1234567",
  threshold: "Low-stock threshold",
  thresholdHint: "Warn me when a product has this many items or fewer",
  language: "Receipt language",
  english: "English",
  urdu: "اردو",
  both: "Both / دونوں",
  save: "Save settings",
  saved: "Settings saved.",
  storageFailed: "Could not save on this device. Check that browser storage is allowed.",
  fixErrors: "Please fix the highlighted fields.",
};

const FIELD_ORDER: SettingsField[] = ["storeName", "phone", "lowStockThreshold", "receiptLanguage"];

const inputClass =
  "w-full rounded border border-line bg-white px-3 py-2 aria-[invalid=true]:border-danger";

export default function SettingsForm() {
  const [values, setValues] = useState<SettingsInput>({
    storeName: "",
    phone: "",
    lowStockThreshold: "",
    receiptLanguage: "both",
  });
  const [errors, setErrors] = useState<SettingsErrors>({});
  const [status, setStatus] = useState("");


  useEffect(() => {
    // Read saved settings after mount; localStorage does not exist during server rendering.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setValues(toInput(loadSettings()));
  }, []);

  function update(field: SettingsField, value: string) {
    setValues((v) => ({ ...v, [field]: value }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateSettings(values);
    if (!result.ok) {
      setErrors(result.errors);
      setStatus(TEXT.fixErrors);
      const first = FIELD_ORDER.find((f) => result.errors[f]);
      // receiptLanguage is a radio group: focus its first radio
      if (first) document.getElementById(first === "receiptLanguage" ? "receiptLanguage-en" : first)?.focus();
      return;
    }
    setErrors({});
    setValues(toInput(result.value)); // show the normalised phone number
    setStatus(saveSettings(result.value) ? TEXT.saved : TEXT.storageFailed);
  }

  const describedBy = (field: SettingsField, hintId?: string) =>
    [hintId, errors[field] ? `${field}-error` : undefined].filter(Boolean).join(" ") || undefined;

  const errorText = (field: SettingsField) =>
    errors[field] ? (
      <p id={`${field}-error`} className="mt-1 text-sm text-danger">
        {errors[field]}
      </p>
    ) : null;

  return (
    <form onSubmit={handleSubmit} noValidate className="max-w-md space-y-5">
      <div>
        <label htmlFor="storeName" className="mb-1 block font-medium">
          {TEXT.storeName}
        </label>
        <input
          id="storeName"
          name="storeName"
          autoComplete="organization"
          value={values.storeName}
          onChange={(e) => update("storeName", e.target.value)}
          aria-invalid={Boolean(errors.storeName)}
          aria-describedby={describedBy("storeName")}
          className={inputClass}
        />
        {errorText("storeName")}
      </div>

      <div>
        <label htmlFor="phone" className="mb-1 block font-medium">
          {TEXT.phone}
        </label>
        <p id="phone-hint" className="mb-1 text-sm text-muted">
          {TEXT.phoneHint}
        </p>
        <input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={values.phone}
          onChange={(e) => update("phone", e.target.value)}
          aria-invalid={Boolean(errors.phone)}
          aria-describedby={describedBy("phone", "phone-hint")}
          className={inputClass}
        />
        {errorText("phone")}
      </div>

      <div>
        <label htmlFor="lowStockThreshold" className="mb-1 block font-medium">
          {TEXT.threshold}
        </label>
        <p id="threshold-hint" className="mb-1 text-sm text-muted">
          {TEXT.thresholdHint}
        </p>
        <input
          id="lowStockThreshold"
          name="lowStockThreshold"
          inputMode="numeric"
          value={values.lowStockThreshold}
          onChange={(e) => update("lowStockThreshold", e.target.value)}
          aria-invalid={Boolean(errors.lowStockThreshold)}
          aria-describedby={describedBy("lowStockThreshold", "threshold-hint")}
          className={`${inputClass} max-w-32`}
        />
        {errorText("lowStockThreshold")}
      </div>

      <fieldset aria-describedby={describedBy("receiptLanguage")}>
        <legend className="mb-1 font-medium">{TEXT.language}</legend>
        <div className="flex flex-wrap gap-4">
          {(
            [
              ["en", TEXT.english, undefined],
              ["ur", TEXT.urdu, "ur"],
              ["both", TEXT.both, undefined],
            ] as const
          ).map(([value, label, lang]) => (
            <label key={value} className="flex items-center gap-2">
              <input
                id={`receiptLanguage-${value}`}
                type="radio"
                name="receiptLanguage"
                value={value}
                checked={values.receiptLanguage === value}
                onChange={() => update("receiptLanguage", value)}
              />
              <span lang={lang} dir={lang ? "rtl" : undefined} className={lang ? "font-urdu" : undefined}>
                {label}
              </span>
            </label>
          ))}
        </div>
        {errorText("receiptLanguage")}
      </fieldset>

      <button
        type="submit"
        className="rounded bg-brand-700 px-4 py-2 font-medium text-white hover:bg-brand-900"
      >
        {TEXT.save}
      </button>

      <p role="status" aria-live="polite" className="min-h-6 text-sm">
        {status}
      </p>
    </form>
  );
}
