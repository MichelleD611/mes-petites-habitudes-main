import type { HabitColor } from "@/types";

/** Les couleurs des habitudes sont des jetons définis dans src/styles.css (--habit-*). */
export const colorVar = (color: HabitColor) => `var(--habit-${color})`;

export const COLOR_LABELS: Record<HabitColor, string> = {
  sage: "Sauge",
  peach: "Pêche",
  sky: "Ciel",
  lilac: "Lilas",
  rose: "Rose",
  sun: "Soleil",
  teal: "Lagon",
  slate: "Ardoise",
};
