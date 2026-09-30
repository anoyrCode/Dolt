import { Text } from "react-native";
import Animated, { FadeIn, FadeOut, useReducedMotion } from "react-native-reanimated";
import { render, renderHook, screen } from "@testing-library/react-native";

describe("test environment", () => {
  it("runs in a fixed time zone east of UTC, so local-midnight tests cross the UTC date line", () => {
    expect(Intl.DateTimeFormat().resolvedOptions().timeZone).toBe("Asia/Jakarta");
    expect(new Date(2026, 8, 28, 0, 30).toISOString()).toBe("2026-09-27T17:30:00.000Z");
  });

  it("renders Reanimated views, keeping their layout animations as props", async () => {
    await render(
      <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} testID="animated">
        <Text>Animated content</Text>
      </Animated.View>
    );
    expect(screen.getByText("Animated content")).toBeTruthy();
    expect(screen.getByTestId("animated").props.entering).toBeDefined();
  });

  it("reports reduced motion as off", async () => {
    const { result } = await renderHook(() => useReducedMotion());
    expect(result.current).toBe(false);
  });
});
