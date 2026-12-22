import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";

import { useStore } from "@/hooks/use-store";
import { getPermission, PERMISSION_EVENT } from "@/lib/notifications";
import { ensurePushSubscription } from "@/lib/push-client";
import { buildPushPlan, type PushPlan } from "@/lib/push-plan";
import { getPushPublicKey, syncPushDevice } from "@/lib/push.functions";

const SYNC_DELAY_MS = 1500;

/**
 * Tient le serveur au courant des rappels de cet appareil, pour qu'ils arrivent
 * même quand le site est fermé. Ne fait rien tant que les notifications ne sont pas autorisées.
 */
export function usePushSync(): void {
  const { ready, data, today } = useStore();
  const fetchKey = useServerFn(getPushPublicKey);
  const sync = useServerFn(syncPushDevice);
  const [granted, setGranted] = useState(false);

  useEffect(() => {
    const check = () => setGranted(getPermission() === "granted");
    check();
    window.addEventListener(PERMISSION_EVENT, check);
    return () => window.removeEventListener(PERMISSION_EVENT, check);
  }, []);

  const { items, completions, settings } = data;
  const planJson = useMemo(
    () =>
      ready && today
        ? JSON.stringify(
            buildPushPlan({ ...data, items, completions, settings }, today),
          )
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seuls ces champs comptent
    [ready, today, items, completions, settings],
  );

  useEffect(() => {
    if (!granted || !planJson) return;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const { publicKey } = await fetchKey();
          const subscription = await ensurePushSubscription(publicKey);
          if (!subscription) return;
          await sync({
            data: {
              ...subscription,
              timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
              plan: JSON.parse(planJson) as PushPlan,
            },
          });
        } catch {
          // Hors ligne ou navigateur sans notifications : les rappels restent affichés dans l'app.
        }
      })();
    }, SYNC_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [granted, planJson, fetchKey, sync]);
}
