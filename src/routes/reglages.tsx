import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";

import { NotificationPermission } from "@/components/NotificationPermission";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useStore } from "@/hooks/use-store";
import { playRingtone } from "@/lib/chime";
import { showSystemNotification } from "@/lib/notifications";

const DESCRIPTION = "Activez ou coupez les rappels, réglez le rappel du soir et le mode sombre.";

export const Route = createFileRoute("/reglages")({
  head: () => ({
    meta: [
      { title: "Réglages — Petit Pas" },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: "Réglages — Petit Pas" },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { data, updateSettings, resetAll } = useStore();
  const { settings } = data;
  const [confirmReset, setConfirmReset] = useState(false);

  const testNotification = async () => {
    if (settings.sound) playRingtone();
    const shown = await showSystemNotification(
      "Petit Pas",
      "Voici à quoi ressemblera un rappel.",
      "test",
    );
    if (!shown) {
      toast("Petit Pas", {
        description: "Sans notification autorisée, vos rappels s'afficheront ici, dans l'app.",
      });
    }
  };

  return (
    <>
      <PageHeader title="Réglages" subtitle="Tout est enregistré sur cet appareil, sans compte." />

      <div className="space-y-5">
        <section className="surface space-y-4 p-4">
          <h2 className="text-lg font-semibold">Rappels</h2>
          <label className="flex items-center justify-between gap-4">
            <span>
              <span className="block font-medium">Activer les rappels</span>
              <span className="block text-sm text-muted-foreground">
                Coupe ou rétablit tous les rappels d'un coup.
              </span>
            </span>
            <Switch
              checked={settings.remindersEnabled}
              onCheckedChange={(remindersEnabled) => updateSettings({ remindersEnabled })}
            />
          </label>

          <label className="flex items-center justify-between gap-4">
            <span>
              <span className="block font-medium">Rappel du soir</span>
              <span className="block text-sm text-muted-foreground">
                Vous prévient s'il reste des tâches non faites.
              </span>
            </span>
            <Switch
              checked={settings.eveningReminder}
              disabled={!settings.remindersEnabled}
              onCheckedChange={(eveningReminder) => updateSettings({ eveningReminder })}
            />
          </label>

          <label className="flex items-center justify-between gap-4">
            <span className="font-medium">Heure du rappel du soir</span>
            <Input
              type="time"
              className="w-32"
              value={settings.eveningTime}
              disabled={!settings.remindersEnabled || !settings.eveningReminder}
              onChange={(e) => {
                if (e.target.value) updateSettings({ eveningTime: e.target.value });
              }}
            />
          </label>

          <label className="flex items-center justify-between gap-4">
            <span>
              <span className="block font-medium">Sonnerie</span>
              <span className="block text-sm text-muted-foreground">
                Fait sonner le rappel quand Petit Pas est ouvert.
              </span>
            </span>
            <Switch
              checked={settings.sound}
              disabled={!settings.remindersEnabled}
              onCheckedChange={(sound) => updateSettings({ sound })}
            />
          </label>

          <NotificationPermission />

          <p className="text-sm text-muted-foreground">
            Une fois les notifications autorisées, vos rappels arrivent même quand Petit Pas est
            fermé, avec le son de notification de votre appareil. Pour cela, vos habitudes et leurs
            heures de rappel sont aussi enregistrées sur notre serveur. Sur iPhone, ajoutez d'abord
            Petit Pas à l'écran d'accueil.
          </p>
          <Button variant="outline" onClick={() => void testNotification()}>
            Tester un rappel
          </Button>
        </section>

        <section className="surface p-4">
          <h2 className="mb-4 text-lg font-semibold">Apparence</h2>
          <label className="flex items-center justify-between gap-4">
            <span className="font-medium">Mode sombre</span>
            <Switch
              checked={settings.theme === "dark"}
              onCheckedChange={(dark) => updateSettings({ theme: dark ? "dark" : "light" })}
            />
          </label>
        </section>

        <section className="surface p-4">
          <h2 className="text-lg font-semibold">Données</h2>
          <p className="mt-1 mb-4 text-sm text-muted-foreground">
            Vos habitudes et votre historique sont sauvegardés automatiquement dans ce navigateur.
          </p>
          {confirmReset ? (
            <div className="flex flex-wrap gap-2">
              <Button
                variant="destructive"
                onClick={() => {
                  resetAll();
                  setConfirmReset(false);
                  toast("Toutes les données ont été effacées.");
                }}
              >
                Oui, tout effacer
              </Button>
              <Button variant="ghost" onClick={() => setConfirmReset(false)}>
                Annuler
              </Button>
            </div>
          ) : (
            <Button variant="outline" onClick={() => setConfirmReset(true)}>
              Effacer toutes les données
            </Button>
          )}
        </section>
      </div>
    </>
  );
}
