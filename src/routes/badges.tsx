import { createFileRoute } from "@tanstack/react-router";
import { Award, Flame, Lock, Star, type LucideIcon } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { useBadges } from "@/hooks/use-badges";
import type { BadgeMetric } from "@/lib/badges";
import { cn } from "@/lib/utils";

const DESCRIPTION = "Débloquez des badges en tenant vos habitudes : 7 jours, 30 jours et plus.";

export const Route = createFileRoute("/badges")({
  head: () => ({
    meta: [
      { title: "Badges — Petit Pas" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Badges — Petit Pas" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BadgesPage,
});

const ICONS: Record<BadgeMetric, LucideIcon> = { streak: Flame, total: Award, perfect: Star };

function BadgesPage() {
  const badges = useBadges();
  const unlocked = badges.filter((b) => b.unlocked).length;

  return (
    <>
      <PageHeader
        title="Badges"
        subtitle={`${unlocked} sur ${badges.length} débloqué${unlocked > 1 ? "s" : ""}. Chaque petit pas compte.`}
      />
      <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {badges.map(({ badge, value, unlocked: isUnlocked }, index) => {
          const Icon = isUnlocked ? ICONS[badge.metric] : Lock;
          return (
            <li
              key={badge.id}
              className={cn(
                "surface badge-card animate-list-in flex flex-col p-4",
                !isUnlocked && "bg-transparent shadow-none",
              )}
              style={{ animationDelay: `${Math.min(index, 8) * 55}ms` }}
            >
              <span
                className={cn(
                  "mb-3 flex size-11 items-center justify-center rounded-full",
                  isUnlocked
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground",
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <p className={cn("font-semibold", !isUnlocked && "text-muted-foreground")}>
                {badge.title}
              </p>
              <p className="mt-0.5 flex-1 text-xs text-muted-foreground">{badge.description}</p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${(value / badge.target) * 100}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-muted-foreground tabular-nums">
                {isUnlocked ? "Débloqué" : `${value} / ${badge.target}`}
              </p>
            </li>
          );
        })}
      </ul>
    </>
  );
}
