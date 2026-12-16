import { createFileRoute } from "@tanstack/react-router";
import { Bell, Flame, Plus } from "lucide-react";
import { useState } from "react";

import { ItemDialog } from "@/components/ItemDialog";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { useStore } from "@/hooks/use-store";
import { colorVar } from "@/lib/colors";
import { formatShortDate } from "@/lib/dates";
import { currentStreak, frequencyLabel } from "@/lib/habits";
import type { Item } from "@/types";

const DESCRIPTION = "Ajoutez, modifiez ou supprimez vos habitudes et vos tâches ponctuelles.";

export const Route = createFileRoute("/habitudes")({
  head: () => ({
    meta: [
      { title: "Mes habitudes — Petit Pas" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Mes habitudes — Petit Pas" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HabitsPage,
});

function HabitsPage() {
  const { data, done, today } = useStore();
  const [dialog, setDialog] = useState<{ open: boolean; item: Item | null }>({
    open: false,
    item: null,
  });

  const habits = data.items.filter((item) => item.type === "habit");
  const tasks = data.items
    .filter((item) => item.type === "task")
    .sort((a, b) => a.frequency.date.localeCompare(b.frequency.date));

  const renderItem = (item: Item, index: number) => {
    const streak = item.type === "habit" ? currentStreak(item, done, today) : 0;
    return (
      <li
        key={item.id}
        className="animate-list-in"
        style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
      >
        <button
          type="button"
          onClick={() => setDialog({ open: true, item })}
          aria-label={`Modifier ${item.name}`}
          className="surface flex w-full items-center gap-3.5 p-4 text-left transition-colors hover:bg-accent/40"
        >
          <span
            className="size-3.5 shrink-0 rounded-full"
            style={{ backgroundColor: colorVar(item.color) }}
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{item.name}</span>
            <span className="block truncate text-xs text-muted-foreground">
              {item.category} ·{" "}
              {item.frequency.kind === "once"
                ? `Le ${formatShortDate(item.frequency.date)}`
                : frequencyLabel(item)}
            </span>
          </span>
          {item.reminder?.enabled && (
            <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
              <Bell className="size-3.5" aria-hidden="true" />
              {item.reminder.time}
            </span>
          )}
          {streak > 0 && (
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-warm px-2 py-0.5 text-xs font-semibold text-warm-foreground">
              <Flame className="size-3.5" aria-hidden="true" />
              {streak}
            </span>
          )}
        </button>
      </li>
    );
  };

  return (
    <>
      <PageHeader
        title="Mes habitudes"
        subtitle="Touchez une ligne pour la modifier ou la supprimer."
        action={
          <Button onClick={() => setDialog({ open: true, item: null })}>
            <Plus /> Ajouter
          </Button>
        }
      />

      {data.items.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-8 text-center">
          <p className="font-medium">Aucune habitude pour l'instant</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Commencez petit : une seule habitude facile suffit pour démarrer.
          </p>
        </div>
      ) : (
        <div className="space-y-7">
          {habits.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-semibold">Habitudes</h2>
              <ul className="space-y-2.5">{habits.map(renderItem)}</ul>
            </section>
          )}
          {tasks.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-semibold">Tâches ponctuelles</h2>
              <ul className="space-y-2.5">{tasks.map(renderItem)}</ul>
            </section>
          )}
        </div>
      )}

      <ItemDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((d) => ({ ...d, open }))}
        item={dialog.item}
        initialName=""
      />
    </>
  );
}
