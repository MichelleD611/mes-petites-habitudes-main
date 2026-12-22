import { describe, expect, it } from "vitest";

import { duePushes, localClock, nextDueEpoch, type PushPlan } from "@/lib/push-plan";

const DAY = "2026-12-15";
const plan = (over: Partial<PushPlan> = {}): PushPlan => ({
  items: [
    {
      id: "h1",
      type: "habit",
      name: "Marcher",
      category: "Santé",
      color: "sage",
      frequency: { kind: "daily" },
      reminder: { time: "08:00", enabled: true, repeat: false },
      createdAt: "2026-12-01",
    },
  ],
  doneDate: DAY,
  doneIds: [],
  remindersEnabled: true,
  eveningReminder: false,
  eveningTime: "20:00",
  ...over,
});

describe("rappels envoyés site fermé", () => {
  it("n'envoie rien avant l'heure", () => {
    expect(duePushes(plan(), DAY, 7 * 60 + 59, {}).pushes).toEqual([]);
  });
  it("envoie à l'heure, une seule fois", () => {
    const first = duePushes(plan(), DAY, 8 * 60, {});
    expect(first.pushes.map((p) => p.title)).toEqual(["Marcher"]);
    expect(duePushes(plan(), DAY, 8 * 60 + 1, first.sent).pushes).toEqual([]);
  });
  it("n'envoie pas si l'habitude est déjà faite ou les rappels coupés", () => {
    expect(duePushes(plan({ doneIds: ["h1"] }), DAY, 8 * 60, {}).pushes).toEqual([]);
    expect(duePushes(plan({ remindersEnabled: false }), DAY, 8 * 60, {}).pushes).toEqual([]);
  });
  it("le lendemain, l'habitude cochée la veille est de nouveau rappelée", () => {
    expect(duePushes(plan({ doneIds: ["h1"] }), "2026-12-16", 8 * 60, {}).pushes).toHaveLength(1);
  });
  it("n'envoie pas un rappel dont l'heure est passée depuis longtemps", () => {
    const late = duePushes(plan(), DAY, 12 * 60, {});
    expect(late.pushes).toEqual([]);
    expect(duePushes(plan(), DAY, 12 * 60 + 1, late.sent).pushes).toEqual([]);
  });
  it("répète toutes les 10 minutes tant que ce n'est pas fait, 6 fois au plus", () => {
    const repeating = plan();
    const item = repeating.items[0];
    if (item?.reminder) item.reminder.repeat = true;
    let sent: Record<string, number> = {};
    let total = 0;
    for (let minute = 8 * 60; minute <= 10 * 60; minute++) {
      const result = duePushes(repeating, DAY, minute, sent);
      total += result.pushes.length;
      sent = result.sent;
    }
    expect(total).toBe(6);
  });
  it("rappel du soir : compte ce qui reste à faire", () => {
    const evening = duePushes(plan({ eveningReminder: true }), DAY, 20 * 60, { [`${DAY}|h1`]: 1 });
    expect(evening.pushes.map((p) => p.body)).toEqual([
      "Il vous reste 1 tâche à faire aujourd'hui.",
    ]);
  });
  it("utilise l'heure locale de l'appareil", () => {
    const now = new Date("2026-12-15T23:30:00Z");
    expect(localClock(now, "Europe/Paris")).toEqual({ date: "2026-12-16", minutes: 30 });
    expect(localClock(now, "America/New_York")).toEqual({ date: "2026-12-15", minutes: 18 * 60 + 30 });
  });
});

describe("prochain rappel programmé", () => {
  const paris = (iso: string) => Date.parse(iso);
  it("programme le rappel à son heure locale", () => {
    // 15 déc. 2026, 07:00 à Paris (UTC+1)
    const next = nextDueEpoch(plan(), "Europe/Paris", paris("2026-12-15T06:00:00Z"));
    expect(next).toBe(paris("2026-12-15T07:00:00Z") / 1000);
  });
  it("passe au lendemain quand l'habitude est déjà faite", () => {
    const next = nextDueEpoch(plan({ doneIds: ["h1"] }), "Europe/Paris", paris("2026-12-15T06:00:00Z"));
    expect(next).toBe(paris("2026-12-16T07:00:00Z") / 1000);
  });
  it("ne programme rien quand les rappels sont coupés", () => {
    expect(nextDueEpoch(plan({ remindersEnabled: false }), "Europe/Paris", 0)).toBeNull();
  });
});
