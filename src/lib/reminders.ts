import { minutesOfDay, timeToMinutes } from "@/lib/dates";
import { completionKey, itemsDueOn } from "@/lib/habits";
import type { AppData, DateKey, ReminderState } from "@/types";

export const SNOOZE_MS = 10 * 60 * 1000;
export const REPEAT_MS = 10 * 60 * 1000;
export const MAX_REPEATS = 6;
export const EVENING_ID = "evening";

export const reminderKey = (date: DateKey, id: string) => `${date}|${id}`;

export const EMPTY_REMINDER_STATE: ReminderState = {
  notifiedAt: null,
  notifyCount: 0,
  snoozedUntil: null,
  dismissed: false,
};

export interface ActiveReminder {
  key: string;
  kind: "item" | "evening";
  itemId: string | null;
  title: string;
  body: string;
  repeat: boolean;
  state: ReminderState;
}

/** Rappels à afficher maintenant : heure passée, pas fait, ni reporté ni ignoré. */
export function activeReminders(
  data: AppData,
  done: Set<string>,
  today: DateKey,
  now: number,
): ActiveReminder[] {
  if (!data.settings.remindersEnabled) return [];
  const nowMin = minutesOfDay(now);
  const visible = (state: ReminderState) =>
    !state.dismissed && (state.snoozedUntil === null || state.snoozedUntil <= now);

  const pending = itemsDueOn(data.items, today).filter(
    (item) => !done.has(completionKey(item.id, today)),
  );
  const result: ActiveReminder[] = [];

  for (const item of pending) {
    const reminder = item.reminder;
    if (!reminder || !reminder.enabled || timeToMinutes(reminder.time) > nowMin) continue;
    const key = reminderKey(today, item.id);
    const state = data.reminderLog[key] ?? EMPTY_REMINDER_STATE;
    if (!visible(state)) continue;
    result.push({
      key,
      kind: "item",
      itemId: item.id,
      title: item.name,
      body: `C'est l'heure (${reminder.time}).`,
      repeat: reminder.repeat,
      state,
    });
  }

  if (
    data.settings.eveningReminder &&
    pending.length > 0 &&
    timeToMinutes(data.settings.eveningTime) <= nowMin
  ) {
    const key = reminderKey(today, EVENING_ID);
    const state = data.reminderLog[key] ?? EMPTY_REMINDER_STATE;
    if (visible(state)) {
      result.push({
        key,
        kind: "evening",
        itemId: null,
        title: "Rappel du soir",
        body:
          pending.length === 1
            ? "Il vous reste 1 tâche à faire aujourd'hui."
            : `Il vous reste ${pending.length} tâches à faire aujourd'hui.`,
        repeat: false,
        state,
      });
    }
  }
  return result;
}

/** Faut-il (re)notifier ce rappel maintenant ? */
export function shouldNotify(reminder: ActiveReminder, now: number): boolean {
  const { notifiedAt, snoozedUntil, notifyCount } = reminder.state;
  if (notifiedAt === null) return true;
  if (snoozedUntil !== null && snoozedUntil <= now && notifiedAt < snoozedUntil) return true;
  return reminder.repeat && notifyCount < MAX_REPEATS && now - notifiedAt >= REPEAT_MS;
}
