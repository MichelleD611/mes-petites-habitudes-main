import { bestStreak, perfectDays } from "@/lib/habits";
import type { DateKey, Item } from "@/types";

export type BadgeMetric = "streak" | "total" | "perfect";

export interface BadgeDef {
  id: string;
  title: string;
  description: string;
  metric: BadgeMetric;
  target: number;
}

export const BADGES: BadgeDef[] = [
  { id: "streak-3", title: "Bon départ", description: "3 jours d'affilée sur une habitude", metric: "streak", target: 3 },
  { id: "streak-7", title: "Une semaine", description: "7 jours d'affilée sur une habitude", metric: "streak", target: 7 },
  { id: "streak-14", title: "Deux semaines", description: "14 jours d'affilée sur une habitude", metric: "streak", target: 14 },
  { id: "streak-30", title: "Un mois entier", description: "30 jours d'affilée sur une habitude", metric: "streak", target: 30 },
  { id: "streak-100", title: "Cent jours", description: "100 jours d'affilée sur une habitude", metric: "streak", target: 100 },
  { id: "total-10", title: "Premiers pas", description: "10 tâches cochées", metric: "total", target: 10 },
  { id: "total-50", title: "En route", description: "50 tâches cochées", metric: "total", target: 50 },
  { id: "total-200", title: "Marathonien", description: "200 tâches cochées", metric: "total", target: 200 },
  { id: "perfect-1", title: "Journée parfaite", description: "Tout faire dans une journée", metric: "perfect", target: 1 },
  { id: "perfect-7", title: "Sept sans faute", description: "7 journées parfaites", metric: "perfect", target: 7 },
  { id: "perfect-30", title: "Régularité d'or", description: "30 journées parfaites", metric: "perfect", target: 30 },
];

export interface BadgeProgress {
  badge: BadgeDef;
  value: number;
  unlocked: boolean;
}

export function badgeProgress(
  items: Item[],
  done: Set<string>,
  totalCompletions: number,
  today: DateKey,
): BadgeProgress[] {
  const metrics: Record<BadgeMetric, number> = {
    streak: items.reduce((max, item) => Math.max(max, bestStreak(item, done, today)), 0),
    total: totalCompletions,
    perfect: perfectDays(items, done, today),
  };
  return BADGES.map((badge) => {
    const value = Math.min(metrics[badge.metric], badge.target);
    return { badge, value, unlocked: value >= badge.target };
  });
}
