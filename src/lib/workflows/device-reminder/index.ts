import { createWorkflow } from "@lovable.dev/workflows-sdk";
import { z } from "zod";

/** Un rappel programmé pour un appareil : attend l'heure, envoie, puis programme le suivant. */
export const deviceReminder = createWorkflow({
  id: "device-reminder",
  version: "v1",
  description:
    "Sends a device its habit reminders at the planned time, even when Petit Pas is closed.",
  input: z.object({ deviceId: z.string().uuid(), dueAt: z.number().int().positive() }),
}).handler(async (ctx) => {
  await ctx.sleepUntil(ctx.input.dueAt * 1000, {
    id: "wait-for-reminder-time",
    meta: { description: "Waits until the time of the device's next reminder." },
  });
  await ctx.step(
    "send-due-reminders",
    async () => {
      const { deliverDueReminders } = await import("@/lib/push.server");
      return deliverDueReminders(ctx.input.deviceId, ctx.input.dueAt);
    },
    {
      retry: { maxAttempts: 3, backoff: "exponential", baseMs: 2000 },
      meta: {
        title: "Send due reminders",
        description: `Sends this device a notification for each habit whose reminder time has come.
- Skips habits already ticked today, and sends nothing when reminders are switched off.
- Sends each reminder once; a habit set to repeat is sent again every 10 minutes, 6 times at most.
- Sends the evening reminder when tasks are still left to do.
- Does nothing when the habits changed since this reminder was planned: a newer one replaces it.
- Forgets the device when it no longer accepts notifications.
- Plans the device's next reminder.`,
      },
    },
  );
});
