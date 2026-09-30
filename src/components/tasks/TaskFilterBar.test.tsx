import { useState } from "react";
import { Keyboard } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { defaultProjects } from "../../data/seedData";
import { DEFAULT_TASK_QUERY, type TaskQuery } from "../../utils/taskQuery";
import { TaskFilterBar } from "./TaskFilterBar";

function Harness({ initial, onChange }: { initial: TaskQuery; onChange: (query: TaskQuery) => void }) {
  const [query, setQuery] = useState(initial);
  return (
    <TaskFilterBar
      query={query}
      projects={defaultProjects}
      onChange={(next) => {
        setQuery(next);
        onChange(next);
      }}
    />
  );
}

async function renderBar(initial: Partial<TaskQuery> = {}) {
  const onChange = jest.fn();
  await render(<Harness initial={{ ...DEFAULT_TASK_QUERY, ...initial }} onChange={onChange} />);
  return onChange;
}

const lastQuery = (onChange: jest.Mock): TaskQuery => onChange.mock.calls[onChange.mock.calls.length - 1][0];

describe("TaskFilterBar", () => {
  it("names the chip-row Clear apart from the empty state's Clear filters", async () => {
    await renderBar({ priorities: ["high"] });
    expect(screen.getByTestId("filter-clear").props.accessibilityLabel).toBe("Clear priority, project and deadline filters");
  });

  it("shows neutral chips and the default sort when nothing is filtered", async () => {
    await renderBar();
    expect(screen.getByText("Priority")).toBeTruthy();
    expect(screen.getByText("Project")).toBeTruthy();
    expect(screen.getByText("Deadline")).toBeTruthy();
    expect(screen.getByText("Sort: Nearest deadline")).toBeTruthy();
    expect(screen.queryByTestId("filter-clear")).toBeNull();
  });

  it("summarizes chosen priorities on the chip and keeps the sheet open while toggling", async () => {
    const onChange = await renderBar({ priorities: ["high"] });
    expect(screen.getByText("High")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("filter-priority"));
    await fireEvent.press(screen.getByTestId("priority-option-urgent"));

    expect(lastQuery(onChange).priorities).toEqual(["high", "urgent"]);
    expect(screen.getByText("Urgent +1")).toBeTruthy();
    expect(screen.getByTestId("priority-sheet")).toBeTruthy();
  });

  it("summarizes chosen projects on the chip", async () => {
    const onChange = await renderBar({ projectIds: ["coding"] });
    expect(screen.getByText("Coding")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("filter-project"));
    await fireEvent.press(screen.getByTestId("project-option-kuliah"));

    expect(lastQuery(onChange).projectIds).toEqual(["coding", "kuliah"]);
    expect(screen.getByText("2 projects")).toBeTruthy();
  });

  it("picks one deadline and closes its sheet", async () => {
    const onChange = await renderBar();
    await fireEvent.press(screen.getByTestId("filter-deadline"));
    await fireEvent.press(screen.getByTestId("deadline-option-thisWeek"));

    expect(lastQuery(onChange).deadline).toBe("thisWeek");
    expect(screen.getByText("This week")).toBeTruthy();
    expect(screen.queryByTestId("deadline-sheet")).toBeNull();
  });

  it("'Any deadline' clears the deadline", async () => {
    const onChange = await renderBar({ deadline: "today" });
    await fireEvent.press(screen.getByTestId("filter-deadline"));
    await fireEvent.press(screen.getByTestId("deadline-option-any"));

    expect(lastQuery(onChange).deadline).toBeNull();
    expect(screen.getByText("Deadline")).toBeTruthy();
  });

  it("clears just one filter with that chip's ×", async () => {
    const onChange = await renderBar({ priorities: ["high"], projectIds: ["coding"] });
    await fireEvent.press(screen.getByTestId("filter-priority-clear"));

    expect(lastQuery(onChange)).toMatchObject({ priorities: [], projectIds: ["coding"] });
  });

  it("Clear removes priority, project and deadline but keeps search, status and sort", async () => {
    const onChange = await renderBar({
      search: "x",
      status: "active",
      priorities: ["high"],
      projectIds: ["coding"],
      deadline: "today",
      sort: { field: "title", direction: "asc" },
    });
    await fireEvent.press(screen.getByTestId("filter-clear"));

    expect(lastQuery(onChange)).toEqual({
      search: "x",
      status: "active",
      priorities: [],
      projectIds: [],
      deadline: null,
      sort: { field: "title", direction: "asc" },
    });
  });

  it("choosing a sort field applies that field's default direction", async () => {
    const onChange = await renderBar();
    await fireEvent.press(screen.getByTestId("filter-sort"));
    await fireEvent.press(screen.getByTestId("sort-field-priority"));

    expect(lastQuery(onChange).sort).toEqual({ field: "priority", direction: "desc" });
    expect(screen.getByText("Sort: Highest priority")).toBeTruthy();
    expect(screen.getByTestId("sort-direction-desc").props.accessibilityState).toMatchObject({ checked: true });
  });

  it("choosing the other order flips the direction", async () => {
    const onChange = await renderBar({ sort: { field: "priority", direction: "desc" } });
    await fireEvent.press(screen.getByTestId("filter-sort"));
    await fireEvent.press(screen.getByTestId("sort-direction-asc"));

    expect(lastQuery(onChange).sort).toEqual({ field: "priority", direction: "asc" });
    expect(screen.getByText("Sort: Lowest priority")).toBeTruthy();
  });

  it("Done closes a multi-select sheet", async () => {
    await renderBar();
    await fireEvent.press(screen.getByTestId("filter-priority"));
    await fireEvent.press(screen.getByTestId("filter-sheet-done"));

    expect(screen.queryByTestId("priority-sheet")).toBeNull();
  });

  it("closes the keyboard before opening any sheet, so the sheet isn't hidden behind it", async () => {
    const dismiss = jest.spyOn(Keyboard, "dismiss");
    try {
      await renderBar();
      const chips = [
        ["filter-priority", "priority-sheet"],
        ["filter-project", "project-sheet"],
        ["filter-deadline", "deadline-sheet"],
        ["filter-sort", "sort-sheet"],
      ];
      for (const [chip, sheet] of chips) {
        dismiss.mockClear();
        await fireEvent.press(screen.getByTestId(chip));
        expect(dismiss).toHaveBeenCalled();
        await fireEvent.press(screen.getByTestId(`${sheet}-backdrop`));
      }
    } finally {
      dismiss.mockRestore();
    }
  });

  it("shows each project's icon in the Project sheet", async () => {
    await renderBar();
    await fireEvent.press(screen.getByTestId("filter-project"));
    expect(screen.getByTestId("project-option-kuliah-icon", { includeHiddenElements: true }).props.className).toContain("lucide-graduation-cap");
  });
});
