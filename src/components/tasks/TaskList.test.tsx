import { Text } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { defaultProjects } from "../../data/seedData";
import type { Task } from "../../types/task";
import { TaskList } from "./TaskList";

function buildTask(overrides: Partial<Task>): Task {
  return {
    id: "t",
    title: "T",
    completed: false,
    priority: "medium",
    projectId: "personal",
    createdAt: "2026-09-01T00:00:00.000Z",
    completedAt: null,
    ...overrides,
  };
}

describe("TaskList", () => {
  it("renders one row per task with its project's name", async () => {
    const tasks = [
      buildTask({ id: "a", title: "Buy milk", projectId: "personal" }),
      buildTask({ id: "b", title: "Fix bug", projectId: "coding" }),
    ];
    await render(
      <TaskList
        tasks={tasks}
        projects={defaultProjects}
        onToggle={jest.fn()}
        onPressTask={jest.fn()}
        emptyState={<Text>Nothing here</Text>}
      />
    );
    expect(screen.getByTestId("task-item-a")).toBeTruthy();
    expect(screen.getByTestId("task-item-b")).toBeTruthy();
    expect(screen.getByText("Personal")).toBeTruthy();
    expect(screen.getByText("Coding")).toBeTruthy();
    expect(screen.queryByText("Nothing here")).toBeNull();
  });

  it("shows the empty state when there are no tasks", async () => {
    await render(
      <TaskList
        tasks={[]}
        projects={defaultProjects}
        onToggle={jest.fn()}
        onPressTask={jest.fn()}
        emptyState={<Text>Nothing here</Text>}
      />
    );
    expect(screen.getByText("Nothing here")).toBeTruthy();
  });
});
