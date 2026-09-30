import type { ReactElement, ReactNode } from "react";
import { render } from "@testing-library/react-native";
import { SaveErrorWatcher } from "../components/SaveErrorWatcher";
import { ToastHost } from "../components/ui/ToastHost";
import { ProjectsProvider } from "../context/ProjectsContext";
import { TasksProvider } from "../context/TasksContext";
import { ToastProvider } from "../context/ToastContext";

function Providers({ children }: { children: ReactNode }) {
  return (
    <ProjectsProvider>
      <TasksProvider>
        <ToastProvider>
          {children}
          <ToastHost />
          <SaveErrorWatcher />
        </ToastProvider>
      </TasksProvider>
    </ProjectsProvider>
  );
}

// Rendered through `wrapper` so a test's `rerender(<Screen />)` keeps the same providers (and their state).
export function renderWithProviders(ui: ReactElement) {
  return render(ui, { wrapper: Providers });
}
