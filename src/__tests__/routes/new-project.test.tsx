import { fireEvent, screen, waitFor } from "@testing-library/react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import NewProjectScreen from "../../../app/project/new";
import type { Project } from "../../types/project";
import { renderWithProviders } from "../../test-utils/renderWithProviders";

jest.mock("expo-router", () => ({ useRouter: jest.fn() }));

const mockBack = jest.fn();

async function readProjects(): Promise<Project[]> {
  return JSON.parse((await AsyncStorage.getItem("projects")) as string);
}

describe("New project screen", () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ back: mockBack, push: jest.fn() });
  });

  it("confirms with a 'Project created' toast", async () => {
    await renderWithProviders(<NewProjectScreen />);
    await fireEvent.changeText(await screen.findByTestId("project-name-input"), "Groceries");
    await fireEvent.press(screen.getByTestId("project-submit"));
    expect(screen.getByText("Project created")).toBeTruthy();
  });

  it("creates a project with the Folder icon and the first unused color, then closes", async () => {
    await renderWithProviders(<NewProjectScreen />);

    await fireEvent.changeText(await screen.findByTestId("project-name-input"), "Groceries");
    await fireEvent.press(screen.getByTestId("project-submit"));

    expect(mockBack).toHaveBeenCalled();
    await waitFor(async () => {
      const stored = await readProjects();
      expect(stored).toHaveLength(5);
      expect(stored[4]).toMatchObject({ name: "Groceries", icon: "Folder", color: "#14B8A6" });
    });
  });

  it("stays open when the name is already taken", async () => {
    await renderWithProviders(<NewProjectScreen />);

    await fireEvent.changeText(await screen.findByTestId("project-name-input"), "coding");
    await fireEvent.press(screen.getByTestId("project-submit"));

    expect(screen.getByText("A project with that name already exists")).toBeTruthy();
    expect(mockBack).not.toHaveBeenCalled();
  });
});
