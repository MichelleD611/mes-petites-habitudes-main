import { pushRegistration } from "@/lib/push-client";

/** Émis quand l'autorisation des notifications change. */
export const PERMISSION_EVENT = "petit-pas:notification-permission";

export type NotificationPermissionState = "granted" | "denied" | "default" | "unsupported";

/** À appeler uniquement dans le navigateur (effet ou gestionnaire d'événement). */
export function getPermission(): NotificationPermissionState {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission;
}

export async function requestPermission(): Promise<NotificationPermissionState> {
  if (getPermission() === "unsupported") return "unsupported";
  try {
    await Notification.requestPermission();
  } catch {
    // Certains navigateurs refusent la demande hors d'un geste : on relit l'état réel.
  }
  window.dispatchEvent(new Event(PERMISSION_EVENT));
  return getPermission();
}

/** Affiche une notification système. Renvoie false si ce n'est pas possible. */
export async function showSystemNotification(
  title: string,
  body: string,
  tag: string,
): Promise<boolean> {
  if (getPermission() !== "granted") return false;
  const options: NotificationOptions = { body, tag, icon: "/icon-192.png", badge: "/icon-192.png" };
  try {
    // Sur téléphone, les notifications passent par le service worker quand il est installé.
    const registration =
      (await pushRegistration()) ?? (await navigator.serviceWorker?.getRegistration());
    if (registration) {
      await registration.showNotification(title, options);
      return true;
    }
    const notification = new Notification(title, options);
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}
