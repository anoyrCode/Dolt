import type { DailyCounts } from "./contributionHelpers";
import { addDays, dateFromKeys, toDateKey } from "./dateHelpers";

export interface StreakRun {
  length: number;
  start: string;
  end: string;
}

export interface StreakInfo {
  current: number;
  completedToday: boolean;
  longest: StreakRun | null;
}

function isActive(counts: DailyCounts, dateKey: string): boolean {
  return (counts.get(dateKey) ?? 0) > 0;
}

export function computeStreaks(counts: DailyCounts, now: Date): StreakInfo {
  const completedToday = isActive(counts, toDateKey(now));
  // Today isn't over yet, so a streak that reached yesterday still counts (§7.3).
  let cursor = completedToday ? now : addDays(now, -1);
  let current = 0;
  while (isActive(counts, toDateKey(cursor))) {
    current += 1;
    cursor = addDays(cursor, -1);
  }

  const activeKeys = [...counts.keys()].filter((key) => isActive(counts, key)).sort();
  let longest: StreakRun | null = null;
  let runStart = "";
  let runLength = 0;
  let previous: string | null = null;
  for (const key of activeKeys) {
    const continues = previous !== null && toDateKey(addDays(dateFromKeys(previous), 1)) === key;
    runStart = continues ? runStart : key;
    runLength = continues ? runLength + 1 : 1;
    previous = key;
    // `>=` lets a later run of the same length win (§7.3).
    if (!longest || runLength >= longest.length) longest = { length: runLength, start: runStart, end: key };
  }

  return { current, completedToday, longest };
}

export interface StripDay {
  dateKey: string;
  active: boolean;
  isToday: boolean;
}

export function recentDays(counts: DailyCounts, now: Date, days = 14): StripDay[] {
  return Array.from({ length: days }, (_, index) => {
    const dateKey = toDateKey(addDays(now, index - (days - 1)));
    return { dateKey, active: isActive(counts, dateKey), isToday: index === days - 1 };
  });
}
