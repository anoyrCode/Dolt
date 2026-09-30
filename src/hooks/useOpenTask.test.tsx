import { renderHook } from "@testing-library/react-native";
import { useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { useOpenTask } from "./useOpenTask";

jest.mock("expo-router", () => ({ useRouter: jest.fn() }));
jest.mock("react-native/Libraries/Utilities/useWindowDimensions");

const mockedUseWindowDimensions = useWindowDimensions as jest.Mock;
const push = jest.fn();
const navigate = jest.fn();

describe("useOpenTask", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({ push, navigate });
  });

  it("opens the editor modal on phones", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    const { result } = await renderHook(() => useOpenTask());
    result.current("t1");
    expect(push).toHaveBeenCalledWith("/task/t1");
  });

  it("keeps the modal on a tablet too narrow for two panes", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 900, height: 1200 });
    const { result } = await renderHook(() => useOpenTask());
    result.current("t1");
    expect(push).toHaveBeenCalledWith("/task/t1");
  });

  it("opens the Tasks tab with the task in its pane on a wide tablet", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 1200, height: 800 });
    const { result } = await renderHook(() => useOpenTask());
    result.current("t1");
    expect(navigate).toHaveBeenCalledWith({ pathname: "/tasks", params: { task: "t1", at: expect.any(String) } });
    expect(push).not.toHaveBeenCalled();
  });

  it("ignores a second tap within 600ms, so a double tap opens one editor", async () => {
    mockedUseWindowDimensions.mockReturnValue({ width: 400, height: 900 });
    const clock = jest.spyOn(Date, "now");
    try {
      const { result } = await renderHook(() => useOpenTask());
      clock.mockReturnValue(10_000);
      result.current("t1");
      clock.mockReturnValue(10_300);
      result.current("t1");
      clock.mockReturnValue(10_700);
      result.current("t2");
      expect(push.mock.calls).toEqual([["/task/t1"], ["/task/t2"]]);
    } finally {
      clock.mockRestore();
    }
  });
});
