import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { pushPlanSchema } from "@/lib/push-plan";

const syncSchema = z.object({
  endpoint: z.string().url().max(2000),
  p256dh: z.string().min(1).max(300),
  auth: z.string().min(1).max(100),
  timezone: z.string().min(1).max(64),
  plan: pushPlanSchema,
});

/** Clé publique à donner au navigateur pour qu'il accepte nos notifications. */
export const getPushPublicKey = createServerFn({ method: "GET" }).handler(async () => {
  const { vapidPublicKey } = await import("@/lib/push.server");
  return { publicKey: await vapidPublicKey() };
});

/**
 * Enregistre l'appareil et ses rappels. Sans compte : l'adresse de notification, connue du seul
 * appareil, sert d'identifiant, et rien n'est jamais renvoyé.
 */
export const syncPushDevice = createServerFn({ method: "POST" })
  .inputValidator((input) => syncSchema.parse(input))
  .handler(async ({ data }) => {
    const { isPushEndpoint, saveDevice } = await import("@/lib/push.server");
    if (!isPushEndpoint(data.endpoint)) return { ok: false, scheduled: false };
    const { scheduled } = await saveDevice(data);
    return { ok: true, scheduled };
  });
