import { fireEvent, render, screen } from "@testing-library/react-native";
import { EmptyState } from "./EmptyState";

describe("EmptyState", () => {
  it("shows its text and runs the action", async () => {
    const onAction = jest.fn();
    await render(
      <EmptyState
        title="No tasks yet."
        message="Create your first task to get started."
        actionLabel="Add Task"
        onAction={onAction}
      />
    );
    expect(screen.getByText("No tasks yet.")).toBeTruthy();
    expect(screen.getByText("Create your first task to get started.")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("empty-state-action"));
    expect(onAction).toHaveBeenCalled();
  });
});
