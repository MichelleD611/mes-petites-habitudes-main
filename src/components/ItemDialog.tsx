import { Trash2 } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";

import { NotificationPermission } from "@/components/NotificationPermission";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useStore } from "@/hooks/use-store";
import { COLOR_LABELS, colorVar } from "@/lib/colors";
import { WEEKDAY_ORDER, WEEKDAY_SHORT } from "@/lib/dates";
import { cn } from "@/lib/utils";
import {
  HABIT_COLORS,
  type Frequency,
  type HabitColor,
  type Item,
  type NewItem,
  type Reminder,
  type Weekday,
} from "@/types";

export const DEFAULT_CATEGORY = "Général";
const CATEGORY_PRESETS = ["Santé", "Sport", "Travail", "Maison", "Bien-être", "Apprendre"];

const FREQUENCIES: { kind: Frequency["kind"]; label: string }[] = [
  { kind: "daily", label: "Tous les jours" },
  { kind: "weekly", label: "Certains jours" },
  { kind: "once", label: "Une seule fois" },
];

interface ItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Élément à modifier, ou null pour en créer un. */
  item: Item | null;
  initialName: string;
  /** Appelé après la création d'un nouvel élément (pas après une modification). */
  onAdded?: () => void;
}

export function ItemDialog({ open, onOpenChange, item, initialName, onAdded }: ItemDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{item ? "Modifier" : "Nouvelle habitude ou tâche"}</DialogTitle>
          <DialogDescription>
            {item
              ? "Ajustez les détails, ils sont enregistrés automatiquement sur cet appareil."
              : "Seul le nom est obligatoire."}
          </DialogDescription>
        </DialogHeader>
        <ItemForm
          item={item}
          initialName={initialName}
          onAdded={onAdded}
          onClose={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function ItemForm({
  item,
  initialName,
  onAdded,
  onClose,
}: {
  item: Item | null;
  initialName: string;
  onAdded: (() => void) | undefined;
  onClose: () => void;
}) {
  const { data, today, addItem, updateItem, deleteItem } = useStore();
  const f = item?.frequency;

  const [name, setName] = useState(item?.name ?? initialName);
  const [category, setCategory] = useState(item?.category ?? "");
  const [color, setColor] = useState<HabitColor>(item?.color ?? "sage");
  const [kind, setKind] = useState<Frequency["kind"]>(f?.kind ?? "daily");
  const [days, setDays] = useState<Weekday[]>(f?.kind === "weekly" ? f.days : [1, 2, 3, 4, 5]);
  const [date, setDate] = useState(f?.kind === "once" ? f.date : today);
  const [time, setTime] = useState(item?.reminder?.time ?? "");
  const [reminderOn, setReminderOn] = useState(item?.reminder?.enabled ?? true);
  const [repeat, setRepeat] = useState(item?.reminder?.repeat ?? false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");

  const categories = useMemo(
    () =>
      Array.from(
        new Set([
          ...CATEGORY_PRESETS,
          ...data.items.map((i) => i.category).filter((c) => c !== DEFAULT_CATEGORY),
        ]),
      ),
    [data.items],
  );

  const toggleDay = (day: Weekday) =>
    setDays((current) =>
      current.includes(day) ? current.filter((d) => d !== day) : [...current, day],
    );

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return setError("Donnez un nom à cette habitude.");
    if (kind === "weekly" && days.length === 0) return setError("Choisissez au moins un jour.");
    if (kind === "once" && !date) return setError("Choisissez une date.");

    const reminder: Reminder | null = time ? { time, enabled: reminderOn, repeat } : null;
    const base = {
      name: name.trim(),
      category: category.trim() || DEFAULT_CATEGORY,
      color,
      reminder,
    };
    const input: NewItem =
      kind === "once"
        ? { ...base, type: "task", frequency: { kind: "once", date } }
        : kind === "weekly"
          ? { ...base, type: "habit", frequency: { kind: "weekly", days } }
          : { ...base, type: "habit", frequency: { kind: "daily" } };

    if (item) updateItem(item.id, input);
    else {
      addItem(input);
      onAdded?.();
    }
    onClose();
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="item-name">Nom</Label>
        <Input
          id="item-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Ex. : Marcher 20 minutes"
          autoFocus
          maxLength={80}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="item-category">Catégorie</Label>
        <Input
          id="item-category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          placeholder={DEFAULT_CATEGORY}
          maxLength={30}
        />
        <div className="flex flex-wrap gap-1.5">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs transition-colors",
                category === c
                  ? "border-primary bg-primary text-primary-foreground"
                  : "bg-background text-muted-foreground hover:text-foreground",
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Couleur</legend>
        <div className="flex flex-wrap gap-2.5">
          {HABIT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={COLOR_LABELS[c]}
              aria-pressed={color === c}
              onClick={() => setColor(c)}
              className={cn(
                "size-8 rounded-full transition-transform",
                color === c && "scale-110 ring-2 ring-foreground ring-offset-2 ring-offset-background",
              )}
              style={{ backgroundColor: colorVar(c) }}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Fréquence</legend>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
          {FREQUENCIES.map((option) => (
            <button
              key={option.kind}
              type="button"
              aria-pressed={kind === option.kind}
              onClick={() => setKind(option.kind)}
              className={cn(
                "rounded-lg px-1.5 py-2 text-xs font-medium transition-colors sm:text-sm",
                kind === option.kind
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
        {kind === "weekly" && (
          <div className="grid grid-cols-7 gap-1 pt-1">
            {WEEKDAY_ORDER.map((day) => (
              <button
                key={day}
                type="button"
                aria-pressed={days.includes(day)}
                onClick={() => toggleDay(day)}
                className={cn(
                  "rounded-lg border py-2 text-xs font-medium transition-colors",
                  days.includes(day)
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background text-muted-foreground",
                )}
              >
                {WEEKDAY_SHORT[day]}
              </button>
            ))}
          </div>
        )}
        {kind === "once" && (
          <Input
            type="date"
            aria-label="Date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        )}
      </fieldset>

      <div className="space-y-3">
        <div className="space-y-2">
          <Label htmlFor="item-time">Heure de rappel (facultatif)</Label>
          <div className="flex gap-2">
            <Input
              id="item-time"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
            {time && (
              <Button type="button" variant="ghost" onClick={() => setTime("")}>
                Retirer
              </Button>
            )}
          </div>
        </div>
        {time && (
          <>
            <label className="flex items-center justify-between gap-3 text-sm">
              Rappel activé
              <Switch checked={reminderOn} onCheckedChange={setReminderOn} />
            </label>
            <label className="flex items-center justify-between gap-3 text-sm">
              Répéter toutes les 10 min tant que ce n'est pas fait
              <Switch checked={repeat} onCheckedChange={setRepeat} />
            </label>
            <NotificationPermission />
          </>
        )}
      </div>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between gap-2 pt-1">
        {item ? (
          confirmDelete ? (
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                deleteItem(item.id);
                onClose();
              }}
            >
              Confirmer la suppression
            </Button>
          ) : (
            <Button type="button" variant="ghost" onClick={() => setConfirmDelete(true)}>
              <Trash2 /> Supprimer
            </Button>
          )
        ) : (
          <span />
        )}
        <Button type="submit">{item ? "Enregistrer" : "Ajouter"}</Button>
      </div>
    </form>
  );
}
