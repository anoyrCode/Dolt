import "../global.css";
import { Stack } from "expo-router";
import { AppFontsGate } from "../src/components/AppFontsGate";
import { ProjectIntegrity } from "../src/components/ProjectIntegrity";
import { SaveErrorWatcher } from "../src/components/SaveErrorWatcher";
import { ThemeProvider } from "../src/hooks/useAppTheme";
import { ThemeSync } from "../src/components/ThemeSync";
import { ToastHost } from "../src/components/ui/ToastHost";
import { ProjectsProvider } from "../src/context/ProjectsContext";
import { TasksProvider } from "../src/context/TasksContext";
import { ToastProvider } from "../src/context/ToastContext";

export default function RootLayout() {
  return (
    <AppFontsGate>
      <ThemeProvider>
        <ThemeSync />
        <ProjectsProvider>
          <TasksProvider>
            <ToastProvider>
              <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="task/[id]" options={{ presentation: "modal" }} />
                <Stack.Screen name="quick-add" options={{ presentation: "modal" }} />
                <Stack.Screen name="project/new" options={{ presentation: "modal" }} />
                <Stack.Screen name="project/[id]" options={{ presentation: "modal" }} />
              </Stack>
              <ToastHost />
              <SaveErrorWatcher />
              <ProjectIntegrity />
            </ToastProvider>
          </TasksProvider>
        </ProjectsProvider>
      </ThemeProvider>
    </AppFontsGate>
  );
}
