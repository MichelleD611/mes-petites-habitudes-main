import { describe, expect, it } from "vitest";

import { badgeProgress } from "@/lib/badges";
import { addDays, weekdayOf } from "@/lib/dates";
import {
  bestStreak,
  buildDoneSet,
  completionKey,
  currentStreak,
  dayProgress,
  isDueOn,
  perfectDays,
} from "@/lib/habits";
import { isPreviewHost } from "@/lib/pwa";
import { activeReminders, reminderKey, shouldNotify, SNOOZE_MS } from "@/lib/reminders";
import { emptyData } from "@/lib/storage";
import type { AppData, Habit, Task } from "@/types";

const TODAY = "2026-12-15"; // un mardi
const START = "2026-12-01";

const daily: Habit = {
  id: "h1",
  type: "habit",
  name: "Marcher",
  category: "Santé",
  color: "sage",
  frequency: { kind: "daily" },
  reminder: { time: "08:00", enabled: true, repeat: false },
  createdAt: START,
};
const weekly: Habit = { ...daily, id: "h2", frequency: { kind: "weekly", days: [1, 3] }, reminder: null };
const once: Task = {
  ...daily,
  id: "t1",
  type: "task",
  frequency: { kind: "once", date: TODAY },
  reminder: null,
};

const doneOn = (id: string, dates: string[]) => new Set(dates.map((d) => completionKey(id, d)));
const at = (hour: number, minute = 0) => new Date(2026, 11, 15, hour, minute).getTime();

describe("fréquences", () => {
  it("tous les jours : prévu chaque jour à partir de la création", () => {
    expect(isDueOn(daily, TODAY)).toBe(true);
    expect(isDueOn(daily, "2026-11-30")).toBe(false);
  });
  it("certains jours : prévu uniquement ces jours-là", () => {
    expect(weekdayOf(TODAY)).toBe(2);
    expect(isDueOn(weekly, TODAY)).toBe(false);
    expect(isDueOn(weekly, addDays(TODAY, 1))).toBe(true);
  });
  it("une seule fois : prévu uniquement à sa date", () => {
    expect(isDueOn(once, TODAY)).toBe(true);
    expect(isDueOn(once, addDays(TODAY, 1))).toBe(false);
  });
});

describe("progression du jour", () => {
  it("compte les tâches faites sur les tâches prévues", () => {
    const done = buildDoneSet([{ itemId: "h1", date: TODAY, completedAt: "" }]);
    expect(dayProgress([daily, weekly, once], done, TODAY)).toEqual({ date: TODAY, done: 1, total: 2 });
  });
});

describe("séries", () => {
  it("compte les jours consécutifs, aujourd'hui inclus s'il est fait", () => {
    const done = doneOn("h1", [TODAY, addDays(TODAY, -1), addDays(TODAY, -2)]);
    expect(currentStreak(daily, done, TODAY)).toBe(3);
  });
  it("ne casse pas la série tant qu'aujourd'hui n'est pas fini", () => {
    const done = doneOn("h1", [addDays(TODAY, -1), addDays(TODAY, -2)]);
    expect(currentStreak(daily, done, TODAY)).toBe(2);
  });
  it("retombe à zéro après un jour manqué", () => {
    const done = doneOn("h1", [addDays(TODAY, -2), addDays(TODAY, -3)]);
    expect(currentStreak(daily, done, TODAY)).toBe(0);
    expect(bestStreak(daily, done, TODAY)).toBe(2);
  });
  it("ignore les jours non prévus pour une habitude de certains jours", () => {
    // lundi 14, mercredi 9, lundi 7
    const done = doneOn("h2", ["2026-12-14", "2026-12-09", "2026-12-07"]);
    expect(currentStreak(weekly, done, TODAY)).toBe(3);
  });
});

