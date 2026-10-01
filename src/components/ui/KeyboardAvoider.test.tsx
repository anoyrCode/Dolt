import { Text } from "react-native";
import { render, screen, within } from "@testing-library/react-native";
import { defaultProjects } from "../../data/seedData";
import { ProjectForm } from "../projects/ProjectForm";
import { TaskForm } from "../tasks/TaskForm";
import { KeyboardAvoider } from "./KeyboardAvoider";

// The keyboard itself can't run in Jest: the stand-ins below expose the offset
// the view is given, and report the form's top edge at 120pt on screen.
jest.mock("react-native/Libraries/Components/Keyboard/KeyboardAvoidingView", () =>
  require("../../test-utils/MockKeyboardAvoidingView")
);
jest.mock("../../hooks/useWindowTop", () => ({
  useWindowTop: () => ({ ref: { current: null }, top: 120, onLayout: () => {} }),
}));

function avoidingView() {
  return screen.getByTestId("keyboard-avoiding-view");
}

describe("KeyboardAvoider", () => {
  it("offsets the keyboard by where the view really sits on screen", async () => {
    await render(
      <KeyboardAvoider>
        <Text>Form</Text>
      </KeyboardAvoider>
    );
    expect(avoidingView().props.keyboardVerticalOffset).toBe(120);
    expect(within(avoidingView()).getByText("Form")).toBeTruthy();
  });

  it("is what the task form uses, so a header or the tablet pane above it is accounted for", async () => {
    await render(<TaskForm projects={defaultProjects} submitLabel="Save" onSubmit={jest.fn()} />);
    expect(avoidingView().props.keyboardVerticalOffset).toBe(120);
    expect(within(avoidingView()).getByTestId("task-submit")).toBeTruthy();
  });

  it("is what the project form uses", async () => {
    await render(
      <ProjectForm
        projects={defaultProjects}
        initialValues={{ name: "", icon: "Folder", color: "#14B8A6" }}
        submitLabel="Create Project"
        onSubmit={jest.fn()}
      />
    );
    expect(avoidingView().props.keyboardVerticalOffset).toBe(120);
  });
});
