import type { ReactNode } from "react";
import { Text } from "react-native";
import { fireEvent, render, screen, within } from "@testing-library/react-native";
import { defaultProjects } from "../../data/seedData";
import { ProjectForm, type ProjectFormValues } from "./ProjectForm";

const blank: ProjectFormValues = { name: "", icon: "Folder", color: "#14B8A6" };
const coding: ProjectFormValues = { name: "Coding", icon: "Code2", color: "#3B82F6" };

async function renderNew() {
  const onSubmit = jest.fn();
  await render(<ProjectForm projects={defaultProjects} initialValues={blank} submitLabel="Create Project" onSubmit={onSubmit} />);
  return onSubmit;
}

async function renderEditingCoding(footer?: ReactNode) {
  const onSubmit = jest.fn();
  await render(
    <ProjectForm
      projects={defaultProjects}
      initialValues={coding}
      editingId="coding"
      submitLabel="Save"
      onSubmit={onSubmit}
      footer={footer}
    />
  );
  return onSubmit;
}

async function typeName(text: string) {
  await fireEvent.changeText(screen.getByTestId("project-name-input"), text);
}

async function submit() {
  await fireEvent.press(screen.getByTestId("project-submit"));
}

describe("ProjectForm", () => {
  it("refuses to save without a name and says why", async () => {
    const onSubmit = await renderNew();
    await submit();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Name is required")).toBeTruthy();
  });

  it("rejects another project's name, ignoring case and spaces", async () => {
    const onSubmit = await renderNew();
    await typeName("  kuliah ");
    await submit();
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("A project with that name already exists")).toBeTruthy();
  });

  it("clears the name error as soon as the user types", async () => {
    await renderNew();
    await submit();
    await typeName("G");
    expect(screen.queryByText("Name is required")).toBeNull();
  });

  it("saves the trimmed name with the chosen icon and color", async () => {
    const onSubmit = await renderNew();
    await typeName("  Groceries ");
    await fireEvent.press(screen.getByTestId("icon-option-ShoppingCart"));
    await fireEvent.press(screen.getByTestId("color-option-pink"));
    await submit();
    expect(onSubmit).toHaveBeenCalledWith({ name: "Groceries", icon: "ShoppingCart", color: "#EC4899" });
  });

  it("previews the project as it will look", async () => {
    await renderNew();
    await typeName("Gym");
    await fireEvent.press(screen.getByTestId("icon-option-Dumbbell"));
    await fireEvent.press(screen.getByTestId("color-option-indigo"));

    expect(within(screen.getByTestId("project-preview")).getByText("Gym")).toBeTruthy();
    const icon = screen.getByTestId("project-preview-icon", { includeHiddenElements: true });
    expect(icon.props.className).toContain("lucide-dumbbell");
    expect(icon.props.stroke).toBe("#6366F1");
  });

  it("keeps Save disabled while an existing project is unchanged", async () => {
    const onSubmit = await renderEditingCoding();
    expect(screen.getByTestId("project-submit").props.accessibilityState).toMatchObject({ disabled: true });
    await submit();
    expect(onSubmit).not.toHaveBeenCalled();

    await fireEvent.press(screen.getByTestId("color-option-purple"));

    expect(screen.getByTestId("project-submit").props.accessibilityState).toMatchObject({ disabled: false });
    await submit();
    expect(onSubmit).toHaveBeenCalledWith({ name: "Coding", icon: "Code2", color: "#A855F7" });
  });

  it("lets a project keep its own name in a different case", async () => {
    const onSubmit = await renderEditingCoding();
    await typeName("CODING");
    await submit();
    expect(onSubmit).toHaveBeenCalledWith({ name: "CODING", icon: "Code2", color: "#3B82F6" });
  });

  it("saves only once when Save is tapped twice quickly", async () => {
    const onSubmit = await renderNew();
    await typeName("Groceries");
    await submit();
    await submit();
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it("renders a footer below the save button", async () => {
    await renderEditingCoding(<Text>Footer content</Text>);
    expect(screen.getByText("Footer content")).toBeTruthy();
  });

  it("saves when Return is pressed in the name", async () => {
    const onSubmit = await renderNew();
    await typeName("Groceries");
    await fireEvent(screen.getByTestId("project-name-input"), "submitEditing");
    expect(onSubmit).toHaveBeenCalledWith({ name: "Groceries", icon: "Folder", color: "#14B8A6" });
  });
});
