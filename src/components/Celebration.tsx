import { PartyPopper } from "lucide-react";
import { useEffect, useMemo, useState, type CSSProperties } from "react";

const PIECES = 48;
const DURATION_MS = 3600;

/** Pluie de confettis jouée à chaque fois que `trigger` change (et vaut plus de 0). */
export function Celebration({ trigger }: { trigger: number }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (trigger === 0) return;
    setVisible(true);
    const timeout = window.setTimeout(() => setVisible(false), DURATION_MS);
    return () => window.clearTimeout(timeout);
  }, [trigger]);

  const pieces = useMemo(
    () =>
      Array.from({ length: PIECES }, (_, i) => ({
        id: `${trigger}-${i}`,
        style: {
          left: `${Math.random() * 100}%`,
          backgroundColor: i % 2 === 0 ? "var(--primary)" : "var(--habit-rose)",
          "--drift": `${(Math.random() - 0.5) * 30}vw`,
          "--delay": `${Math.random() * 0.6}s`,
          "--duration": `${2 + Math.random() * 1.4}s`,
        } as CSSProperties,
      })),
    [trigger],
  );

  if (!visible) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      <div className="motion-reduce:hidden">
        {pieces.map((piece) => (
          <span
            key={piece.id}
            className="animate-confetti absolute top-0 h-3 w-2 rounded-xs"
            style={piece.style}
          />
        ))}
      </div>
      <div className="absolute inset-x-0 top-1/3 flex justify-center px-6">
        <div className="animate-pop surface flex items-center gap-3 px-5 py-4">
          <PartyPopper className="size-7 text-primary" />
          <div>
            <p className="font-display text-lg font-semibold">Bravo, tout est fait !</p>
            <p className="text-sm text-muted-foreground">Une journée complète de plus.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
