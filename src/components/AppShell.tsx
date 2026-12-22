import { Link, useRouterState } from "@tanstack/react-router";
import { Award, BarChart3, CalendarCheck, ListChecks, Settings } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { toast } from "sonner";

import { Logo } from "@/components/Logo";
import { ReminderBanner } from "@/components/ReminderBanner";
import { Toaster } from "@/components/ui/sonner";
import { useBadges } from "@/hooks/use-badges";
import { usePushSync } from "@/hooks/use-push-sync";
import { useReminders } from "@/hooks/use-reminders";
import { useStore } from "@/hooks/use-store";
import { unlockSound } from "@/lib/chime";
import { registerServiceWorker } from "@/lib/pwa";

const NAV = [
  { to: "/", label: "Aujourd'hui", icon: CalendarCheck },
  { to: "/habitudes", label: "Habitudes", icon: ListChecks },
  { to: "/progres", label: "Progrès", icon: BarChart3 },
  { to: "/badges", label: "Badges", icon: Award },
  { to: "/reglages", label: "Réglages", icon: Settings },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { ready, data, markBadgesSeen } = useStore();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const reminders = useReminders();
  const badges = useBadges();

  usePushSync();

  useEffect(() => {
    void registerServiceWorker();
    // Le navigateur n'autorise la sonnerie qu'après un premier geste sur la page.
    window.addEventListener("pointerdown", unlockSound);
    window.addEventListener("keydown", unlockSound);
    return () => {
      window.removeEventListener("pointerdown", unlockSound);
      window.removeEventListener("keydown", unlockSound);
    };
  }, []);

  // Annonce les badges nouvellement débloqués.
  useEffect(() => {
    const fresh = badges.filter((b) => b.unlocked && !data.seenBadges.includes(b.badge.id));
    if (fresh.length === 0) return;
    for (const { badge } of fresh) {
      toast.success(`Badge débloqué : ${badge.title}`, {
        id: `badge-${badge.id}`,
        description: badge.description,
      });
    }
    markBadgesSeen(fresh.map((b) => b.badge.id));
  }, [badges, data.seenBadges, markBadgesSeen]);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-4 px-4">
          <Link to="/" className="flex items-center gap-2.5">
            <Logo className="size-8" />
            <span className="font-display text-xl font-semibold tracking-tight">Petit Pas</span>
          </Link>
          <nav aria-label="Navigation principale" className="hidden items-center gap-1 md:flex">
            {NAV.map(({ to, label }) => (
              <Link
                key={to}
                to={to}
                activeOptions={{ exact: true }}
                className="rounded-full px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                activeProps={{ className: "bg-accent text-accent-foreground font-medium" }}
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 pt-6 pb-28 md:pb-12">
        {ready ? (
          <div key={pathname} className="page-enter">
            <ReminderBanner reminders={reminders} />
            {children}
          </div>
        ) : (
          <div className="space-y-3" aria-busy="true" aria-label="Chargement">
            <div className="h-8 w-48 animate-pulse rounded-lg bg-muted" />
            <div className="h-24 animate-pulse rounded-2xl bg-muted" />
            <div className="h-16 animate-pulse rounded-2xl bg-muted" />
            <div className="h-16 animate-pulse rounded-2xl bg-muted" />
          </div>
        )}
      </main>

      <nav
        aria-label="Navigation principale"
        className="fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-5">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              activeOptions={{ exact: true }}
              className="group flex flex-col items-center gap-1 py-2.5 text-[11px] text-muted-foreground transition-colors duration-200"
              activeProps={{ className: "text-primary font-semibold" }}
            >
              <Icon
                className="size-5 transition-transform duration-200 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
              {label}
            </Link>
          ))}
        </div>
      </nav>

      <Toaster position="top-center" />
    </div>
  );
}
