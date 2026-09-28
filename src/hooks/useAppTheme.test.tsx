import { act, renderHook, waitFor } from "@testing-library/react-native";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useAppTheme } from "./useAppTheme";

jest.mock("react-native/Libraries/Utilities/useColorScheme");

const mockedUseColorScheme = useColorScheme as jest.Mock;

describe("useAppTheme", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    mockedUseColorScheme.mockReturnValue("light");
  });

  it("follows the system scheme when no override is stored", async () => {
    mockedUseColorScheme.mockReturnValue("dark");
    const { result } = await renderHook(() => useAppTheme());
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(result.current.colorScheme).toBe("dark");
    expect(result.current.override).toBe("system");
  });

  it("loads a previously saved override and applies it over the system scheme", async () => {
    await AsyncStorage.setItem("theme-override", "dark");
    mockedUseColorScheme.mockReturnValue("light");
    const { result } = await renderHook(() => useAppTheme());
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(result.current.colorScheme).toBe("dark");
    expect(result.current.override).toBe("dark");
  });

  it("persists a manual override so it survives the next app launch", async () => {
    const { result } = await renderHook(() => useAppTheme());
    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    await act(async () => {
      await result.current.setOverride("dark");
    });

    expect(result.current.colorScheme).toBe("dark");
    expect(await AsyncStorage.getItem("theme-override")).toBe("dark");
  });

  it("falls back to the system scheme on first launch when no key is stored yet", async () => {
    mockedUseColorScheme.mockReturnValue("dark");
    const { result } = await renderHook(() => useAppTheme());
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(result.current.colorScheme).toBe("dark");
    expect(result.current.override).toBe("system");
  });
});
