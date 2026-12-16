import { useMemo } from "react";

import { useStore } from "@/hooks/use-store";
import { badgeProgress, type BadgeProgress } from "@/lib/badges";

export function useBadges(): BadgeProgress[] {
  const { ready, data, done, today } = useStore();
  return useMemo(
    () =>
      ready
        ? badgeProgress(data.items, done, data.completions.length, today).map((b) =>
            // Un badge gagné reste acquis, même si la journée ou la série change ensuite.
            data.seenBadges.includes(b.badge.id)
              ? { ...b, value: b.badge.target, unlocked: true }
              : b,
          )
        : [],
    [ready, data.items, data.completions.length, data.seenBadges, done, today],
  );
}
