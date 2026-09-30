import "../global.css";
import { Stack } from "expo-router";
import { AppFontsGate } from "../src/components/AppFontsGate";
import { ThemeProvider } from "../src/hooks/useAppTheme";
import { ThemeSync } from "../src/components/ThemeSync";
import { ProjectsProvider } from "../src/context/ProjectsContext";
import { TasksProvider } from "../src/context/TasksContext";

export default function RootLayout() {
  return (
    <AppFontsGate>
      <ThemeProvider>
        <ThemeSync />
        <ProjectsProvider>
          <TasksProvider>
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="task/[id]" options={{ presentation: "modal" }} />
              <Stack.Screen name="quick-add" options={{ presentation: "modal" }} />
              <Stack.Screen name="project/new" options={{ presentation: "modal" }} />
              <Stack.Screen name="project/[id]" options={{ presentation: "modal" }} />
            </Stack>
          </TasksProvider>
        </ProjectsProvider>
      </ThemeProvider>
    </AppFontsGate>
  );
}
