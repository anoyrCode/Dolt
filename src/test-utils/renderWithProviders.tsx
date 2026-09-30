import type { ReactElement, ReactNode } from "react";
import { render } from "@testing-library/react-native";
import { ProjectsProvider } from "../context/ProjectsContext";
import { TasksProvider } from "../context/TasksContext";

function Providers({ children }: { children: ReactNode }) {
  return (
    <ProjectsProvider>
      <TasksProvider>{children}</TasksProvider>
    </ProjectsProvider>
  );
}

// Rendered through `wrapper` so a test's `rerender(<Screen />)` keeps the same providers (and their state).
export function renderWithProviders(ui: ReactElement) {
  return render(ui, { wrapper: Providers });
}
