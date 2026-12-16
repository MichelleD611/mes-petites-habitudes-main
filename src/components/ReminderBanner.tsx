import { Bell, BellOff, Check, Clock, Repeat } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useStore } from "@/hooks/use-store";
import { SNOOZE_MS, type ActiveReminder } from "@/lib/reminders";

/** Rappels visibles dans l'app : fonctionnent même si les notifications sont refusées. */
export function ReminderBanner({ reminders }: { reminders: ActiveReminder[] }) {
  const { today, toggle, updateReminder, updateSettings, patchReminderState } = useStore();
  if (reminders.length === 0) return null;

  return (
    <section aria-label="Rappels" className="mb-5 space-y-2">
      {reminders.map((reminder) => {
        const itemId = reminder.itemId;
        return (
          <div
            key={reminder.key}
            role="status"
            className="animate-pop rounded-2xl border border-warm-foreground/15 bg-warm p-3.5 text-warm-foreground"
          >
            <div className="flex items-start gap-3">
              <Bell className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate font-semibold">{reminder.title}</p>
                <p className="text-sm opacity-85">{reminder.body}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {itemId !== null && (
                <Button size="sm" onClick={() => toggle(itemId, today)}>
                  <Check /> Fait
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  patchReminderState(reminder.key, { snoozedUntil: Date.now() + SNOOZE_MS })
                }
              >
                <Clock /> Reporter 10 min
              </Button>
              {itemId !== null && (
                <Button
                  size="sm"
                  variant="outline"
                  aria-pressed={reminder.repeat}
                  onClick={() => updateReminder(itemId, { repeat: !reminder.repeat })}
                >
                  <Repeat /> {reminder.repeat ? "Répétition activée" : "Répéter"}
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  itemId !== null
                    ? updateReminder(itemId, { enabled: false })
                    : updateSettings({ eveningReminder: false })
                }
              >
                <BellOff /> Désactiver
              </Button>
            </div>
          </div>
        );
      })}
    </section>
  );
}
