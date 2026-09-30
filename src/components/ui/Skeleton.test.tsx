import { act, render, screen } from "@testing-library/react-native";
import { SKELETON_DELAY_MS, TaskListSkeleton } from "./Skeleton";

describe("Skeleton", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("stays hidden during a quick load and appears once loading takes longer than 150ms", async () => {
    await render(<TaskListSkeleton rows={3} />);
    await act(async () => jest.advanceTimersByTime(SKELETON_DELAY_MS - 1));
    expect(screen.queryByTestId("skeleton")).toBeNull();

    await act(async () => jest.advanceTimersByTime(1));

    expect(screen.getByTestId("skeleton").props.accessibilityLabel).toBe("Loading");
  });
});
