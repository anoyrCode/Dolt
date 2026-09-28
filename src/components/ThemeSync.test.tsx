import { render } from "@testing-library/react-native";
import { useColorScheme as useNativeWindColorScheme } from "nativewind";
import { useAppTheme } from "../hooks/useAppTheme";
import { ThemeSync } from "./ThemeSync";

jest.mock("nativewind", () => ({
  useColorScheme: jest.fn(),
}));

jest.mock("../hooks/useAppTheme", () => ({
  useAppTheme: jest.fn(),
}));

const mockedUseNativeWindColorScheme = useNativeWindColorScheme as jest.Mock;
const mockedUseAppTheme = useAppTheme as jest.Mock;

describe("ThemeSync", () => {
  it("does nothing until the stored override has finished loading", async () => {
    const setColorScheme = jest.fn();
    mockedUseNativeWindColorScheme.mockReturnValue({ setColorScheme });
    mockedUseAppTheme.mockReturnValue({
      override: "dark",
      colorScheme: "dark",
      isLoaded: false,
      setOverride: jest.fn(),
    });

    await render(<ThemeSync />);

    expect(setColorScheme).not.toHaveBeenCalled();
  });

  it("syncs the override (not the resolved color scheme) once loaded, so NativeWind keeps following the system when override is 'system'", async () => {
    const setColorScheme = jest.fn();
    mockedUseNativeWindColorScheme.mockReturnValue({ setColorScheme });
    mockedUseAppTheme.mockReturnValue({
      override: "system",
      colorScheme: "dark",
      isLoaded: true,
      setOverride: jest.fn(),
    });

    await render(<ThemeSync />);

    expect(setColorScheme).toHaveBeenCalledWith("system");
    expect(setColorScheme).not.toHaveBeenCalledWith("dark");
  });

  it("syncs an explicit manual override once loaded", async () => {
    const setColorScheme = jest.fn();
    mockedUseNativeWindColorScheme.mockReturnValue({ setColorScheme });
    mockedUseAppTheme.mockReturnValue({
      override: "dark",
      colorScheme: "dark",
      isLoaded: true,
      setOverride: jest.fn(),
    });

    await render(<ThemeSync />);

    expect(setColorScheme).toHaveBeenCalledWith("dark");
  });
});
