import { useCallback, useRef } from "react";
import { useRouter } from "expo-router";
import { useBreakpoint } from "./useBreakpoint";

// A second tap this soon after the first counts as the same tap (§34).
export const REPEAT_TAP_MS = 600;

export function useGuardedNavigation(): (navigate: () => void) => void {
  const lastTapRef = useRef(0);
  return useCallback((navigate: () => void) => {
    const now = Date.now();
    if (now - lastTapRef.current < REPEAT_TAP_MS) return;
    lastTapRef.current = now;
    navigate();
  }, []);
}

// Phones and narrow tablets: the editor modal. Wide tablets: the Tasks tab with
// the task open in its right-hand pane (§12). `at` makes a repeat tap re-open it.
export function useOpenTask(): (id: string) => void {
  const router = useRouter();
  const { isTwoPane } = useBreakpoint();
  const guarded = useGuardedNavigation();
  return useCallback(
    (id: string) =>
      guarded(() => {
        if (isTwoPane) router.navigate({ pathname: "/tasks", params: { task: id, at: String(Date.now()) } });
        else router.push(`/task/${id}`);
      }),
    [router, isTwoPane, guarded]
  );
}
