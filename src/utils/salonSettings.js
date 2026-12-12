import { normalizeCurrencyCode } from "./currency";

const SETTINGS_CACHE_PREFIX = "skillify_salon_settings";
export const SETTINGS_UPDATED_EVENT = "skillify-settings-updated";

export const getSalonSettingsCacheKey = (cafeId) => `${SETTINGS_CACHE_PREFIX}:${cafeId || "global"}`;

export const readSalonSettingsCache = (cafeId) => {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(getSalonSettingsCacheKey(cafeId));
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const writeSalonSettingsCache = (cafeId, settings) => {
  if (typeof window === "undefined") return;
  const key = getSalonSettingsCacheKey(cafeId);
  try {
    window.localStorage.setItem(key, JSON.stringify(settings || {}));
  } catch {
    return;
  }
  window.dispatchEvent(
    new CustomEvent(SETTINGS_UPDATED_EVENT, {
      detail: { cafeId: cafeId || "global", settings: settings || {} }
    })
  );
};

export const extractCurrencyCodeFromSettings = (settings) =>
  normalizeCurrencyCode(
    settings?.advancedSettings?.genericSettings?.defaultCurrency ||
    settings?.advancedSettings?.genericSettings?.currency ||
      settings?.genericSettings?.defaultCurrency ||
      settings?.genericSettings?.currency ||
      settings?.defaultCurrency ||
      settings?.currency ||
      "INR"
  );
