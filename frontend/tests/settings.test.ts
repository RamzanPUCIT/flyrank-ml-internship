import { describe, expect, it } from "vitest";
import { loadSettings, normalisePhone, saveSettings, validateSettings, DEFAULT_SETTINGS } from "@/lib/settings";

const valid = { storeName: "Shahbaz Store", phone: "0300 1234567", lowStockThreshold: "5", receiptLanguage: "both" };

describe("normalisePhone", () => {
  it.each([
    ["0300 1234567", "+923001234567"],
    ["0300-1234567", "+923001234567"],
    ["03001234567", "+923001234567"],
    ["+923001234567", "+923001234567"],
  ])("accepts %s", (raw, expected) => expect(normalisePhone(raw)).toBe(expected));

  it.each(["0300123456", "04235761234", "+4471234567890", "abc", "923001234567"])("rejects %s", (raw) =>
    expect(normalisePhone(raw)).toBeNull(),
  );
});

describe("validateSettings", () => {
  it("returns typed, normalised values for valid input", () => {
    const r = validateSettings({ ...valid, storeName: "  Shahbaz Store  " });
    expect(r).toEqual({
      ok: true,
      value: { storeName: "Shahbaz Store", phone: "+923001234567", lowStockThreshold: 5, receiptLanguage: "both" },
    });
  });

  it.each(["-1", "2.5", "", "abc", "1000", " "])("rejects threshold %j", (t) => {
    const r = validateSettings({ ...valid, lowStockThreshold: t });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors.lowStockThreshold).toBeTruthy();
  });

  it("accepts 0 and 999 as thresholds", () => {
    expect(validateSettings({ ...valid, lowStockThreshold: "0" }).ok).toBe(true);
    expect(validateSettings({ ...valid, lowStockThreshold: "999" }).ok).toBe(true);
  });

  it("rejects a blank or too long store name and an unknown language", () => {
    const r = validateSettings({ storeName: " ", phone: "", lowStockThreshold: "5", receiptLanguage: "fr" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["phone", "receiptLanguage", "storeName"]);
    const long = validateSettings({ ...valid, storeName: "x".repeat(61) });
    expect(long.ok).toBe(false);
  });
});

describe("storage helpers", () => {
  it("round-trips saved settings", () => {
    const s = { ...DEFAULT_SETTINGS, phone: "+923001234567", lowStockThreshold: 9 };
    expect(saveSettings(s)).toBe(true);
    expect(loadSettings()).toEqual(s);
  });

  it("falls back to defaults on corrupt data", () => {
    localStorage.setItem("kiryana.settings.v1", "{not json");
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it("returns false instead of throwing when storage is blocked", () => {
    const blocked = { setItem: () => { throw new Error("QuotaExceededError"); } } as unknown as Storage;
    expect(saveSettings(DEFAULT_SETTINGS, blocked)).toBe(false);
  });
});
