import { BellRing } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useNotificationPermission } from "@/hooks/use-notification-permission";

/** Explique pourquoi autoriser les notifications, puis demande la permission au clic. */
export function NotificationPermission() {
  const { permission, request } = useNotificationPermission();
  if (permission === null) return null;

  if (permission === "granted") {
    return (
      <p className="text-sm text-muted-foreground">
        Notifications autorisées : vos rappels arrivent sur cet appareil, même quand Petit Pas est
        fermé.
      </p>
    );
  }
  if (permission === "denied") {
    return (
      <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">
        Les notifications sont refusées sur cet appareil. Vos rappels s'affichent quand même dans
        l'application. Pour les recevoir en notification, autorisez-les dans les réglages du site
        de votre navigateur.
      </p>
    );
  }
  if (permission === "unsupported") {
    return (
      <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">
        Ce navigateur ne propose pas les notifications. Vos rappels s'affichent dans l'application.
      </p>
    );
  }
  return (
    <div className="rounded-xl bg-accent p-3 text-sm text-accent-foreground">
      <p>
        Autorisez les notifications pour être prévenu à l'heure, même quand Petit Pas est fermé.
        Rien d'autre ne vous sera envoyé.
      </p>
      <Button type="button" size="sm" className="mt-2.5" onClick={() => void request()}>
        <BellRing /> Autoriser les notifications
      </Button>
    </div>
  );
}
