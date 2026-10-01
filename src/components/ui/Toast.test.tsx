import { AccessibilityInfo, Pressable, StyleSheet, Text, useWindowDimensions } from "react-native";
import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { TOAST_DURATION_MS, ToastProvider, type ToastOptions } from "../../context/ToastContext";
import { useToast } from "../../hooks/useToast";
import { SIDEBAR_WIDTH } from "../layout/TabletSidebar";
import { ToastHost } from "./ToastHost";

jest.mock("react-native/Libraries/Utilities/useWindowDimensions");
const mockedUseWindowDimensions = useWindowDimensions as jest.Mock;

function Trigger({ options, testID }: { options: ToastOptions; testID: string }) {
  const { showToast } = useToast();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={testID} onPress={() => showToast(options)} testID={testID}>
      <Text>{testID}</Text>
    </Pressable>
  );
}

async function renderToasts(...triggers: { options: ToastOptions; testID: string }[]) {
  await render(
    <ToastProvider>
      {triggers.map((trigger) => (
        <Trigger key={trigger.testID} {...trigger} />
      ))}
      <ToastHost />
    </ToastProvider>
  );
}

describe("toasts", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
  });
  afterEach(() => jest.useRealTimers());

  it("shows a message and hides it after about 2.5 seconds", async () => {
    await renderToasts({ options: { message: "Task created" }, testID: "show" });
    await fireEvent.press(screen.getByTestId("show"));
    expect(screen.getByText("Task created")).toBeTruthy();

    await act(async () => jest.advanceTimersByTime(TOAST_DURATION_MS - 1));
    expect(screen.getByText("Task created")).toBeTruthy();
    await act(async () => jest.advanceTimersByTime(1));
    expect(screen.queryByText("Task created")).toBeNull();
  });

  it("shows one at a time, the newest replacing the current one", async () => {
    await renderToasts(
      { options: { message: "Task created" }, testID: "first" },
      { options: { message: "Task deleted" }, testID: "second" }
    );
    await fireEvent.press(screen.getByTestId("first"));
    await fireEvent.press(screen.getByTestId("second"));
    expect(screen.queryByText("Task created")).toBeNull();
    expect(screen.getByText("Task deleted")).toBeTruthy();
  });

  it("hides when tapped", async () => {
    await renderToasts({ options: { message: "Task updated" }, testID: "show" });
    await fireEvent.press(screen.getByTestId("show"));
    await fireEvent.press(screen.getByTestId("toast-message"));
    expect(screen.queryByText("Task updated")).toBeNull();
  });

  it("keeps a sticky error until its action is used, then runs the action and hides", async () => {
    const onRetry = jest.fn();
    await renderToasts({
      options: { message: "Couldn't save your tasks.", kind: "error", sticky: true, action: { label: "Try again", onPress: onRetry } },
      testID: "show",
    });
    await fireEvent.press(screen.getByTestId("show"));
    await act(async () => jest.advanceTimersByTime(10_000));
    expect(screen.getByText("Couldn't save your tasks.")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("toast-action"));

    expect(onRetry).toHaveBeenCalled();
    expect(screen.queryByText("Couldn't save your tasks.")).toBeNull();
  });

  it("announces the message to screen readers", async () => {
    const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibility");
    await renderToasts({ options: { message: "Task completed" }, testID: "show" });
    await fireEvent.press(screen.getByTestId("show"));
    expect(announce).toHaveBeenCalledWith("Task completed");
    announce.mockRestore();
  });

  it("sits above the phone tab bar", async () => {
    await renderToasts({ options: { message: "Task created" }, testID: "show" });
    await fireEvent.press(screen.getByTestId("show"));
    expect(StyleSheet.flatten(screen.getByTestId("toast-host").props.style).paddingBottom).toBe(72);
  });

  it("centres in the content area beside the tablet sidebar", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 1024, height: 768 });
    await renderToasts({ options: { message: "Task created" }, testID: "show" });
    await fireEvent.press(screen.getByTestId("show"));
    expect(StyleSheet.flatten(screen.getByTestId("toast-host").props.style)).toMatchObject({
      paddingLeft: SIDEBAR_WIDTH + 16,
      paddingBottom: 24,
    });
  });

  it("brings a sticky error back once a passing message over it is gone", async () => {
    await renderToasts(
      { options: { message: "Couldn't save your tasks.", kind: "error", sticky: true }, testID: "error" },
      { options: { message: "Project updated" }, testID: "passing" }
    );
    await fireEvent.press(screen.getByTestId("error"));
    await fireEvent.press(screen.getByTestId("passing"));
    expect(screen.getByText("Project updated")).toBeTruthy();
    expect(screen.queryByText("Couldn't save your tasks.")).toBeNull();

    await act(async () => jest.advanceTimersByTime(TOAST_DURATION_MS));

    expect(screen.getByText("Couldn't save your tasks.")).toBeTruthy();
  });
});
