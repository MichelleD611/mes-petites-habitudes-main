export type NotificationPermissionState = "granted" | "denied" | "default" | "unsupported";

/** À appeler uniquement dans le navigateur (effet ou gestionnaire d'événement). */
export function getPermission(): NotificationPermissionState {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return Notification.permission;
}

export async function requestPermission(): Promise<NotificationPermissionState> {
  if (getPermission() === "unsupported") return "unsupported";
  try {
    return await Notification.requestPermission();
  } catch {
    return getPermission();
  }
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
    const registration = await navigator.serviceWorker?.getRegistration();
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
