import { render } from "@testing-library/react-native";
import { useWindowDimensions } from "react-native";
import { useColorScheme as useNativeWindColorScheme } from "nativewind";
import type { LucideProps } from "lucide-react-native";
import { colors } from "../../theme/colors";
import { AppShell } from "./AppShell";
import type { NavItem } from "./types";

jest.mock("react-native/Libraries/Utilities/useWindowDimensions");
jest.mock("nativewind", () => ({
  useColorScheme: jest.fn(),
}));

const mockedUseWindowDimensions = useWindowDimensions as jest.Mock;
const mockedUseNativeWindColorScheme = useNativeWindColorScheme as jest.Mock;

const seenColors: string[] = [];

function SpyIcon(props: LucideProps) {
  if (typeof props.color === "string") seenColors.push(props.color);
  return null;
}

const items: NavItem[] = [
  { key: "index", label: "Today", icon: SpyIcon },
  { key: "tasks", label: "Tasks", icon: SpyIcon },
  { key: "stats", label: "Stats", icon: SpyIcon },
  { key: "settings", label: "Settings", icon: SpyIcon },
];

const zeroInsets = { top: 0, bottom: 0, left: 0, right: 0 };

describe("AppShell dark mode icon colors", () => {
  beforeEach(() => {
    seenColors.length = 0;
  });

  it("uses the dark-mode accent for the phone tab bar's active icon in dark mode", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    mockedUseNativeWindColorScheme.mockReturnValue({ colorScheme: "dark" });

    await render(
      <AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={jest.fn()} insets={zeroInsets} />
    );

    expect(seenColors).toContain(colors.dark.accent);
    expect(seenColors).not.toContain(colors.light.accent);
  });

  it("uses the light-mode active tint for the tablet sidebar's active icon in light mode", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200 });
    mockedUseNativeWindColorScheme.mockReturnValue({ colorScheme: "light" });

    await render(
      <AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={jest.fn()} insets={zeroInsets} />
    );

    expect(seenColors).toContain(colors.light.accentSoftFg);
    expect(seenColors).not.toContain(colors.dark.accentSoftFg);
  });

  it("uses the dark-mode active tint for the tablet sidebar's active icon in dark mode", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200 });
    mockedUseNativeWindColorScheme.mockReturnValue({ colorScheme: "dark" });

    await render(
      <AppShell items={items} activeKey="index" onNavigate={jest.fn()} onQuickAdd={jest.fn()} insets={zeroInsets} />
    );

    expect(seenColors).toContain(colors.dark.accentSoftFg);
    expect(seenColors).not.toContain(colors.light.accentSoftFg);
  });
});
