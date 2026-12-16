import { useMemo } from "react";

import { addDays, formatShortDate, weekdayOf } from "@/lib/dates";
import { dayProgress } from "@/lib/habits";
import type { DateKey, Item } from "@/types";

const WEEKS = 17;

/** Calendrier des dernières semaines : plus la case est foncée, plus la journée est réussie. */
export function Heatmap({
  items,
  done,
  today,
}: {
  items: Item[];
  done: Set<string>;
  today: DateKey;
}) {
  const cells = useMemo(() => {
    const mondayIndex = (weekdayOf(today) + 6) % 7;
    const start = addDays(today, -(mondayIndex + 7 * (WEEKS - 1)));
    return Array.from({ length: WEEKS * 7 }, (_, i) => {
      const date = addDays(start, i);
      return date > today ? null : dayProgress(items, done, date);
    });
  }, [items, done, today]);

  return (
    <div>
      <div className="overflow-x-auto pb-1">
        <div
          role="img"
          aria-label="Calendrier des jours réussis sur les 17 dernières semaines"
          className="grid w-max grid-flow-col grid-rows-7 gap-1"
        >
          {cells.map((cell, i) =>
            cell === null ? (
              <span key={i} className="size-4" />
            ) : (
              <span
                key={cell.date}
                title={`${formatShortDate(cell.date)} : ${
                  cell.total === 0 ? "rien de prévu" : `${cell.done}/${cell.total}`
                }`}
                className="size-4 rounded-[5px]"
                style={{ backgroundColor: cellColor(cell.done, cell.total) }}
              />
            ),
          )}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
        Moins
        {[0, 1, 2, 3, 4].map((step) => (
          <span
            key={step}
            className="size-3.5 rounded-[4px]"
            style={{ backgroundColor: cellColor(step, 4) }}
          />
        ))}
        Plus
      </div>
    </div>
  );
}

function cellColor(done: number, total: number): string {
  if (total === 0 || done === 0) return "var(--muted)";
  const percent = Math.round(25 + (done / total) * 75);
  return `color-mix(in oklab, var(--primary) ${percent}%, var(--muted))`;
}
