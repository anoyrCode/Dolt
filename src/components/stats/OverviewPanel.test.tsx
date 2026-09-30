import { fireEvent, render, screen } from "@testing-library/react-native";
import { defaultProjects } from "../../data/seedData";
import type { Task } from "../../types/task";
import { buildDailyCounts } from "../../utils/contributionHelpers";
import { OverviewPanel } from "./OverviewPanel";

const now = new Date(2026, 8, 30, 14, 0);

function doneOn(id: string, projectId: string, date: Date): Task {
  return {
    id,
    title: id,
    completed: true,
    priority: "medium",
    projectId,
    createdAt: "2026-09-01T00:00:00.000Z",
    completedAt: date.toISOString(),
  };
}

const tasks = [
  doneOn("a", "coding", new Date(2026, 8, 30, 9, 0)),
  doneOn("b", "coding", new Date(2026, 8, 29, 9, 0)),
  doneOn("c", "kuliah", new Date(2026, 8, 28, 9, 0)),
  doneOn("d", "personal", new Date(2026, 8, 21, 9, 0)),
];

async function renderPanel(list: Task[] = tasks) {
  await render(<OverviewPanel tasks={list} projects={defaultProjects} counts={buildDailyCounts(list)} now={now} />);
}

describe("OverviewPanel", () => {
  it("shows today, this week and this month, each against the same point in the previous period", async () => {
    await renderPanel();
    expect(screen.getByTestId("stat-today").props.accessibilityLabel).toBe("Today, 1 completed, same as yesterday");
    expect(screen.getByTestId("stat-week").props.accessibilityLabel).toBe(
      "This Week, 3 completed, up 200% from last week"
    );
    expect(screen.getByTestId("stat-month").props.accessibilityLabel).toBe("This Month, 4 completed, none last month");
  });

  it("lists projects by this month's completions, ties in project order", async () => {
    await renderPanel();
    expect(screen.getAllByTestId(/^project-bars-[a-z]+$/).map((row) => row.props.testID)).toEqual([
      "project-bars-coding",
      "project-bars-personal",
      "project-bars-kuliah",
      "project-bars-kerja",
    ]);
  });

  it("totals the 16 weeks and describes a tapped day under the grid", async () => {
    await renderPanel();
    expect(screen.getByText("4 completed in the last 16 weeks")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("activity-grid-2026-09-28"));

    expect(screen.getByText("September 28, 2026 · 1 task completed")).toBeTruthy();
  });

  it("invites finishing a first task when there is no activity yet", async () => {
    await renderPanel([]);
    expect(screen.getByText("Complete a task to see your activity here.")).toBeTruthy();
  });
});
