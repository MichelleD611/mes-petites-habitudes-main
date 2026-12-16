export interface Bar {
  key: string;
  label: string;
  done: number;
  total: number;
  title: string;
}

/** Petit graphique en barres : hauteur = part des tâches faites ce jour-là. */
export function BarChart({
  bars,
  showValues,
  ariaLabel,
}: {
  bars: Bar[];
  showValues: boolean;
  ariaLabel: string;
}) {
  return (
    <div role="img" aria-label={ariaLabel} className="flex h-40 items-stretch gap-1 sm:gap-1.5">
      {bars.map((bar) => {
        const ratio = bar.total === 0 ? 0 : bar.done / bar.total;
        return (
          <div key={bar.key} title={bar.title} className="flex min-w-0 flex-1 flex-col gap-1">
            {showValues && (
              <span className="text-center text-[11px] text-muted-foreground tabular-nums">
                {bar.total === 0 ? "–" : `${bar.done}/${bar.total}`}
              </span>
            )}
            <div className="flex flex-1 items-end overflow-hidden rounded-md bg-muted">
              <div
                className="w-full rounded-md bg-primary transition-[height] duration-500"
                style={{ height: `${Math.round(ratio * 100)}%` }}
              />
            </div>
            {bar.label && (
              <span className="truncate text-center text-[11px] text-muted-foreground">
                {bar.label}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
