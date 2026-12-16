import { addDays, weekdayOf, WEEKDAY_ORDER, WEEKDAY_SHORT } from "@/lib/dates";
import type { Completion, DateKey, Item } from "@/types";

export const completionKey = (itemId: string, date: DateKey) => `${itemId}|${date}`;

export function buildDoneSet(completions: Completion[]): Set<string> {
  return new Set(completions.map((c) => completionKey(c.itemId, c.date)));
}

/** L'élément est-il prévu ce jour-là ? */
export function isDueOn(item: Item, date: DateKey): boolean {
  const f = item.frequency;
  if (f.kind === "once") return f.date === date;
  if (date < item.createdAt) return false;
  if (f.kind === "daily") return true;
  return f.days.includes(weekdayOf(date));
}

export function itemsDueOn(items: Item[], date: DateKey): Item[] {
  return items.filter((item) => isDueOn(item, date));
}

export interface DayProgress {
  date: DateKey;
  done: number;
  total: number;
}

export function dayProgress(items: Item[], done: Set<string>, date: DateKey): DayProgress {
  const due = itemsDueOn(items, date);
  return {
    date,
    total: due.length,
    done: due.filter((item) => done.has(completionKey(item.id, date))).length,
  };
}

export function rangeProgress(items: Item[], done: Set<string>, days: DateKey[]): DayProgress[] {
  return days.map((date) => dayProgress(items, done, date));
}

/** Taux de réussite (0–100) sur une période ; 0 si rien n'était prévu. */
export function successRate(days: DayProgress[]): number {
  const total = days.reduce((sum, d) => sum + d.total, 0);
  const done = days.reduce((sum, d) => sum + d.done, 0);
  return total === 0 ? 0 : Math.round((done / total) * 100);
}

const MAX_LOOKBACK = 3650;

/**
 * Série en cours : nombre de jours prévus consécutifs réussis.
 * Un jour non prévu ne casse pas la série, et aujourd'hui ne la casse pas tant qu'il n'est pas fini.
 */
export function currentStreak(item: Item, done: Set<string>, today: DateKey): number {
  let date = today;
  if (isDueOn(item, date) && !done.has(completionKey(item.id, date))) date = addDays(date, -1);
  let streak = 0;
  for (let i = 0; i < MAX_LOOKBACK && date >= item.createdAt; i++) {
    if (isDueOn(item, date)) {
      if (!done.has(completionKey(item.id, date))) break;
      streak++;
    }
    date = addDays(date, -1);
  }
  return streak;
}

/** Meilleure série jamais atteinte. */
export function bestStreak(item: Item, done: Set<string>, today: DateKey): number {
  let best = 0;
  let run = 0;
  let date = item.createdAt;
  for (let i = 0; i < MAX_LOOKBACK && date <= today; i++) {
    if (isDueOn(item, date)) {
      if (done.has(completionKey(item.id, date))) {
        run++;
        best = Math.max(best, run);
      } else if (date !== today) {
        run = 0;
      }
    }
    date = addDays(date, 1);
  }
  return best;
}

/** Nombre de jours où tout ce qui était prévu a été fait. */
export function perfectDays(items: Item[], done: Set<string>, today: DateKey): number {
  const first = items.reduce<DateKey>((min, item) => {
    const start = item.frequency.kind === "once" ? item.frequency.date : item.createdAt;
    return start < min ? start : min;
  }, today);
  let count = 0;
  let date = first;
  for (let i = 0; i < MAX_LOOKBACK && date <= today; i++) {
    const p = dayProgress(items, done, date);
    if (p.total > 0 && p.done === p.total) count++;
    date = addDays(date, 1);
  }
  return count;
}

export function frequencyLabel(item: Item): string {
  const f = item.frequency;
  if (f.kind === "daily") return "Tous les jours";
  if (f.kind === "once") return "Une seule fois";
  if (f.days.length === 7) return "Tous les jours";
  return WEEKDAY_ORDER.filter((d) => f.days.includes(d))
    .map((d) => WEEKDAY_SHORT[d])
    .join(", ");
}
