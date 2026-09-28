import { render, screen, fireEvent } from "@testing-library/react-native";
import { useWindowDimensions } from "react-native";
import { Home } from "lucide-react-native";
import { AppShell } from "./AppShell";
import type { NavItem } from "./types";

jest.mock("react-native/Libraries/Utilities/useWindowDimensions");

const mockedUseWindowDimensions = useWindowDimensions as jest.Mock;

const items: NavItem[] = [
  { key: "index", label: "Today", icon: Home },
  { key: "tasks", label: "Tasks", icon: Home },
  { key: "stats", label: "Stats", icon: Home },
  { key: "settings", label: "Settings", icon: Home },
];

describe("AppShell", () => {
  it("renders the phone tab bar below the tablet breakpoint", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    await render(<AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={jest.fn()} />);
    expect(screen.getByTestId("phone-tab-bar")).toBeTruthy();
    expect(screen.queryByTestId("tablet-sidebar")).toBeNull();
  });

  it("renders the tablet sidebar at/above the tablet breakpoint", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200 });
    await render(<AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={jest.fn()} />);
    expect(screen.getByTestId("tablet-sidebar")).toBeTruthy();
    expect(screen.queryByTestId("phone-tab-bar")).toBeNull();
  });

  it("calls onNavigate with the pressed item's key", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    const onNavigate = jest.fn();
    await render(<AppShell items={items} activeKey="index" onNavigate={onNavigate} onQuickAdd={jest.fn()} />);
    fireEvent.press(screen.getByTestId("tab-tasks"));
    expect(onNavigate).toHaveBeenCalledWith("tasks");
  });

  it("calls onQuickAdd when the quick add button is pressed", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    const onQuickAdd = jest.fn();
    await render(<AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={onQuickAdd} />);
    fireEvent.press(screen.getByTestId("quick-add-button"));
    expect(onQuickAdd).toHaveBeenCalled();
  });
});
