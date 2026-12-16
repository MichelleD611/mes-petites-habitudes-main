// Seul endroit où le service worker est enregistré. Il est refusé en développement,
// dans les aperçus Lovable et dans une iframe, pour ne jamais servir une version périmée.
const SW_PATH = "/sw.js";

export function isPreviewHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  const label = host.split(".")[0] ?? "";
  if ([".lovable.app", ".gpt-eng.com", ".gptengineer.run"].some((d) => host.endsWith(d))) {
    if (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label)) return true;
    if (/^project--.+-dev$/.test(label)) return true;
  }
  return ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"].some(
    (d) => host === d || host.endsWith(`.${d}`),
  );
}

function inIframe(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

async function unregisterAppWorkers(): Promise<void> {
  const registrations = await navigator.serviceWorker.getRegistrations();
  await Promise.all(
    registrations
      .filter((r) => {
        const url = (r.active ?? r.waiting ?? r.installing)?.scriptURL;
        return url !== undefined && new URL(url).pathname === SW_PATH;
      })
      .map((r) => r.unregister()),
  );
}

/** À appeler depuis un useEffect, une seule fois au démarrage. */
export async function registerServiceWorker(): Promise<void> {
  if (!("serviceWorker" in navigator)) return;
  try {
    const refused =
      !import.meta.env.PROD ||
      inIframe() ||
      isPreviewHost(window.location.hostname) ||
      new URLSearchParams(window.location.search).get("sw") === "off";
    if (refused) {
      await unregisterAppWorkers();
      return;
    }
    const registration = await navigator.serviceWorker.register(SW_PATH);
    try {
      const cache = await caches.open(`workbox-runtime-${registration.scope}`);
      const path = window.location.pathname;
      if (!(await cache.match(path))) await cache.add(path);
    } catch {
      // La page sera mise en cache à la prochaine visite.
    }
  } catch {
    // Sans service worker, l'application fonctionne normalement.
  }
}
