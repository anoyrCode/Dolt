import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { FontsReadyContext, weightFromClassName } from "../../theme/fonts";
import { Text } from "./Text";

function flatStyle(label: string) {
  return StyleSheet.flatten(screen.getByText(label).props.style);
}

describe("Text", () => {
  it("uses Inter at the weight its class names once the fonts are ready", async () => {
    await render(
      <FontsReadyContext.Provider value={true}>
        <Text className="text-3xl font-bold">Bold</Text>
        <Text className="text-base font-semibold">Semibold</Text>
        <Text className="text-sm font-medium">Medium</Text>
        <Text className="text-sm">Regular</Text>
      </FontsReadyContext.Provider>
    );
    expect(flatStyle("Bold").fontFamily).toBe("Inter_700Bold");
    expect(flatStyle("Semibold").fontFamily).toBe("Inter_600SemiBold");
    expect(flatStyle("Medium").fontFamily).toBe("Inter_500Medium");
    expect(flatStyle("Regular").fontFamily).toBe("Inter_400Regular");
    expect(flatStyle("Semibold").fontWeight).toBeUndefined();
  });

  it("falls back to the system font at the same weight while Inter isn't available", async () => {
    await render(<Text className="font-medium">Medium</Text>);
    expect(flatStyle("Medium")).toMatchObject({ fontWeight: "500" });
    expect(flatStyle("Medium").fontFamily).toBeUndefined();
  });

  it("falls back to a 700 system weight for bold while Inter isn't available", async () => {
    await render(<Text className="font-bold">Bold</Text>);
    expect(flatStyle("Bold")).toMatchObject({ fontWeight: "700" });
  });

  it("lets styles passed in win over the defaults", async () => {
    await render(
      <FontsReadyContext.Provider value={true}>
        <Text style={{ color: "#DC2626", fontFamily: "Custom" }}>Styled</Text>
      </FontsReadyContext.Provider>
    );
    expect(flatStyle("Styled")).toMatchObject({ color: "#DC2626", fontFamily: "Custom" });
  });

  it("reads the weight from whole class names only", () => {
    expect(weightFromClassName("text-3xl font-bold")).toBe("bold");
    expect(weightFromClassName("font-semibold text-xs")).toBe("semibold");
    expect(weightFromClassName("text-xs font-medium")).toBe("medium");
    expect(weightFromClassName("text-font-boldish")).toBe("regular");
    expect(weightFromClassName("text-font-mediumish")).toBe("regular");
    expect(weightFromClassName(undefined)).toBe("regular");
  });
});
