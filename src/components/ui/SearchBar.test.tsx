import { fireEvent, render, screen } from "@testing-library/react-native";
import { SearchBar } from "./SearchBar";

describe("SearchBar", () => {
  it("reports what the user types", async () => {
    const onChangeText = jest.fn();
    await render(<SearchBar value="" onChangeText={onChangeText} />);
    await fireEvent.changeText(screen.getByTestId("search"), "milk");
    expect(onChangeText).toHaveBeenCalledWith("milk");
  });

  it("outlines its frame in the accent while the search is being typed", async () => {
    await render(<SearchBar value="" onChangeText={jest.fn()} />);
    await fireEvent(screen.getByTestId("search"), "focus");
    expect(screen.getByTestId("search-frame").props.className).toContain("dark:border-accent-dark");
    await fireEvent(screen.getByTestId("search"), "blur");
    expect(screen.getByTestId("search-frame").props.className).toContain("dark:border-border-dark");
  });

  it("hides the clear button while empty", async () => {
    await render(<SearchBar value="" onChangeText={jest.fn()} />);
    expect(screen.queryByTestId("search-clear")).toBeNull();
  });

  it("clears the text with the clear button", async () => {
    const onChangeText = jest.fn();
    await render(<SearchBar value="milk" onChangeText={onChangeText} />);
    await fireEvent.press(screen.getByTestId("search-clear"));
    expect(onChangeText).toHaveBeenCalledWith("");
  });
});
