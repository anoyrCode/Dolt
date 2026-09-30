import { renderHook } from "@testing-library/react-native";
import { useWindowDimensions } from "react-native";
import { useBreakpoint, TABLET_BREAKPOINT } from "./useBreakpoint";

jest.mock("react-native/Libraries/Utilities/useWindowDimensions");

const mockedUseWindowDimensions = useWindowDimensions as jest.Mock;

describe("useBreakpoint", () => {
  it("reports phone below the breakpoint", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 500, height: 900 });
    const { result } = await renderHook(() => useBreakpoint());
    expect(result.current.isTablet).toBe(false);
  });

  it("reports phone one pixel below the breakpoint", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: TABLET_BREAKPOINT - 1, height: 1024 });
    const { result } = await renderHook(() => useBreakpoint());
    expect(result.current.isTablet).toBe(false);
  });

  it("reports tablet exactly at the breakpoint", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: TABLET_BREAKPOINT, height: 1024 });
    const { result } = await renderHook(() => useBreakpoint());
    expect(result.current.isTablet).toBe(true);
  });

  it("reports tablet above the breakpoint", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 1024, height: 768 });
    const { result } = await renderHook(() => useBreakpoint());
    expect(result.current.isTablet).toBe(true);
  });

  it("switches class when dimensions change at runtime (e.g. rotation)", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    const { result, rerender } = await renderHook(() => useBreakpoint());
    expect(result.current.isTablet).toBe(false);

    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 400 });
    await rerender({});
    expect(result.current.isTablet).toBe(true);
  });

  it("reports two-pane from 1000pt wide", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 999, height: 800 });
    const narrow = await renderHook(() => useBreakpoint());
    expect(narrow.result.current.isTwoPane).toBe(false);

    mockedUseWindowDimensions.mockReturnValue({ width: 1000, height: 800 });
    const wide = await renderHook(() => useBreakpoint());
    expect(wide.result.current.isTwoPane).toBe(true);
  });
});
