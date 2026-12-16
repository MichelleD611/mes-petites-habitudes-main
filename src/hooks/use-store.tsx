import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import { toDateKey } from "@/lib/dates";
import { buildDoneSet } from "@/lib/habits";
import { EMPTY_REMINDER_STATE } from "@/lib/reminders";
import { emptyData, loadData, saveData } from "@/lib/storage";
import type { AppData, DateKey, Item, NewItem, Reminder, ReminderState, Settings } from "@/types";

interface StoreValue {
  /** false tant que les données du navigateur ne sont pas chargées. */
  ready: boolean;
  data: AppData;
  today: DateKey;
  /** Horloge rafraîchie régulièrement (rappels, passage à minuit). */
  now: number;
  /** Clés "id|date" des éléments cochés. */
  done: Set<string>;
  addItem: (input: NewItem) => void;
  updateItem: (id: string, input: NewItem) => void;
  deleteItem: (id: string) => void;
  toggle: (itemId: string, date: DateKey) => void;
  updateReminder: (itemId: string, patch: Partial<Reminder>) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  patchReminderState: (key: string, patch: Partial<ReminderState>) => void;
  markBadgesSeen: (ids: string[]) => void;
  resetAll: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

const TICK_MS = 20_000;

function createItemId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();

  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
  bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(emptyData);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(0);

  // Chargement après l'hydratation : le serveur ne connaît pas le localStorage.
  useEffect(() => {
    const loaded = loadData();
    const todayKey = toDateKey(new Date());
    loaded.reminderLog = Object.fromEntries(
      Object.entries(loaded.reminderLog).filter(([key]) => key.startsWith(todayKey)),
    );
    setData(loaded);
    setNow(Date.now());
    setReady(true);

    const tick = () => setNow(Date.now());
    const interval = window.setInterval(tick, TICK_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  // Sauvegarde automatique à chaque changement.
  useEffect(() => {
    if (ready) saveData(data);
  }, [data, ready]);

  const theme = data.settings.theme;
  useEffect(() => {
    if (ready) document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme, ready]);

  const addItem = useCallback((input: NewItem) => {
    const item: Item = { ...input, id: createItemId(), createdAt: toDateKey(new Date()) };
    setData((d) => ({ ...d, items: [...d.items, item] }));
  }, []);

  const updateItem = useCallback((id: string, input: NewItem) => {
    setData((d) => ({
      ...d,
      items: d.items.map((existing): Item =>
        existing.id === id ? { ...input, id, createdAt: existing.createdAt } : existing,
      ),
    }));
  }, []);

  const deleteItem = useCallback((id: string) => {
    setData((d) => ({
      ...d,
      items: d.items.filter((item) => item.id !== id),
      completions: d.completions.filter((c) => c.itemId !== id),
    }));
  }, []);

  const toggle = useCallback((itemId: string, date: DateKey) => {
    setData((d) => {
      const exists = d.completions.some((c) => c.itemId === itemId && c.date === date);
      return {
        ...d,
        completions: exists
          ? d.completions.filter((c) => !(c.itemId === itemId && c.date === date))
          : [...d.completions, { itemId, date, completedAt: new Date().toISOString() }],
      };
    });
  }, []);

  const updateReminder = useCallback((itemId: string, patch: Partial<Reminder>) => {
    setData((d) => ({
      ...d,
      items: d.items.map((item): Item =>
        item.id === itemId && item.reminder
          ? { ...item, reminder: { ...item.reminder, ...patch } }
          : item,
      ),
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<Settings>) => {
    setData((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  }, []);

  const patchReminderState = useCallback((key: string, patch: Partial<ReminderState>) => {
    setData((d) => ({
      ...d,
      reminderLog: {
        ...d.reminderLog,
        [key]: { ...(d.reminderLog[key] ?? EMPTY_REMINDER_STATE), ...patch },
      },
    }));
  }, []);

  const markBadgesSeen = useCallback((ids: string[]) => {
    setData((d) => ({ ...d, seenBadges: Array.from(new Set([...d.seenBadges, ...ids])) }));
  }, []);

  const resetAll = useCallback(() => {
    setData((d) => ({ ...emptyData(), settings: d.settings }));
  }, []);

  const done = useMemo(() => buildDoneSet(data.completions), [data.completions]);
  const today = ready ? toDateKey(new Date(now)) : "";

  const value = useMemo<StoreValue>(
    () => ({
      ready,
      data,
      today,
      now,
      done,
      addItem,
      updateItem,
      deleteItem,
      toggle,
      updateReminder,
      updateSettings,
      patchReminderState,
      markBadgesSeen,
      resetAll,
    }),
    [
      ready,
      data,
      today,
      now,
      done,
      addItem,
      updateItem,
      deleteItem,
      toggle,
      updateReminder,
      updateSettings,
      patchReminderState,
      markBadgesSeen,
      resetAll,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const value = useContext(StoreContext);
  if (!value) throw new Error("useStore doit être utilisé dans <StoreProvider>.");
  return value;
}