describe("badges", () => {
  it("débloque le badge 7 jours après 7 jours d'affilée, pas avant", () => {
    const dates = (n: number) => Array.from({ length: n }, (_, i) => addDays(TODAY, -i));
    const badge = (n: number) =>
      badgeProgress([daily], doneOn("h1", dates(n)), n, TODAY).find((b) => b.badge.id === "streak-7");
    expect(badge(6)?.unlocked).toBe(false);
    expect(badge(7)?.unlocked).toBe(true);
  });
  it("compte une journée parfaite quand tout est fait", () => {
    const done = new Set([completionKey("h1", TODAY), completionKey("t1", TODAY)]);
    expect(perfectDays([daily, once], done, TODAY)).toBe(1);
    expect(perfectDays([daily, once], doneOn("h1", [TODAY]), TODAY)).toBe(0);
  });
});

describe("rappels", () => {
  const data = (patch: Partial<AppData> = {}): AppData => ({ ...emptyData(), items: [daily], ...patch });

  it("affiche le rappel une fois l'heure passée, pas avant", () => {
    expect(activeReminders(data(), new Set(), TODAY, at(7, 59))).toHaveLength(0);
    expect(activeReminders(data(), new Set(), TODAY, at(8, 0)).map((r) => r.itemId)).toEqual(["h1"]);
  });
  it("n'affiche rien si la tâche est faite ou si tous les rappels sont coupés", () => {
    expect(activeReminders(data(), doneOn("h1", [TODAY]), TODAY, at(9))).toHaveLength(0);
    const off = data();
    off.settings.remindersEnabled = false;
    expect(activeReminders(off, new Set(), TODAY, at(21))).toHaveLength(0);
  });
  it("rappel du soir s'il reste des tâches non faites", () => {
    const evening = activeReminders(data(), new Set(), TODAY, at(20, 0)).find((r) => r.kind === "evening");
    expect(evening?.body).toBe("Il vous reste 1 tâche à faire aujourd'hui.");
    expect(activeReminders(data(), doneOn("h1", [TODAY]), TODAY, at(20, 0))).toHaveLength(0);
  });
  it("reporter masque le rappel 10 minutes puis le relance", () => {
    const snoozed = data({
      reminderLog: {
        [reminderKey(TODAY, "h1")]: {
          notifiedAt: at(8),
          notifyCount: 1,
          snoozedUntil: at(8, 5) + SNOOZE_MS,
          dismissed: false,
        },
      },
    });
    expect(activeReminders(snoozed, new Set(), TODAY, at(8, 14))).toHaveLength(0);
    const [back] = activeReminders(snoozed, new Set(), TODAY, at(8, 15));
    expect(back && shouldNotify(back, at(8, 15))).toBe(true);
  });
  it("ne répète la notification que si la répétition est activée", () => {
    const log = {
      [reminderKey(TODAY, "h1")]: { notifiedAt: at(8), notifyCount: 1, snoozedUntil: null, dismissed: false },
    };
    const [plain] = activeReminders(data({ reminderLog: log }), new Set(), TODAY, at(8, 10));
    expect(plain && shouldNotify(plain, at(8, 10))).toBe(false);
    const repeating: Habit = { ...daily, reminder: { time: "08:00", enabled: true, repeat: true } };
    const [again] = activeReminders(data({ items: [repeating], reminderLog: log }), new Set(), TODAY, at(8, 10));
    expect(again && shouldNotify(again, at(8, 9))).toBe(false);
    expect(again && shouldNotify(again, at(8, 10))).toBe(true);
  });
});

describe("service worker", () => {
  it("n'est jamais enregistré dans un aperçu Lovable, mais l'est sur le site publié", () => {
    expect(isPreviewHost("id-preview--abc.lovable.app")).toBe(true);
    expect(isPreviewHost("preview-2--abc.lovable.app")).toBe(true);
    expect(isPreviewHost("petit-pas.lovable.app")).toBe(false);
    expect(isPreviewHost("preview-v2--shop.example.com")).toBe(false);
  });
});
