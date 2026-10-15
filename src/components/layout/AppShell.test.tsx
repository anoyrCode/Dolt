import { render, screen, fireEvent } from "@testing-library/react-native";
import { StyleSheet, useWindowDimensions } from "react-native";
import { Home } from "lucide-react-native";
import { AppShell } from "./AppShell";
import type { NavItem, SidebarProject } from "./types";

jest.mock("react-native/Libraries/Utilities/useWindowDimensions");

const mockedUseWindowDimensions = useWindowDimensions as jest.Mock;

const items: NavItem[] = [
  { key: "index", label: "Today", icon: Home },
  { key: "tasks", label: "Tasks", icon: Home },
  { key: "stats", label: "Stats", icon: Home },
  { key: "settings", label: "Settings", icon: Home },
];

const zeroInsets = { top: 0, bottom: 0, left: 0, right: 0 };

const sidebarProjects: SidebarProject[] = [
  { id: "coding", name: "Coding", color: "#3B82F6", icon: Home, openCount: 2 },
  { id: "kuliah", name: "Kuliah", color: "#A855F7", icon: Home, openCount: 1 },
];

describe("AppShell", () => {
  it("renders the phone tab bar below the tablet breakpoint", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    await render(
      <AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={jest.fn()} insets={zeroInsets} />
    );
    expect(screen.getByTestId("phone-tab-bar")).toBeTruthy();
    expect(screen.queryByTestId("tablet-sidebar")).toBeNull();
  });

  it("raises the phone's add button into a 52pt circle with a faint shadow", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    await render(
      <AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={jest.fn()} insets={zeroInsets} />
    );
    const style = StyleSheet.flatten(screen.getByTestId("quick-add-button").props.style);
    expect(style).toMatchObject({ shadowOpacity: 0.15, shadowRadius: 8 });
    expect(StyleSheet.flatten(screen.getByText("Today").props.style)).toMatchObject({ fontWeight: "500" });
  });

  it("keeps the phone tab bar's bottom padding on devices without a bottom inset", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    const { rerender } = await render(
      <AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={jest.fn()} insets={zeroInsets} />
    );
    expect(StyleSheet.flatten(screen.getByTestId("phone-tab-bar").props.style).paddingBottom).toBe(8);
    await rerender(
      <AppShell
        items={items}
        activeKey="index"
        onNavigate={jest.fn()}
        onQuickAdd={jest.fn()}
        insets={{ ...zeroInsets, bottom: 34 }}
      />
    );
    expect(StyleSheet.flatten(screen.getByTestId("phone-tab-bar").props.style).paddingBottom).toBe(34);
  });

  it("puts the Taskra mark at the top of the tablet sidebar only", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200 });
    const { rerender } = await render(
      <AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={jest.fn()} insets={zeroInsets} />
    );
    expect(screen.getByTestId("brand-mark")).toBeTruthy();
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    await rerender(<AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={jest.fn()} insets={zeroInsets} />);
    expect(screen.queryByTestId("brand-mark")).toBeNull();
  });

  it("renders the tablet sidebar at/above the tablet breakpoint", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200 });
    await render(
      <AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={jest.fn()} insets={zeroInsets} />
    );
    expect(screen.getByTestId("tablet-sidebar")).toBeTruthy();
    expect(screen.queryByTestId("phone-tab-bar")).toBeNull();
  });

  it("swaps the phone tab bar for the tablet sidebar when the window is resized while mounted (e.g. rotation, split-view)", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    const { rerender } = await render(
      <AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={jest.fn()} insets={zeroInsets} />
    );
    expect(screen.getByTestId("phone-tab-bar")).toBeTruthy();

    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200 });
    await rerender(
      <AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={jest.fn()} insets={zeroInsets} />
    );

    expect(screen.getByTestId("tablet-sidebar")).toBeTruthy();
    expect(screen.queryByTestId("phone-tab-bar")).toBeNull();
  });

  it("calls onNavigate with the pressed item's key", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    const onNavigate = jest.fn();
    await render(
      <AppShell items={items} activeKey="index" onNavigate={onNavigate} onQuickAdd={jest.fn()} insets={zeroInsets} />
    );
    fireEvent.press(screen.getByTestId("tab-tasks"));
    expect(onNavigate).toHaveBeenCalledWith("tasks");
  });

  it("calls onQuickAdd when the quick add button is pressed", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    const onQuickAdd = jest.fn();
    await render(
      <AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={onQuickAdd} insets={zeroInsets} />
    );
    fireEvent.press(screen.getByTestId("quick-add-button"));
    expect(onQuickAdd).toHaveBeenCalled();
  });

  it("pads the phone tab bar for the bottom safe area (home indicator / gesture bar)", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    await render(
      <AppShell
        items={items}
        activeKey="index"
        onNavigate={jest.fn()}
        onQuickAdd={jest.fn()}
        insets={{ top: 44, bottom: 34, left: 0, right: 0 }}
      />
    );
    const style = screen.getByTestId("phone-tab-bar").props.style;
    const flat = Array.isArray(style) ? Object.assign({}, ...style) : style;
    expect(flat.paddingBottom).toBe(34);
  });

  it("pads the tablet sidebar for the top safe area (status bar / notch)", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200 });
    await render(
      <AppShell
        items={items}
        activeKey="index"
        onNavigate={jest.fn()}
        onQuickAdd={jest.fn()}
        insets={{ top: 44, bottom: 0, left: 0, right: 0 }}
      />
    );
    const style = screen.getByTestId("tablet-sidebar").props.style;
    const flat = Array.isArray(style) ? Object.assign({}, ...style) : style;
    expect(flat.paddingTop).toBe(44);
  });

  it("lists projects with their open-task counts in the tablet sidebar and opens one when tapped", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200 });
    const onOpenProject = jest.fn();
    await render(
      <AppShell
        items={items}
        activeKey="index"
        onNavigate={jest.fn()}
        onQuickAdd={jest.fn()}
        insets={zeroInsets}
        projects={sidebarProjects}
        onOpenProject={onOpenProject}
      />
    );
    expect(screen.getByText("Projects")).toBeTruthy();
    expect(screen.getByTestId("sidebar-project-coding").props.accessibilityLabel).toBe("Coding, 2 open tasks");
    expect(screen.getByTestId("sidebar-project-kuliah").props.accessibilityLabel).toBe("Kuliah, 1 open task");

    await fireEvent.press(screen.getByTestId("sidebar-project-kuliah"));

    expect(onOpenProject).toHaveBeenCalledWith("kuliah");
  });

  it("keeps the project list out of the phone tab bar", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    await render(
      <AppShell
        items={items}
        activeKey="index"
        onNavigate={jest.fn()}
        onQuickAdd={jest.fn()}
        insets={zeroInsets}
        projects={sidebarProjects}
        onOpenProject={jest.fn()}
      />
    );
    expect(screen.queryByTestId("sidebar-project-coding")).toBeNull();
  });

  it("keeps tab labels on one line, shrinking them with large system text", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 320, height: 640 });
    await render(
      <AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={jest.fn()} insets={zeroInsets} />
    );
    expect(screen.getByText("Settings").props).toMatchObject({ numberOfLines: 1, adjustsFontSizeToFit: true });
  });
});
