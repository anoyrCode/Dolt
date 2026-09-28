import "../global.css";
import { Stack } from "expo-router";
import { ThemeProvider } from "../src/hooks/useAppTheme";
import { ThemeSync } from "../src/components/ThemeSync";

export default function RootLayout() {
  return (
    <ThemeProvider>
      <ThemeSync />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="task/[id]" options={{ presentation: "modal" }} />
        <Stack.Screen name="quick-add" options={{ presentation: "modal" }} />
      </Stack>
    </ThemeProvider>
  );
}
