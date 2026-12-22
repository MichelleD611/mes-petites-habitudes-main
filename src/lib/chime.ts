// Sonnerie des rappels, jouée par l'application quand elle est ouverte (même en arrière-plan).
let context: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined" || typeof AudioContext === "undefined") return null;
  context ??= new AudioContext();
  return context;
}

/** Les navigateurs n'autorisent le son qu'après un premier geste : à appeler sur ce geste. */
export function unlockSound(): void {
  const ctx = getContext();
  if (ctx && ctx.state === "suspended") void ctx.resume().catch(() => {});
}

/** Trois « dring-dring » d'environ trois secondes au total. Renvoie false si le son est bloqué. */
export function playRingtone(): boolean {
  const ctx = getContext();
  if (!ctx) return false;
  if (ctx.state === "suspended") void ctx.resume().catch(() => {});
  if (ctx.state !== "running") return false;

  const start = ctx.currentTime + 0.05;
  const ring = (at: number, frequency: number) => {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = "triangle";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.35, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(at);
    oscillator.stop(at + 0.32);
  };
  for (let i = 0; i < 3; i++) {
    const at = start + i * 1.05;
    ring(at, 880);
    ring(at + 0.18, 1174.66);
    ring(at + 0.36, 880);
    ring(at + 0.54, 1174.66);
  }
  return true;
}
