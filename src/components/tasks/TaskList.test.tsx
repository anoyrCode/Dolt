import { Text } from "react-native";
import { render, screen, within } from "@testing-library/react-native";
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

  it("labels due times against the current time it is given", async () => {
    await render(
      <TaskList
        tasks={[buildTask({ id: "a", title: "Standup", dueDate: "2099-01-01", dueTime: "10:00" })]}
        projects={defaultProjects}
        onToggle={jest.fn()}
        onPressTask={jest.fn()}
        emptyState={<Text>Nothing here</Text>}
        now={new Date(2099, 0, 1, 11, 0)}
      />
    );
    expect(screen.getByText("Overdue · 10:00")).toBeTruthy();
  });

  it("renders a header above the rows that scrolls with them", async () => {
    await render(
      <TaskList
        tasks={[]}
        projects={defaultProjects}
        onToggle={jest.fn()}
        onPressTask={jest.fn()}
        emptyState={<></>}
        header={<Text>List header</Text>}
      />
    );
    expect(within(screen.getByTestId("task-list")).getByText("List header")).toBeTruthy();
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

  it("renders a footer after the rows", async () => {
    await render(
      <TaskList
        tasks={[buildTask({ id: "a", title: "Buy milk" })]}
        projects={defaultProjects}
        onToggle={jest.fn()}
        onPressTask={jest.fn()}
        emptyState={<Text>Nothing here</Text>}
        footer={<Text>Footer block</Text>}
      />
    );
    expect(screen.getByText("Footer block")).toBeTruthy();
  });

  it("still renders the footer when the list is empty", async () => {
    await render(
      <TaskList
        tasks={[]}
        projects={defaultProjects}
        onToggle={jest.fn()}
        onPressTask={jest.fn()}
        emptyState={<Text>Nothing here</Text>}
        footer={<Text>Footer block</Text>}
      />
    );
    expect(screen.getByText("Nothing here")).toBeTruthy();
    expect(screen.getByText("Footer block")).toBeTruthy();
  });

  it("keeps the empty state and footer inside the scrolling list, so a tall footer can still be reached", async () => {
    await render(
      <TaskList
        tasks={[]}
        projects={defaultProjects}
        onToggle={jest.fn()}
        onPressTask={jest.fn()}
        emptyState={<Text>Nothing here</Text>}
        footer={<Text>Footer block</Text>}
      />
    );
    const list = screen.getByTestId("task-list");
    expect(within(list).getByText("Nothing here")).toBeTruthy();
    expect(within(list).getByText("Footer block")).toBeTruthy();
  });

  it("lets the first tap on a row work while the search keyboard is open, and hides the keyboard on scroll", async () => {
    await render(
      <TaskList
        tasks={[buildTask({ id: "a", title: "Buy milk" })]}
        projects={defaultProjects}
        onToggle={jest.fn()}
        onPressTask={jest.fn()}
        emptyState={<Text>Nothing here</Text>}
      />
    );
    const list = screen.getByTestId("task-list");
    expect(list.props.keyboardShouldPersistTaps).toBe("handled");
    expect(list.props.keyboardDismissMode).toBe("on-drag");
  });

  it("fades in only tasks created after the list appeared, and fades rows out when they leave", async () => {
    const older = [buildTask({ id: "a", title: "Buy milk" }), buildTask({ id: "b", title: "Fix bug" })];
    const props = { projects: defaultProjects, onToggle: jest.fn(), onPressTask: jest.fn(), emptyState: <Text>Nothing here</Text> };
    const { rerender } = await render(<TaskList tasks={older} {...props} />);
    expect(screen.getByTestId("task-row-a").props.entering).toBeUndefined();
    expect(screen.getByTestId("task-row-a").props.exiting).toBeDefined();

    // A filter hides a task and shows it again: it isn't new, so it doesn't fade in.
    await rerender(<TaskList tasks={[older[0]]} {...props} />);
    await rerender(<TaskList tasks={older} {...props} />);
    expect(screen.getByTestId("task-row-b").props.entering).toBeUndefined();

    const created = buildTask({ id: "c", title: "Call mom", createdAt: new Date(Date.now() + 1000).toISOString() });
    await rerender(<TaskList tasks={[...older, created]} {...props} />);
    expect(screen.getByTestId("task-row-c").props.entering).toBeDefined();
  });
});
