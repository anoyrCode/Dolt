import "../global.css";
import { useEffect } from "react";
import { Stack } from "expo-router";
import { useColorScheme as useNativeWindColorScheme } from "nativewind";
import { useAppTheme } from "../src/hooks/useAppTheme";

export default function RootLayout() {
  const { colorScheme, isLoaded } = useAppTheme();
  const { setColorScheme } = useNativeWindColorScheme();

  useEffect(() => {
    if (isLoaded) {
      setColorScheme(colorScheme);
    }
  }, [isLoaded, colorScheme, setColorScheme]);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="task/[id]" options={{ presentation: "modal" }} />
      <Stack.Screen name="quick-add" options={{ presentation: "modal" }} />
    </Stack>
  );
}
