import { useCallback, useEffect, useState } from "react";
import { useColorScheme as useSystemColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type ThemeOverride = "light" | "dark" | "system";
export type ColorScheme = "light" | "dark";

const STORAGE_KEY = "theme-override";

export interface AppTheme {
  colorScheme: ColorScheme;
  override: ThemeOverride;
  isLoaded: boolean;
  setOverride: (value: ThemeOverride) => Promise<void>;
}

export function useAppTheme(): AppTheme {
  const systemScheme = useSystemColorScheme();
  const [override, setOverrideState] = useState<ThemeOverride>("system");
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (cancelled) return;
        if (stored === "light" || stored === "dark" || stored === "system") {
          setOverrideState(stored);
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setOverride = useCallback(async (value: ThemeOverride) => {
    setOverrideState(value);
    await AsyncStorage.setItem(STORAGE_KEY, value);
  }, []);

  const colorScheme: ColorScheme =
    override === "system" ? (systemScheme === "dark" ? "dark" : "light") : override;

  return { colorScheme, override, isLoaded, setOverride };
}
