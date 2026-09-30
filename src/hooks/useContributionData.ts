import { useMemo } from "react";
import { buildDailyCounts, type DailyCounts } from "../utils/contributionHelpers";
import { useNow } from "./useNow";
import { useTasks } from "./useTasks";

export function useContributionData(): { counts: DailyCounts; now: Date } {
  const { tasks } = useTasks();
  const now = useNow();
  const counts = useMemo(() => buildDailyCounts(tasks), [tasks]);
  return { counts, now };
}
