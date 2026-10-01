import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import { useWindowDimensions } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { renderWithProviders } from "../../test-utils/renderWithProviders";
import { useRouter } from "expo-router";
import { AppTabBar } from "./AppTabBar";

jest.mock("expo-router", () => ({
  useRouter: jest.fn(),
}));
jest.mock("react-native/Libraries/Utilities/useWindowDimensions");

const mockedUseWindowDimensions = useWindowDimensions as jest.Mock;

const mockedUseRouter = useRouter as jest.Mock;

function buildProps(
  activeIndex: number,
  navigate: jest.Mock,
  insets = { top: 0, bottom: 0, left: 0, right: 0 }
) {
  const routes = [
    { key: "index", name: "index" },
    { key: "tasks", name: "tasks" },
    { key: "stats", name: "stats" },
    { key: "settings", name: "settings" },
  ];
  return {
    state: { routes, index: activeIndex } as any,
    navigation: { navigate } as any,
    descriptors: {} as any,
    insets: insets as any,
  };
}

describe("AppTabBar", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    mockedUseRouter.mockReturnValue({ push: jest.fn() });
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
  });

  it("maps route names to labelled nav items", async () => {
    await renderWithProviders(<AppTabBar {...buildProps(0, jest.fn())} />);
    expect(screen.getByText("Today")).toBeTruthy();
    expect(screen.getByText("Tasks")).toBeTruthy();
    expect(screen.getByText("Stats")).toBeTruthy();
    expect(screen.getByText("Settings")).toBeTruthy();
  });

  it("navigates using the route name when a tab is pressed", async () => {
    const navigate = jest.fn();
    await renderWithProviders(<AppTabBar {...buildProps(0, navigate)} />);
    fireEvent.press(screen.getByTestId("tab-tasks"));
    expect(navigate).toHaveBeenCalledWith("tasks");
  });

  it("pushes the quick-add route instead of navigating a tab", async () => {
    const push = jest.fn();
    mockedUseRouter.mockReturnValue({ push });
    await renderWithProviders(<AppTabBar {...buildProps(0, jest.fn())} />);
    fireEvent.press(screen.getByTestId("quick-add-button"));
    expect(push).toHaveBeenCalledWith("/quick-add");
  });

  it("opens Quick Add once for a double tap", async () => {
    const push = jest.fn();
    mockedUseRouter.mockReturnValue({ push });
    await renderWithProviders(<AppTabBar {...buildProps(0, jest.fn())} />);
    await fireEvent.press(screen.getByTestId("quick-add-button"));
    await fireEvent.press(screen.getByTestId("quick-add-button"));
    expect(push).toHaveBeenCalledTimes(1);
  });

  it("forwards the navigator's safe-area insets down to the rendered tab bar", async () => {
    await renderWithProviders(
      <AppTabBar {...buildProps(0, jest.fn(), { top: 44, bottom: 34, left: 0, right: 0 })} />
    );
    const style = screen.getByTestId("phone-tab-bar").props.style;
    const flat = Array.isArray(style) ? Object.assign({}, ...style) : style;
    expect(flat.paddingBottom).toBe(34);
  });

  it("lists projects in the tablet sidebar and opens the Tasks tab filtered to the tapped one", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200 });
    await AsyncStorage.setItem(
      "tasks",
      JSON.stringify([
        {
          id: "t1",
          title: "Fix bug",
          completed: false,
          priority: "medium",
          projectId: "coding",
          createdAt: "2026-09-20T01:00:00.000Z",
          completedAt: null,
        },
      ])
    );
    const navigate = jest.fn();
    await renderWithProviders(<AppTabBar {...buildProps(0, navigate)} />);

    await waitFor(() =>
      expect(screen.getByTestId("sidebar-project-coding").props.accessibilityLabel).toBe("Coding, 1 open task")
    );
    await fireEvent.press(screen.getByTestId("sidebar-project-coding"));

    expect(navigate).toHaveBeenCalledWith("tasks", { project: "coding", at: expect.any(String) });
  });

  it("shows project counts in the sidebar only once tasks have loaded", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200 });
    const getItem = AsyncStorage.getItem as jest.Mock;
    const original = getItem.getMockImplementation()!;
    getItem.mockImplementation((key: string) => (key === "tasks" ? new Promise(() => {}) : original(key)));
    try {
      await renderWithProviders(<AppTabBar {...buildProps(0, jest.fn())} />);
      const coding = await screen.findByTestId("sidebar-project-coding");
      expect(coding.props.accessibilityLabel).toBe("Coding");
    } finally {
      getItem.mockImplementation(original);
    }
  });
});
