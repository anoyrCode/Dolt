import { fireEvent, render, screen } from "@testing-library/react-native";
import { defaultProjects } from "../../data/seedData";
import type { Task } from "../../types/task";
import { UpcomingList } from "./UpcomingList";

const now = new Date(2026, 8, 28, 9, 0); // Monday

function task(overrides: Partial<Task>): Task {
  return {
    id: "t",
    title: "Task",
    completed: false,
    priority: "medium",
    projectId: "coding",
    createdAt: "2026-09-01T00:00:00.000Z",
    completedAt: null,
    ...overrides,
  };
}

const upcoming = [
  task({ id: "a", title: "Revise schema", dueDate: "2026-09-29", dueTime: "09:00" }),
  task({ id: "b", title: "Bimbingan skripsi", dueDate: "2026-09-29", dueTime: "11:00", projectId: "kuliah" }),
  task({ id: "c", title: "Design mobile app", dueDate: "2026-10-02" }),
];

describe("UpcomingList", () => {
  it("renders nothing when there is nothing upcoming", async () => {
    const result = await render(
      <UpcomingList tasks={[]} projects={defaultProjects} now={now} onPressTask={jest.fn()} />
    );
    expect(result.toJSON()).toBeNull();
  });

  it("groups tasks under day headings, in order", async () => {
    await render(<UpcomingList tasks={upcoming} projects={defaultProjects} now={now} onPressTask={jest.fn()} />);
    expect(screen.getByText("Upcoming")).toBeTruthy();
    expect(screen.getByText("Tomorrow")).toBeTruthy();
    expect(screen.getByText("Fri, 2 Oct")).toBeTruthy();
    expect(screen.getAllByTestId(/^upcoming-/).map((row) => row.props.testID)).toEqual([
      "upcoming-a",
      "upcoming-b",
      "upcoming-c",
    ]);
  });

  it("shows the time, describes the row for screen readers, and opens the task", async () => {
    const onPressTask = jest.fn();
    await render(<UpcomingList tasks={upcoming} projects={defaultProjects} now={now} onPressTask={onPressTask} />);
    expect(screen.getByText("09:00")).toBeTruthy();
    expect(screen.getByTestId("upcoming-a").props.accessibilityLabel).toBe("Revise schema, Tomorrow at 09:00, Coding");

    await fireEvent.press(screen.getByTestId("upcoming-a"));

    expect(onPressTask).toHaveBeenCalledWith("a");
  });
});
