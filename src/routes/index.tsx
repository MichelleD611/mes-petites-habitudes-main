import { createFileRoute } from "@tanstack/react-router";
import { Bell, Check, Flame, Pencil, Plus, SlidersHorizontal } from "lucide-react";
import { useMemo, useRef, useState, type FormEvent } from "react";

import { Celebration } from "@/components/Celebration";
import { DEFAULT_CATEGORY, ItemDialog } from "@/components/ItemDialog";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useStore } from "@/hooks/use-store";
import { colorVar } from "@/lib/colors";
import { formatLongDate } from "@/lib/dates";
import { completionKey, currentStreak, itemsDueOn } from "@/lib/habits";
import { encouragement } from "@/lib/messages";
import { cn } from "@/lib/utils";
import { HABIT_COLORS, type Item } from "@/types";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Aujourd'hui — Petit Pas" },
      {
        name: "description",
        content: "Vos tâches et habitudes du jour, à cocher d'un clic, avec votre progression.",
      },
      { property: "og:title", content: "Aujourd'hui — Petit Pas" },
      {
        property: "og:description",
        content: "Vos tâches et habitudes du jour, à cocher d'un clic, avec votre progression.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TodayPage,
});

function TodayPage() {
  const { data, done, today, toggle, addItem } = useStore();
  const [quickName, setQuickName] = useState("");
  const quickInput = useRef<HTMLInputElement>(null);
  const [dialog, setDialog] = useState<{ open: boolean; item: Item | null }>({
    open: false,
    item: null,
  });
  const [celebration, setCelebration] = useState(0);

  const due = useMemo(
    () =>
      itemsDueOn(data.items, today).sort((a, b) =>
        (a.reminder?.time ?? "99").localeCompare(b.reminder?.time ?? "99"),
      ),
    [data.items, today],
  );
  const doneCount = due.filter((item) => done.has(completionKey(item.id, today))).length;
  const percent = due.length === 0 ? 0 : Math.round((doneCount / due.length) * 100);

  const handleToggle = (item: Item) => {
    const wasDone = done.has(completionKey(item.id, today));
    toggle(item.id, today);
    if (!wasDone && doneCount + 1 === due.length) setCelebration((n) => n + 1);
  };

  const quickAdd = (event: FormEvent) => {
    event.preventDefault();
    const name = quickName.trim();
    if (!name) return;
    addItem({
      type: "habit",
      name,
      category: DEFAULT_CATEGORY,
      color: HABIT_COLORS[data.items.length % HABIT_COLORS.length] ?? "sage",
      frequency: { kind: "daily" },
      reminder: null,
    });
    // La barre se vide et garde le curseur, prête pour l'habitude suivante.
    setQuickName("");
    quickInput.current?.focus();
  };

  return (
    <>
      <PageHeader
        title={formatLongDate(today)}
        subtitle={encouragement(doneCount, due.length, today)}
      />

      <section aria-label="Progression du jour" className="surface mb-5 p-4">
        <div className="flex items-baseline justify-between gap-3">
          <p className="font-medium">
            <span className="font-display text-2xl font-semibold tabular-nums">
              {doneCount}/{due.length}
            </span>{" "}
            {doneCount > 1 ? "faites" : "faite"}
          </p>
          <span className="text-sm text-muted-foreground tabular-nums">{percent} %</span>
        </div>
        <div
          role="progressbar"
          aria-label="Tâches faites aujourd'hui"
          aria-valuemin={0}
          aria-valuemax={due.length}
          aria-valuenow={doneCount}
          className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted"
        >
          <div
            className="h-full rounded-full bg-primary transition-[width] duration-500"
            style={{ width: `${percent}%` }}
          />
        </div>
      </section>

      <form onSubmit={quickAdd} className="mb-5 flex gap-2">
        <Input
          ref={quickInput}
          value={quickName}
          onChange={(e) => setQuickName(e.target.value)}
          placeholder="Ajouter une habitude…"
          aria-label="Nom de la nouvelle habitude"
          maxLength={80}
          className="h-11 rounded-xl bg-card"
        />
        <Button type="submit" className="h-11 rounded-xl" disabled={!quickName.trim()}>
          <Plus /> Ajouter
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-11 shrink-0 rounded-xl"
          aria-label="Ajouter avec plus d'options"
          onClick={() => setDialog({ open: true, item: null })}
        >
          <SlidersHorizontal />
        </Button>
      </form>

      {due.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-8 text-center">
          <p className="font-medium">Rien de prévu aujourd'hui</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Tapez un nom ci-dessus puis Entrée : votre première habitude est créée.
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {due.map((item, index) => {
            const isDone = done.has(completionKey(item.id, today));
            const streak = item.type === "habit" ? currentStreak(item, done, today) : 0;
            return (
              <li
                key={item.id}
                className="surface animate-list-in flex items-center"
                style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={isDone}
                  aria-label={item.name}
                  onClick={() => handleToggle(item)}
                  className="flex min-w-0 flex-1 items-center gap-3.5 rounded-2xl p-4 text-left"
                >
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors",
                      isDone && "animate-pop",
                    )}
                    style={{
                      borderColor: colorVar(item.color),
                      backgroundColor: isDone ? colorVar(item.color) : "transparent",
                    }}
                  >
                    {isDone && <Check className="size-4 text-card" strokeWidth={3} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        "block truncate font-medium",
                        isDone && "text-muted-foreground line-through",
                      )}
                    >
                      {item.name}
                    </span>
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <span className="truncate">{item.category}</span>
                      {item.reminder?.enabled && (
                        <span className="flex shrink-0 items-center gap-0.5">
                          · <Bell className="size-3" aria-hidden="true" /> {item.reminder.time}
                        </span>
                      )}
                    </span>
                  </span>
                  {streak > 0 && (
                    <span
                      className="flex shrink-0 items-center gap-1 rounded-full bg-warm px-2 py-0.5 text-xs font-semibold text-warm-foreground"
                      title={`Série de ${streak} jour${streak > 1 ? "s" : ""}`}
                    >
                      <Flame className="size-3.5" aria-hidden="true" />
                      {streak}
                    </span>
                  )}
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="mr-2 shrink-0 text-muted-foreground"
                  aria-label={`Modifier ${item.name}`}
                  onClick={() => setDialog({ open: true, item })}
                >
                  <Pencil />
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      <ItemDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        item={dialog.item}
        initialName={quickName}
        onAdded={() => setQuickName("")}
      />
      <Celebration trigger={celebration} />
    </>
  );
}
