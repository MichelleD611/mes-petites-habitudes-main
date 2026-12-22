import { buildPushPayload } from "@block65/webcrypto-web-push";
import { startRun } from "@lovable.dev/workflows-sdk";
import { p256 } from "@noble/curves/nist.js";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  duePushes,
  localClock,
  nextDueEpoch,
  pushPlanSchema,
  type DuePush,
  type PushPlan,
} from "@/lib/push-plan";

const P256_ORDER = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n;
const VAPID_SUBJECT = "mailto:notifications@petit-pas.app";

/** Seuls les services de notification des navigateurs sont appelés par le serveur. */
const PUSH_HOSTS = [
  "fcm.googleapis.com",
  "updates.push.services.mozilla.com",
  ".notify.windows.com",
  ".push.apple.com",
];

export function isPushEndpoint(endpoint: string): boolean {
  try {
    const url = new URL(endpoint);
    return (
      url.protocol === "https:" &&
      PUSH_HOSTS.some((h) => (h.startsWith(".") ? url.hostname.endsWith(h) : url.hostname === h))
    );
  } catch {
    return false;
  }
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

interface VapidKeys {
  publicKey: string;
  privateKey: string;
}
let cachedKeys: VapidKeys | undefined;

/** Paire de clés d'envoi, dérivée du secret PUSH_VAPID_SEED (stable d'un démarrage à l'autre). */
async function vapidKeys(): Promise<VapidKeys> {
  if (cachedKeys) return cachedKeys;
  const seed = process.env["PUSH_VAPID_SEED"];
  if (!seed) throw new Error("PUSH_VAPID_SEED is not configured");
  const hash = new Uint8Array(
    await crypto.subtle.digest("SHA-512", new TextEncoder().encode(seed)),
  );
  let scalar = 0n;
  for (const byte of hash) scalar = (scalar << 8n) | BigInt(byte);
  scalar = (scalar % (P256_ORDER - 1n)) + 1n;
  const secret = new Uint8Array(32);
  for (let i = 31; i >= 0; i--) {
    secret[i] = Number(scalar & 0xffn);
    scalar >>= 8n;
  }
  cachedKeys = {
    publicKey: toBase64Url(p256.getPublicKey(secret, false)),
    privateKey: toBase64Url(secret),
  };
  return cachedKeys;
}

export async function vapidPublicKey(): Promise<string> {
  return (await vapidKeys()).publicKey;
}

export interface DeviceInput {
  endpoint: string;
  p256dh: string;
  auth: string;
  timezone: string;
  plan: PushPlan;
}

/** Programme le prochain rappel d'un appareil : une attente par rappel, sans vérification régulière. */
async function scheduleNext(deviceId: string, dueAt: number): Promise<void> {
  await startRun(
    "device-reminder",
    { deviceId, dueAt },
    { idempotencyKey: `push:${deviceId}:${dueAt}` },
  );
}

/** Enregistre l'appareil et ses rappels, puis programme le prochain. */
export async function saveDevice(input: DeviceInput): Promise<{ scheduled: boolean }> {
  const nextDue = nextDueEpoch(input.plan, input.timezone, Date.now());
  const { data, error } = await supabaseAdmin
    .from("push_devices")
    .upsert(
      {
        endpoint: input.endpoint,
        p256dh: input.p256dh,
        auth: input.auth,
        timezone: input.timezone,
        plan: JSON.parse(JSON.stringify(input.plan)),
        next_due: nextDue,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "endpoint" },
    )
    .select("id")
    .single();
  if (error) throw new Error("Could not save the device");
  if (nextDue === null) return { scheduled: false };
  try {
    await scheduleNext(data.id, nextDue);
    return { scheduled: true };
  } catch (error) {
    // Avant la première publication, les rappels « site fermé » ne peuvent pas être programmés.
    console.error("could not schedule the reminder", error instanceof Error ? error.name : error);
    return { scheduled: false };
  }
}

type SendResult = "sent" | "gone" | "failed";

async function sendPush(
  device: { endpoint: string; p256dh: string; auth: string },
  push: DuePush,
): Promise<SendResult> {
  try {
    const keys = await vapidKeys();
    const payload = await buildPushPayload(
      {
        data: { title: push.title, body: push.body, tag: push.key },
        options: { ttl: 1800, urgency: "high" },
      },
      {
        endpoint: device.endpoint,
        expirationTime: null,
        keys: { p256dh: device.p256dh, auth: device.auth },
      },
      { subject: VAPID_SUBJECT, ...keys },
    );
    const response = await fetch(device.endpoint, {
      method: "POST",
      headers: payload.headers,
      body: payload.body,
    });
    if (response.status === 404 || response.status === 410) return "gone";
    if (!response.ok) {
      console.error("push delivery failed", response.status);
      return "failed";
    }
    return "sent";
  } catch (error) {
    console.error("push delivery error", error);
    return "failed";
  }
}

/**
 * Envoie les rappels arrivés à l'heure pour un appareil, puis programme le suivant.
 * Ne fait rien si les rappels de l'appareil ont changé depuis (un autre envoi est alors programmé).
 */
export async function deliverDueReminders(
  deviceId: string,
  dueAt: number,
): Promise<{ sent: number }> {
  const { data: device, error } = await supabaseAdmin
    .from("push_devices")
    .select("id, endpoint, p256dh, auth, timezone, plan, sent_date, sent_log, next_due")
    .eq("id", deviceId)
    .maybeSingle();
  if (error) throw new Error("Could not read the device");
  if (!device || Number(device.next_due) !== dueAt) return { sent: 0 };
  const plan = pushPlanSchema.safeParse(device.plan);
  if (!plan.success || !isPushEndpoint(device.endpoint)) return { sent: 0 };

  const now = Date.now();
  const clock = localClock(new Date(now), device.timezone);
  const log: Record<string, number> = {};
  if (
    device.sent_date === clock.date &&
    device.sent_log !== null &&
    typeof device.sent_log === "object" &&
    !Array.isArray(device.sent_log)
  ) {
    for (const [key, value] of Object.entries(device.sent_log)) {
      if (typeof value === "number") log[key] = value;
    }
  }
  const due = duePushes(plan.data, clock.date, clock.minutes, log);
  // Le journal est écrit avant l'envoi : une reprise n'envoie jamais deux fois le même rappel.
  const logged = await supabaseAdmin
    .from("push_devices")
    .update({ sent_date: clock.date, sent_log: due.sent })
    .eq("id", device.id);
  if (logged.error) throw new Error("Could not record the reminders");

  let sent = 0;
  for (const push of due.pushes) {
    const result = await sendPush(device, push);
    if (result === "sent") sent++;
    if (result === "gone") {
      // L'appareil a retiré son autorisation : on l'oublie.
      await supabaseAdmin.from("push_devices").delete().eq("id", device.id);
      return { sent };
    }
  }

  const nextDue = nextDueEpoch(plan.data, device.timezone, Math.max(now, dueAt * 1000));
  if (nextDue !== null) await scheduleNext(device.id, nextDue);
  const updated = await supabaseAdmin
    .from("push_devices")
    .update({ next_due: nextDue })
    .eq("id", device.id);
  if (updated.error) throw new Error("Could not plan the next reminder");
  return { sent };
}
