export type ReceiptLanguage = "en" | "ur" | "both";

/** Saved, validated settings. */
export type StoreSettings = {
  storeName: string;
  phone: string; // normalised: +923XXXXXXXXX
  lowStockThreshold: number;
  receiptLanguage: ReceiptLanguage;
};

/** What the form inputs hold before validation (all strings). */
export type SettingsInput = {
  storeName: string;
  phone: string;
  lowStockThreshold: string;
  receiptLanguage: string;
};

export type SettingsField = keyof SettingsInput;
export type SettingsErrors = Partial<Record<SettingsField, string>>;

export type ValidationResult =
  | { ok: true; value: StoreSettings }
  | { ok: false; errors: SettingsErrors };

export const STORAGE_KEY = "kiryana.settings.v1";

export const DEFAULT_SETTINGS: StoreSettings = {
  storeName: "Shahbaz General & Grocery Store",
  phone: "",
  lowStockThreshold: 5,
  receiptLanguage: "both",
};

const LANGUAGES: readonly ReceiptLanguage[] = ["en", "ur", "both"];

/** Returns +923XXXXXXXXX, or null if the text is not a Pakistani mobile number. */
export function normalisePhone(raw: string): string | null {
  const compact = raw.replace(/[\s-]/g, "");
  if (/^03\d{9}$/.test(compact)) return `+92${compact.slice(1)}`;
  if (/^\+923\d{9}$/.test(compact)) return compact;
  return null;
}

export function validateSettings(input: SettingsInput): ValidationResult {
  const errors: SettingsErrors = {};

  const storeName = input.storeName.trim();
  if (storeName.length === 0) errors.storeName = "Enter the store name.";
  else if (storeName.length < 2) errors.storeName = "Store name must be at least 2 characters.";
  else if (storeName.length > 60) errors.storeName = "Store name must be 60 characters or fewer.";

  const phone = normalisePhone(input.phone);
  if (input.phone.trim() === "") errors.phone = "Enter a contact number.";
  else if (phone === null) errors.phone = "Use a mobile number like 0300 1234567 or +923001234567.";

  const thresholdText = input.lowStockThreshold.trim();
  const threshold = Number(thresholdText);
  if (thresholdText === "") errors.lowStockThreshold = "Enter a low-stock threshold.";
  else if (!/^\d+$/.test(thresholdText) || !Number.isInteger(threshold))
    errors.lowStockThreshold = "Use a whole number, for example 5.";
  else if (threshold > 999) errors.lowStockThreshold = "Use a number from 0 to 999.";

  const language = input.receiptLanguage as ReceiptLanguage;
  if (!LANGUAGES.includes(language)) errors.receiptLanguage = "Choose a receipt language.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: { storeName, phone: phone as string, lowStockThreshold: threshold, receiptLanguage: language },
  };
}

export function toInput(settings: StoreSettings): SettingsInput {
  return {
    storeName: settings.storeName,
    phone: settings.phone,
    lowStockThreshold: String(settings.lowStockThreshold),
    receiptLanguage: settings.receiptLanguage,
  };
}

/** Reads saved settings; falls back to defaults if storage is missing, blocked or corrupt. */
export function loadSettings(storage: Storage | undefined = globalThis.localStorage): StoreSettings {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as StoreSettings;
    const check = validateSettings(toInput({ ...DEFAULT_SETTINGS, ...parsed }));
    return check.ok ? check.value : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

/** Returns false instead of throwing when storage is blocked or full. */
export function saveSettings(
  settings: StoreSettings,
  storage: Storage | undefined = globalThis.localStorage,
): boolean {
  try {
    if (!storage) return false;
    storage.setItem(STORAGE_KEY, JSON.stringify(settings));
    return true;
  } catch {
    return false;
  }
}
