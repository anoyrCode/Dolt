import type { ReactElement } from "react";
import { render } from "@testing-library/react-native";
import { ProjectsProvider } from "../context/ProjectsContext";
import { TasksProvider } from "../context/TasksContext";

export function renderWithProviders(ui: ReactElement) {
  return render(
    <ProjectsProvider>
      <TasksProvider>{ui}</TasksProvider>
    </ProjectsProvider>
  );
}
