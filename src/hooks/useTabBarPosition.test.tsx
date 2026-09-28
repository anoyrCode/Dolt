import { renderHook } from "@testing-library/react-native";
import { useWindowDimensions } from "react-native";
import { useTabBarPosition } from "./useTabBarPosition";

jest.mock("react-native/Libraries/Utilities/useWindowDimensions");

const mockedUseWindowDimensions = useWindowDimensions as jest.Mock;

describe("useTabBarPosition", () => {
  it("positions the tab bar at the bottom on phone", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    const { result } = await renderHook(() => useTabBarPosition());
    expect(result.current).toBe("bottom");
  });

  it("positions the tab bar on the left on tablet", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200 });
    const { result } = await renderHook(() => useTabBarPosition());
    expect(result.current).toBe("left");
  });
});
