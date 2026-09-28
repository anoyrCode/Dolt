import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react-native";
import { Pressable, Text, useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ThemeProvider, useAppTheme } from "./useAppTheme";

jest.mock("react-native/Libraries/Utilities/useColorScheme");

const mockedUseColorScheme = useColorScheme as jest.Mock;

describe("useAppTheme", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    mockedUseColorScheme.mockReturnValue("light");
  });

  it("follows the system scheme when no override is stored", async () => {
    mockedUseColorScheme.mockReturnValue("dark");
    const { result } = await renderHook(() => useAppTheme(), { wrapper: ThemeProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(result.current.colorScheme).toBe("dark");
    expect(result.current.override).toBe("system");
  });

  it("loads a previously saved override and applies it over the system scheme", async () => {
    await AsyncStorage.setItem("theme-override", "dark");
    mockedUseColorScheme.mockReturnValue("light");
    const { result } = await renderHook(() => useAppTheme(), { wrapper: ThemeProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));
    expect(result.current.colorScheme).toBe("dark");
    expect(result.current.override).toBe("dark");
  });

  it("persists a manual override so it survives the next app launch", async () => {
    const { result } = await renderHook(() => useAppTheme(), { wrapper: ThemeProvider });
    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    await act(async () => {
      await result.current.setOverride("dark");
    });

    expect(result.current.colorScheme).toBe("dark");
    expect(await AsyncStorage.getItem("theme-override")).toBe("dark");
  });

  it("throws when used outside a ThemeProvider", async () => {
    // Suppress the expected React error boundary console noise for this one case.
    const spy = jest.spyOn(console, "error").mockImplementation(() => {});
    await expect(renderHook(() => useAppTheme())).rejects.toThrow(
      "useAppTheme must be used within a ThemeProvider"
    );
    spy.mockRestore();
  });

  it("shares one override across every consumer mounted under the same provider", async () => {
    function ConsumerA() {
      const theme = useAppTheme();
      return (
        <Pressable testID="set-dark" onPress={() => theme.setOverride("dark")}>
          <Text testID="a">{theme.colorScheme}</Text>
        </Pressable>
      );
    }
    function ConsumerB() {
      const theme = useAppTheme();
      return <Text testID="b">{theme.colorScheme}</Text>;
    }
    function App() {
      return (
        <ThemeProvider>
          <ConsumerA />
          <ConsumerB />
        </ThemeProvider>
      );
    }

    await render(<App />);
    await waitFor(() => expect(screen.getByTestId("a").props.children).toBe("light"));
    expect(screen.getByTestId("b").props.children).toBe("light");

    await act(async () => {
      fireEvent.press(screen.getByTestId("set-dark"));
    });

    await waitFor(() => expect(screen.getByTestId("b").props.children).toBe("dark"));
  });
});
