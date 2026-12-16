import { useEffect, useMemo } from "react";
import { toast } from "sonner";

import { useStore } from "@/hooks/use-store";
import { showSystemNotification } from "@/lib/notifications";
import { activeReminders, shouldNotify, type ActiveReminder } from "@/lib/reminders";

/**
 * Calcule les rappels à afficher et envoie les notifications.
 * Si les notifications sont refusées ou indisponibles, un message s'affiche dans l'app.
 */
export function useReminders(): ActiveReminder[] {
  const { ready, data, done, today, now, patchReminderState } = useStore();

  const active = useMemo(
    () => (ready ? activeReminders(data, done, today, now) : []),
    [ready, data, done, today, now],
  );

  useEffect(() => {
    for (const reminder of active) {
      if (!shouldNotify(reminder, now)) continue;
      patchReminderState(reminder.key, {
        notifiedAt: now,
        notifyCount: reminder.state.notifyCount + 1,
      });
      void showSystemNotification(reminder.title, reminder.body, reminder.key).then((shown) => {
        if (!shown) toast(reminder.title, { id: reminder.key, description: reminder.body });
      });
    }
  }, [active, now, patchReminderState]);

  return active;
}
