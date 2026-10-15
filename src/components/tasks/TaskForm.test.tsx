import type { ReactNode } from "react";
import { Text } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { defaultProjects } from "../../data/seedData";
import { TaskForm, type TaskFormValues } from "./TaskForm";

async function renderForm(extra: { initialValues?: Partial<TaskFormValues>; footer?: ReactNode } = {}) {
  const onSubmit = jest.fn();
  await render(<TaskForm projects={defaultProjects} submitLabel="Create Task" onSubmit={onSubmit} {...extra} />);
  return onSubmit;
}

async function typeTitle(text: string) {
  await fireEvent.changeText(screen.getByTestId("task-title-input"), text);
}

async function submit() {
  await fireEvent.press(screen.getByTestId("task-submit"));
}

describe("TaskForm", () => {
  it("tints the chosen priority with the soft accent", async () => {
    await renderForm();
    expect(screen.getByText("Medium").props.className).toContain("dark:text-accent-soft-fg-dark");
    expect(screen.getByText("Low").props.className).not.toContain("accent-soft");
  });

  it("refuses to submit without a title and says why", async () => {
    const onSubmit = await renderForm();
    await submit();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Title is required")).toBeTruthy();
  });

  it("treats a whitespace-only title as blank", async () => {
    const onSubmit = await renderForm();
    await typeTitle("   ");
    await submit();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Title is required")).toBeTruthy();
  });

  it("clears the title error as soon as the user types", async () => {
    await renderForm();
    await submit();
    await typeTitle("B");
    expect(screen.queryByText("Title is required")).toBeNull();
  });

  it("submits a trimmed title with default priority and the first project", async () => {
    const onSubmit = await renderForm();
    await typeTitle("  Buy milk  ");
    await submit();
    expect(onSubmit).toHaveBeenCalledWith({
      title: "Buy milk",
      description: undefined,
      dueDate: undefined,
      dueTime: undefined,
      priority: "medium",
      projectId: "personal",
    });
  });

  it("submits the chosen priority and project", async () => {
    const onSubmit = await renderForm();
    await typeTitle("Study");
    await fireEvent.press(screen.getByTestId("priority-urgent"));
    await fireEvent.press(screen.getByTestId("task-project"));
    await fireEvent.press(screen.getByTestId("task-project-option-kuliah"));
    await submit();
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ priority: "urgent", projectId: "kuliah" });
  });

  it("submits the picked due date and time as keys", async () => {
    const onSubmit = await renderForm();
    await typeTitle("Report");
    await fireEvent.press(screen.getByTestId("task-due-date"));
    await fireEvent.press(screen.getByTestId("task-due-date-picker"));
    await fireEvent.press(screen.getByTestId("task-due-time"));
    await fireEvent.press(screen.getByTestId("task-due-time-picker"));
    await submit();
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ dueDate: "2026-09-30", dueTime: "20:05" });
  });

  it("keeps the time field disabled until a date is set", async () => {
    await renderForm();
    await fireEvent.press(screen.getByTestId("task-due-time"));
    expect(screen.queryByTestId("task-due-time-picker")).toBeNull();
  });

  it("clears the time when the date is cleared", async () => {
    const onSubmit = await renderForm({ initialValues: { dueDate: "2026-09-30", dueTime: "20:00" } });
    await typeTitle("Report");
    await fireEvent.press(screen.getByTestId("task-due-date-clear"));
    await submit();
    expect(onSubmit.mock.calls[0][0]).toMatchObject({ dueDate: undefined, dueTime: undefined });
  });

  it("prefills initial values and submits them unchanged", async () => {
    const initialValues: TaskFormValues = {
      title: "Existing",
      description: "Notes",
      dueDate: "2026-09-30",
      dueTime: "20:00",
      priority: "high",
      projectId: "kerja",
    };
    const onSubmit = await renderForm({ initialValues });
    expect(screen.getByDisplayValue("Existing")).toBeTruthy();
    await submit();
    expect(onSubmit).toHaveBeenCalledWith(initialValues);
  });

  it("submits only once when the button is tapped twice quickly", async () => {
    const onSubmit = await renderForm();
    await typeTitle("Buy milk");
    await submit();
    await submit();
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("still lets the user retry after a blocked (blank-title) submit", async () => {
    const onSubmit = await renderForm();
    await submit();
    await typeTitle("Buy milk");
    await submit();
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("renders a footer below the submit button", async () => {
    await renderForm({ footer: <Text>Footer content</Text> });
    expect(screen.getByText("Footer content")).toBeTruthy();
  });

  it("shows each project's icon in the project picker", async () => {
    await renderForm();
    await fireEvent.press(screen.getByTestId("task-project"));
    expect(screen.getByTestId("task-project-option-kuliah-icon", { includeHiddenElements: true }).props.className).toContain("lucide-graduation-cap");
  });

  it("saves when Return is pressed in the title", async () => {
    const onSubmit = await renderForm();
    await typeTitle("Buy milk");
    await fireEvent(screen.getByTestId("task-title-input"), "submitEditing");
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ title: "Buy milk" }));
  });

  it("closes the time picker when the date is cleared", async () => {
    await renderForm({ initialValues: { dueDate: "2026-09-30" } });
    await fireEvent.press(screen.getByTestId("task-due-time"));
    expect(screen.getByTestId("task-due-time-picker")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("task-due-date-clear"));

    expect(screen.queryByTestId("task-due-time-picker")).toBeNull();
  });

  it("keeps each priority name on one line, shrinking it on a narrow screen", async () => {
    await renderForm();
    expect(screen.getByText("Medium").props).toMatchObject({ numberOfLines: 1, adjustsFontSizeToFit: true });
  });
});
