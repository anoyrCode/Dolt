import { StyleSheet } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import type { Project } from "../../types/project";
import type { Task } from "../../types/task";
import { toDateKey } from "../../utils/dateHelpers";
import { TaskItem } from "./TaskItem";

const project: Project = { id: "coding", name: "Coding", icon: "Code2", color: "#3B82F6" };

function buildTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "t1",
    title: "Design dashboard",
    completed: false,
    priority: "high",
    projectId: "coding",
    createdAt: "2026-09-01T00:00:00.000Z",
    completedAt: null,
    ...overrides,
  };
}

function dayOffsetKey(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

describe("TaskItem", () => {
  it("shows the title, project, priority and due label for an open task", async () => {
    await render(
      <TaskItem
        task={buildTask({ dueDate: dayOffsetKey(1), dueTime: "09:00" })}
        project={project}
        onToggle={jest.fn()}
        onPress={jest.fn()}
      />
    );
    expect(screen.getByText("Design dashboard")).toBeTruthy();
    expect(screen.getByText("Coding")).toBeTruthy();
    expect(screen.getByText("High")).toBeTruthy();
    expect(screen.getByText("Tomorrow · 09:00")).toBeTruthy();
  });

  it("labels a past-due open task as overdue", async () => {
    await render(
      <TaskItem task={buildTask({ dueDate: "2020-01-01" })} project={project} onToggle={jest.fn()} onPress={jest.fn()} />
    );
    expect(screen.getByText("Overdue")).toBeTruthy();
  });

  it("shows when a completed task was finished instead of its priority", async () => {
    const completedAt = new Date(2026, 8, 28, 9, 20).toISOString();
    await render(
      <TaskItem
        task={buildTask({ completed: true, completedAt })}
        project={project}
        onToggle={jest.fn()}
        onPress={jest.fn()}
        now={new Date(2026, 8, 28, 18, 0)}
      />
    );
    expect(screen.getByText("Completed · 09:20")).toBeTruthy();
    expect(screen.queryByText("High")).toBeNull();
  });

  it("reflects completion on its checkbox and reports toggles", async () => {
    const onToggle = jest.fn();
    await render(<TaskItem task={buildTask()} project={project} onToggle={onToggle} onPress={jest.fn()} />);
    const box = screen.getByRole("checkbox");
    expect(box.props.accessibilityState).toMatchObject({ checked: false });
    await fireEvent.press(box);
    expect(onToggle).toHaveBeenCalledWith("t1");
  });

  it("keeps a completed row at full opacity so its text stays readable", async () => {
    const completedAt = new Date(2026, 8, 28, 9, 20).toISOString();
    await render(
      <TaskItem task={buildTask({ completed: true, completedAt })} project={project} onToggle={jest.fn()} onPress={jest.fn()} />
    );
    expect(screen.getByTestId("task-item-t1").props.className).not.toContain("opacity-");
  });

  it("announces the task's details to screen readers, not just its title", async () => {
    await render(
      <TaskItem
        task={buildTask({ dueDate: dayOffsetKey(1), dueTime: "09:00" })}
        project={project}
        onToggle={jest.fn()}
        onPress={jest.fn()}
      />
    );
    const row = screen.getByTestId("task-open-t1");
    expect(row.props.accessibilityLabel).toBe("Design dashboard, Coding, High priority, Tomorrow · 09:00");
    expect(row.props.accessibilityHint).toBe("Opens the editor");
  });

  it("labels the due time against the current time it is given", async () => {
    const task = buildTask({ dueDate: "2026-09-28", dueTime: "10:00" });
    const { rerender } = await render(
      <TaskItem task={task} project={project} onToggle={jest.fn()} onPress={jest.fn()} now={new Date(2026, 8, 28, 9, 0)} />
    );
    expect(screen.getByText("Today · 10:00")).toBeTruthy();

    await rerender(
      <TaskItem task={task} project={project} onToggle={jest.fn()} onPress={jest.fn()} now={new Date(2026, 8, 28, 11, 0)} />
    );
    expect(screen.getByText("Overdue · 10:00")).toBeTruthy();
  });

  it("reports a press on the row so the task can be opened", async () => {
    const onPress = jest.fn();
    await render(<TaskItem task={buildTask()} project={project} onToggle={jest.fn()} onPress={onPress} />);
    await fireEvent.press(screen.getByTestId("task-open-t1"));
    expect(onPress).toHaveBeenCalledWith("t1");
  });

  it("shows the project's icon in its color next to the project name", async () => {
    await render(<TaskItem task={buildTask()} project={project} onToggle={jest.fn()} onPress={jest.fn()} />);
    const icon = screen.getByTestId("task-project-t1-icon", { includeHiddenElements: true });
    expect(icon.props.className).toContain("lucide-code-xml");
    expect(icon.props.stroke).toBe("#3B82F6");
  });

  it("shows the date instead of the time for a task finished on an earlier day", async () => {
    const completedAt = new Date(2026, 8, 28, 9, 20).toISOString();
    await render(
      <TaskItem
        task={buildTask({ completed: true, completedAt })}
        project={project}
        onToggle={jest.fn()}
        onPress={jest.fn()}
        now={new Date(2026, 8, 30, 10, 0)}
      />
    );
    expect(screen.getByText("Completed · Sep 28")).toBeTruthy();
    expect(screen.getByTestId("task-open-t1").props.accessibilityLabel).toContain("Completed · Sep 28");
  });

  it("draws an open task's title at medium weight and a done one at regular", async () => {
    const { rerender } = await render(<TaskItem task={buildTask()} project={project} onToggle={jest.fn()} onPress={jest.fn()} />);
    expect(StyleSheet.flatten(screen.getByText("Design dashboard").props.style)).toMatchObject({ fontWeight: "500" });
    await rerender(
      <TaskItem
        task={buildTask({ completed: true, completedAt: "2026-09-28T01:00:00.000Z" })}
        project={project}
        onToggle={jest.fn()}
        onPress={jest.fn()}
      />
    );
    expect(StyleSheet.flatten(screen.getByText("Design dashboard").props.style)).toMatchObject({ fontWeight: "400" });
  });

  it("marks the row selected when it is open in the tablet pane", async () => {
    await render(<TaskItem task={buildTask()} project={project} onToggle={jest.fn()} onPress={jest.fn()} selected />);
    expect(screen.getByTestId("task-open-t1").props.accessibilityState).toMatchObject({ selected: true });
    expect(screen.getByTestId("task-item-t1").props.className).toContain("dark:bg-accent-soft-dark");
  });
});
