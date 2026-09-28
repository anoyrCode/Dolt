import { useEffect } from "react";
import { useColorScheme as useNativeWindColorScheme } from "nativewind";
import { useAppTheme } from "../hooks/useAppTheme";

export function ThemeSync() {
  const { override, isLoaded } = useAppTheme();
  const { setColorScheme } = useNativeWindColorScheme();

  useEffect(() => {
    if (isLoaded) {
      setColorScheme(override);
    }
  }, [isLoaded, override, setColorScheme]);

  return null;
}
