jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock")
);

jest.mock("react-native-safe-area-context", () =>
  require("react-native-safe-area-context/jest/mock").default
);

// Reanimated needs the native worklets runtime. Both libraries ship Jest mocks
// that render animated components as plain views (animations become props).
jest.mock("react-native-worklets", () => require("react-native-worklets/lib/module/mock"));
jest.mock("react-native-reanimated", () => {
  const Reanimated = require("react-native-reanimated/mock");
  return {
    ...Reanimated,
    // Not in the official mock (marked "ADD ME IF NEEDED" there).
    useReducedMotion: () => false,
    LayoutAnimationConfig: ({ children }) => children,
  };
});
