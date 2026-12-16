import { useCallback, useEffect, useState } from "react";

import {
  getPermission,
  requestPermission,
  type NotificationPermissionState,
} from "@/lib/notifications";

/** État de l'autorisation des notifications, lu après l'hydratation. */
export function useNotificationPermission() {
  const [permission, setPermission] = useState<NotificationPermissionState | null>(null);

  useEffect(() => {
    setPermission(getPermission());
  }, []);

  const request = useCallback(async () => {
    const result = await requestPermission();
    setPermission(result);
    return result;
  }, []);

  return { permission, request };
}
