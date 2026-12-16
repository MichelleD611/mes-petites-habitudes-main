import type { DateKey } from "@/types";

const START = [
  "Un petit pas aujourd'hui, c'est déjà avancer.",
  "Commencez par le plus facile, le reste suivra.",
  "Chaque jour compte, celui-ci aussi.",
  "Pas besoin d'être parfait, juste régulier.",
];
const MIDDLE = [
  "Bien lancé ! Continuez sur cette lancée.",
  "Vous avancez bien, encore un petit effort.",
  "C'est en bonne voie, gardez le rythme.",
];
const ALMOST = [
  "Plus qu'une ! Vous y êtes presque.",
  "La dernière ligne droite, courage.",
];
const DONE = [
  "Tout est fait. Bravo, profitez de votre journée !",
  "Journée complète : vous pouvez être fier de vous.",
  "Mission accomplie pour aujourd'hui !",
];

function pick(list: string[], seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return list[hash % list.length] ?? "";
}

/** Message d'encouragement stable pour une journée et un avancement donnés. */
export function encouragement(done: number, total: number, date: DateKey): string {
  if (total === 0) return "Rien de prévu aujourd'hui. Ajoutez une habitude pour commencer.";
  if (done >= total) return pick(DONE, date);
  if (total - done === 1 && total > 1) return pick(ALMOST, date);
  if (done === 0) return pick(START, date);
  return pick(MIDDLE, date);
}
