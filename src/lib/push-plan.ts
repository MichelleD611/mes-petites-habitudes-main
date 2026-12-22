import { z } from "zod";

import { addDays, timeToMinutes } from "@/lib/dates";
import { itemsDueOn } from "@/lib/habits";
import { EVENING_ID, MAX_REPEATS, REPEAT_MS, reminderKey } from "@/lib/reminders";
import { HABIT_COLORS, type AppData, type DateKey } from "@/types";

/** Ce que le serveur doit connaître pour envoyer les rappels quand le site est fermé. */
const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const weekday = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4),
  z.literal(5),
  z.literal(6),
]);
const base = {
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(80),
  category: z.string().max(30),
  color: z.enum(HABIT_COLORS),
  reminder: z.object({ time: clock, enabled: z.boolean(), repeat: z.boolean() }).nullable(),
  createdAt: dateKey,
};
const itemSchema = z.discriminatedUnion("type", [
  z.object({
    ...base,
    type: z.literal("habit"),
    frequency: z.discriminatedUnion("kind", [
      z.object({ kind: z.literal("daily") }),
      z.object({ kind: z.literal("weekly"), days: z.array(weekday).max(7) }),
    ]),
  }),
  z.object({
    ...base,
    type: z.literal("task"),
    frequency: z.object({ kind: z.literal("once"), date: dateKey }),
  }),
]);

export const pushPlanSchema = z.object({
  items: z.array(itemSchema).max(300),
  /** Jour auquel se rapporte `doneIds` (le « aujourd'hui » de l'appareil). */
  doneDate: dateKey,
  doneIds: z.array(z.string().max(64)).max(300),
  remindersEnabled: z.boolean(),
  eveningReminder: z.boolean(),
  eveningTime: clock,
});
export type PushPlan = z.infer<typeof pushPlanSchema>;

export function buildPushPlan(data: AppData, today: DateKey): PushPlan {
  return {
    items: data.items,
    doneDate: today,
    doneIds: data.completions.filter((c) => c.date === today).map((c) => c.itemId),
    remindersEnabled: data.settings.remindersEnabled,
    eveningReminder: data.settings.eveningReminder,
    eveningTime: data.settings.eveningTime,
  };
}

export interface DuePush {
  key: string;
  title: string;
  body: string;
}

const REPEAT_MIN = REPEAT_MS / 60_000;
/** Au-delà de ce retard, un rappel manqué n'est plus envoyé (il serait hors de propos). */
export const FRESH_MIN = 5;

/**
 * Rappels à envoyer maintenant pour un appareil, et le nouveau journal d'envoi du jour.
 * `sent` compte les envois déjà faits aujourd'hui par clé "date|id".
 */
export function duePushes(
  plan: PushPlan,
  date: DateKey,
  nowMin: number,
  sent: Record<string, number>,
): { pushes: DuePush[]; sent: Record<string, number> } {
  const next = { ...sent };
  const pushes: DuePush[] = [];
  if (!plan.remindersEnabled) return { pushes, sent: next };

  const doneIds = plan.doneDate === date ? new Set(plan.doneIds) : new Set<string>();
  const pending = itemsDueOn(plan.items, date).filter((item) => !doneIds.has(item.id));

  const consider = (key: string, time: string, repeat: boolean, title: string, body: string) => {
    const elapsed = nowMin - timeToMinutes(time);
    if (elapsed < 0) return;
    const expected = repeat ? Math.min(MAX_REPEATS, Math.floor(elapsed / REPEAT_MIN) + 1) : 1;
    if ((next[key] ?? 0) >= expected) return;
    next[key] = expected;
    if (elapsed - (expected - 1) * REPEAT_MIN <= FRESH_MIN) pushes.push({ key, title, body });
  };

  for (const item of pending) {
    const reminder = item.reminder;
    if (!reminder || !reminder.enabled) continue;
    consider(
      reminderKey(date, item.id),
      reminder.time,
      reminder.repeat,
      item.name,
      `C'est l'heure (${reminder.time}).`,
    );
  }

  if (plan.eveningReminder && pending.length > 0) {
    consider(
      reminderKey(date, EVENING_ID),
      plan.eveningTime,
      false,
      "Rappel du soir",
      pending.length === 1
        ? "Il vous reste 1 tâche à faire aujourd'hui."
        : `Il vous reste ${pending.length} tâches à faire aujourd'hui.`,
    );
  }
  return { pushes, sent: next };
}

/** Date et heure locales d'un appareil, d'après son fuseau horaire. */
export function localClock(now: Date, timeZone: string): { date: DateKey; minutes: number } {
  let parts: Intl.DateTimeFormatPart[];
  const options: Intl.DateTimeFormatOptions = {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  };
  try {
    parts = new Intl.DateTimeFormat("en-CA", { ...options, timeZone }).formatToParts(now);
  } catch {
    parts = new Intl.DateTimeFormat("en-CA", { ...options, timeZone: "UTC" }).formatToParts(now);
  }
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "00";
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

/** Instant (ms) correspondant à une date et une heure locales dans un fuseau horaire. */
export function zonedToEpochMs(date: DateKey, minutes: number, timeZone: string): number {
  const [y, m, d] = date.split("-").map(Number);
  const wanted = Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1, 0, minutes);
  let guess = wanted;
  for (let i = 0; i < 3; i++) {
    const local = localClock(new Date(guess), timeZone);
    const [ly, lm, ld] = local.date.split("-").map(Number);
    const shown = Date.UTC(ly ?? 1970, (lm ?? 1) - 1, ld ?? 1, 0, local.minutes);
    if (shown === wanted) break;
    guess += wanted - shown;
  }
  return guess;
}

const LOOKAHEAD_DAYS = 8;

/**
 * Prochain moment (en secondes) où un rappel peut être à envoyer, strictement après `afterMs`.
 * null s'il n'y a rien de prévu.
 */
export function nextDueEpoch(plan: PushPlan, timeZone: string, afterMs: number): number | null {
  if (!plan.remindersEnabled) return null;
  const today = localClock(new Date(afterMs), timeZone).date;
  const dates = new Set<DateKey>();
  for (let i = 0; i < LOOKAHEAD_DAYS; i++) dates.add(addDays(today, i));
  for (const item of plan.items) {
    if (item.frequency.kind === "once" && item.frequency.date >= today) {
      dates.add(item.frequency.date);
    }
  }

  let best: number | null = null;
  const offer = (date: DateKey, minutes: number) => {
    if (minutes >= 24 * 60) return;
    const seconds = Math.round(zonedToEpochMs(date, minutes, timeZone) / 1000);
    if (seconds * 1000 > afterMs && (best === null || seconds < best)) best = seconds;
  };

  for (const date of dates) {
    const doneIds = plan.doneDate === date ? new Set(plan.doneIds) : new Set<string>();
    const pending = itemsDueOn(plan.items, date).filter((item) => !doneIds.has(item.id));
    for (const item of pending) {
      const reminder = item.reminder;
      if (!reminder || !reminder.enabled) continue;
      const repeats = reminder.repeat ? MAX_REPEATS : 1;
      for (let k = 0; k < repeats; k++) offer(date, timeToMinutes(reminder.time) + k * REPEAT_MIN);
    }
    if (plan.eveningReminder && pending.length > 0) offer(date, timeToMinutes(plan.eveningTime));
  }
  return best;
}
