import type { AppData, Settings } from "@/types";

const STORAGE_KEY = "petit-pas:v1";

export const DEFAULT_SETTINGS: Settings = {
  theme: "light",
  remindersEnabled: true,
  eveningReminder: true,
  eveningTime: "20:00",
  sound: true,
};

export function emptyData(): AppData {
  return {
    version: 1,
    items: [],
    completions: [],
    settings: { ...DEFAULT_SETTINGS },
    reminderLog: {},
    seenBadges: [],
  };
}

/** Lit les données enregistrées ; repart de zéro si elles sont absentes ou illisibles. */
export function loadData(): AppData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyData();
    const parsed = JSON.parse(raw) as Partial<AppData> | null;
    if (!parsed || !Array.isArray(parsed.items) || !Array.isArray(parsed.completions)) {
      return emptyData();
    }
    return {
      version: 1,
      items: parsed.items,
      completions: parsed.completions,
      settings: { ...DEFAULT_SETTINGS, ...parsed.settings },
      reminderLog: parsed.reminderLog ?? {},
      seenBadges: Array.isArray(parsed.seenBadges) ? parsed.seenBadges : [],
    };
  } catch {
    return emptyData();
  }
}

export function saveData(data: AppData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Stockage plein ou indisponible (navigation privée) : l'app continue en mémoire.
  }
}
