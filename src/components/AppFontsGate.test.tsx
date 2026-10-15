import { Text } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { useFonts } from "@expo-google-fonts/inter";
import { useFontsReady } from "../theme/fonts";
import { AppFontsGate } from "./AppFontsGate";

jest.mock("@expo-google-fonts/inter", () => ({
  useFonts: jest.fn(),
  Inter_400Regular: "inter-400.ttf",
  Inter_500Medium: "inter-500.ttf",
  Inter_600SemiBold: "inter-600.ttf",
  Inter_700Bold: "inter-700.ttf",
}));

const mockedUseFonts = useFonts as jest.Mock;

function FontProbe() {
  return <Text>{useFontsReady() ? "Inter" : "System font"}</Text>;
}

async function renderGate() {
  await render(
    <AppFontsGate>
      <FontProbe />
    </AppFontsGate>
  );
}

describe("AppFontsGate", () => {
  it("loads the four Inter weights under the names the app uses", async () => {
    mockedUseFonts.mockReturnValue([false, null]);
    await renderGate();
    expect(mockedUseFonts).toHaveBeenCalledWith({
      Inter_400Regular: "inter-400.ttf",
      Inter_500Medium: "inter-500.ttf",
      Inter_600SemiBold: "inter-600.ttf",
      Inter_700Bold: "inter-700.ttf",
    });
  });

  it("holds the app back until the fonts have loaded", async () => {
    mockedUseFonts.mockReturnValue([false, null]);
    await renderGate();
    expect(screen.queryByText("Inter")).toBeNull();
    expect(screen.queryByText("System font")).toBeNull();
  });

  it("renders the app on Inter once loaded", async () => {
    mockedUseFonts.mockReturnValue([true, null]);
    await renderGate();
    expect(screen.getByText("Inter")).toBeTruthy();
  });

  it("starts on the system font instead of staying blank if loading fails", async () => {
    mockedUseFonts.mockReturnValue([false, new Error("font missing")]);
    await renderGate();
    expect(screen.getByText("System font")).toBeTruthy();
  });
});
