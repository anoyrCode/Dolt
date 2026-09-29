import { useEffect, useState } from "react";
import { AppState } from "react-native";

const TICK_MS = 60_000;

// "Today", "Overdue" and the greeting depend on the current time; this keeps
// them current while the app stays open or sits in the background overnight.
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), TICK_MS);
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") setNow(new Date());
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
    };
  }, []);

  return now;
}
