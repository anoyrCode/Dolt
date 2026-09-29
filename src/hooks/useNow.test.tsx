import { act, renderHook } from "@testing-library/react-native";
import { AppState } from "react-native";
import { useNow } from "./useNow";

describe("useNow", () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it("moves forward on its own every minute, so the day can roll over while the app is open", async () => {
    jest.useFakeTimers({ now: new Date(2026, 8, 28, 23, 59, 30) });
    const { result } = await renderHook(() => useNow());
    expect(result.current.getDate()).toBe(28);

    await act(async () => {
      jest.advanceTimersByTime(60_000);
    });

    expect(result.current.getDate()).toBe(29);
  });

  it("refreshes when the app comes back to the foreground", async () => {
    jest.useFakeTimers({ now: new Date(2026, 8, 28, 22, 0) });
    const { result } = await renderHook(() => useNow());
    const onChange = (AppState.addEventListener as jest.Mock).mock.calls.at(-1)?.[1];

    jest.setSystemTime(new Date(2026, 8, 29, 8, 0));
    await act(async () => {
      onChange("active");
    });

    expect(result.current.getDate()).toBe(29);
    expect(result.current.getHours()).toBe(8);
  });
});
