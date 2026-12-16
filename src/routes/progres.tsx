import { createFileRoute } from "@tanstack/react-router";
import { Flame } from "lucide-react";
import { useMemo } from "react";

import { BarChart, type Bar } from "@/components/BarChart";
import { Heatmap } from "@/components/Heatmap";
import { PageHeader } from "@/components/PageHeader";
import { useStore } from "@/hooks/use-store";
import { colorVar } from "@/lib/colors";
import { formatShortDate, lastDays, weekdayOf, WEEKDAY_SHORT } from "@/lib/dates";
import {
  bestStreak,
  currentStreak,
  perfectDays,
  rangeProgress,
  successRate,
  type DayProgress,
} from "@/lib/habits";

const DESCRIPTION =
  "Vos séries, vos statistiques de la semaine et du mois, et le calendrier de vos jours réussis.";

export const Route = createFileRoute("/progres")({
  head: () => ({
    meta: [
      { title: "Progrès — Petit Pas" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Progrès — Petit Pas" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ProgressPage,
});

const toBar = (day: DayProgress, label: string): Bar => ({
  key: day.date,
  label,
  done: day.done,
  total: day.total,
  title: `${formatShortDate(day.date)} : ${day.total === 0 ? "rien de prévu" : `${day.done}/${day.total}`}`,
});

function ProgressPage() {
  const { data, done, today } = useStore();

  const stats = useMemo(() => {
    const week = rangeProgress(data.items, done, lastDays(today, 7));
    const month = rangeProgress(data.items, done, lastDays(today, 30));
    return {
      week,
      month,
      weekRate: successRate(week),
      monthRate: successRate(month),
      perfect: perfectDays(data.items, done, today),
    };
  }, [data.items, done, today]);

  const habits = data.items.filter((item) => item.type === "habit");
  const todayProgress = stats.week.at(-1);

  const summary = [
    { label: "Aujourd'hui", value: `${todayProgress?.done ?? 0}/${todayProgress?.total ?? 0}` },
    { label: "Cette semaine", value: `${stats.weekRate} %` },
    { label: "Ce mois", value: `${stats.monthRate} %` },
    { label: "Jours parfaits", value: String(stats.perfect) },
  ];

  return (
    <>
      <PageHeader title="Progrès" subtitle="Regardez le chemin parcouru, un jour après l'autre." />

      <dl className="mb-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {summary.map((s) => (
          <div key={s.label} className="surface p-4">
            <dt className="text-xs text-muted-foreground">{s.label}</dt>
            <dd className="mt-1 font-display text-2xl font-semibold tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="space-y-5">
        <section className="surface p-4">
          <h2 className="text-lg font-semibold">7 derniers jours</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            {stats.weekRate} % de ce qui était prévu a été fait.
          </p>
          <BarChart
            ariaLabel={`Tâches faites par jour sur 7 jours, ${stats.weekRate} % de réussite`}
            showValues
            bars={stats.week.map((d) => toBar(d, WEEKDAY_SHORT[weekdayOf(d.date)]))}
          />
        </section>

        <section className="surface p-4">
          <h2 className="text-lg font-semibold">30 derniers jours</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            {stats.monthRate} % de ce qui était prévu a été fait.
          </p>
          <BarChart
            ariaLabel={`Tâches faites par jour sur 30 jours, ${stats.monthRate} % de réussite`}
            showValues={false}
            bars={stats.month.map((d) => toBar(d, ""))}
          />
          <div className="mt-1.5 flex justify-between text-[11px] text-muted-foreground">
            <span>{formatShortDate(stats.month[0]?.date ?? today)}</span>
            <span>Aujourd'hui</span>
          </div>
        </section>

        <section className="surface p-4">
          <h2 className="text-lg font-semibold">Jours réussis</h2>
          <p className="mb-4 text-sm text-muted-foreground">
            Chaque case est un jour, du lundi (en haut) au dimanche.
          </p>
          <Heatmap items={data.items} done={done} today={today} />
        </section>

        <section className="surface p-4">
          <h2 className="mb-3 text-lg font-semibold">Séries par habitude</h2>
          {habits.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Ajoutez une habitude pour suivre vos jours consécutifs.
            </p>
          ) : (
            <ul className="divide-y">
              {habits.map((habit) => {
                const current = currentStreak(habit, done, today);
                return (
                  <li key={habit.id} className="flex items-center gap-3 py-2.5">
                    <span
                      className="size-3 shrink-0 rounded-full"
                      style={{ backgroundColor: colorVar(habit.color) }}
                    />
                    <span className="min-w-0 flex-1 truncate font-medium">{habit.name}</span>
                    <span className="flex shrink-0 items-center gap-1 text-sm font-semibold tabular-nums">
                      <Flame className="size-4 text-warm-foreground" aria-hidden="true" />
                      {current} jour{current > 1 ? "s" : ""}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
                      record {bestStreak(habit, done, today)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
