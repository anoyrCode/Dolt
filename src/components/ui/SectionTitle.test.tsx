import { StyleSheet } from "react-native";
import { render, screen } from "@testing-library/react-native";
import { SectionTitle } from "./SectionTitle";

describe("SectionTitle", () => {
  it("is a semibold header in sentence case", async () => {
    await render(<SectionTitle className="mt-6">Appearance</SectionTitle>);
    const title = screen.getByRole("header", { name: "Appearance" });
    expect(StyleSheet.flatten(title.props.style)).toMatchObject({ fontWeight: "600" });
    expect(title.props.className).not.toContain("uppercase");
    expect(title.props.className).toContain("mt-6");
  });
});
