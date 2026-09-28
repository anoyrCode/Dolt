import { render, screen, fireEvent } from "@testing-library/react-native";
import { useRouter } from "expo-router";
import { AppTabBar } from "./AppTabBar";

jest.mock("expo-router", () => ({
  useRouter: jest.fn(),
}));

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
  beforeEach(() => {
    mockedUseRouter.mockReturnValue({ push: jest.fn() });
  });

  it("maps route names to labelled nav items", async () => {
    await render(<AppTabBar {...buildProps(0, jest.fn())} />);
    expect(screen.getByText("Today")).toBeTruthy();
    expect(screen.getByText("Tasks")).toBeTruthy();
    expect(screen.getByText("Stats")).toBeTruthy();
    expect(screen.getByText("Settings")).toBeTruthy();
  });

  it("navigates using the route name when a tab is pressed", async () => {
    const navigate = jest.fn();
    await render(<AppTabBar {...buildProps(0, navigate)} />);
    fireEvent.press(screen.getByTestId("tab-tasks"));
    expect(navigate).toHaveBeenCalledWith("tasks");
  });

  it("pushes the quick-add route instead of navigating a tab", async () => {
    const push = jest.fn();
    mockedUseRouter.mockReturnValue({ push });
    await render(<AppTabBar {...buildProps(0, jest.fn())} />);
    fireEvent.press(screen.getByTestId("quick-add-button"));
    expect(push).toHaveBeenCalledWith("/quick-add");
  });

  it("forwards the navigator's safe-area insets down to the rendered tab bar", async () => {
    await render(
      <AppTabBar {...buildProps(0, jest.fn(), { top: 44, bottom: 34, left: 0, right: 0 })} />
    );
    const style = screen.getByTestId("phone-tab-bar").props.style;
    const flat = Array.isArray(style) ? Object.assign({}, ...style) : style;
    expect(flat.paddingBottom).toBe(34);
  });
});
