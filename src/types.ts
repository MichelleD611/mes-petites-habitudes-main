/** Date locale au format "AAAA-MM-JJ". */
export type DateKey = string;

/** 0 = dimanche … 6 = samedi (comme Date.getDay()). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export const HABIT_COLORS = [
  "sage",
  "peach",
  "sky",
  "lilac",
  "rose",
  "sun",
  "teal",
  "slate",
] as const;
export type HabitColor = (typeof HABIT_COLORS)[number];

export type DailyFrequency = { kind: "daily" };
export type WeeklyFrequency = { kind: "weekly"; days: Weekday[] };
export type OnceFrequency = { kind: "once"; date: DateKey };
export type Frequency = DailyFrequency | WeeklyFrequency | OnceFrequency;

export interface Reminder {
  /** Heure locale "HH:MM". */
  time: string;
  enabled: boolean;
  /** Relancer toutes les 10 minutes tant que ce n'est pas fait. */
  repeat: boolean;
}

interface BaseItem {
  id: string;
  name: string;
  category: string;
  color: HabitColor;
  reminder: Reminder | null;
  createdAt: DateKey;
}

/** Habitude récurrente (tous les jours ou certains jours). */
export interface Habit extends BaseItem {
  type: "habit";
  frequency: DailyFrequency | WeeklyFrequency;
}

/** Tâche ponctuelle (une seule fois). */
export interface Task extends BaseItem {
  type: "task";
  frequency: OnceFrequency;
}

export type Item = Habit | Task;

type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
/** Données saisies dans le formulaire, avant attribution de l'identifiant. */
export type NewItem = DistributiveOmit<Item, "id" | "createdAt">;

export interface Completion {
  itemId: string;
  date: DateKey;
  /** Horodatage ISO du moment où la case a été cochée. */
  completedAt: string;
}

export interface Settings {
  theme: "light" | "dark";
  remindersEnabled: boolean;
  eveningReminder: boolean;
  eveningTime: string;
  /** Jouer une sonnerie quand un rappel se déclenche. */
  sound: boolean;
}

/** État d'un rappel pour un jour donné (clé "date|id"). */
export interface ReminderState {
  notifiedAt: number | null;
  notifyCount: number;
  snoozedUntil: number | null;
  dismissed: boolean;
}

export interface AppData {
  version: 1;
  items: Item[];
  completions: Completion[];
  settings: Settings;
  reminderLog: Record<string, ReminderState>;
  seenBadges: string[];
}
