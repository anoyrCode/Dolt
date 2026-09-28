import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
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

const ThemeContext = createContext<AppTheme | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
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
      .catch(() => {
        // No stored preference is recoverable by falling back to the system scheme below.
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

  const value: AppTheme = { colorScheme, override, isLoaded, setOverride };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): AppTheme {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useAppTheme must be used within a ThemeProvider");
  }
  return ctx;
}
