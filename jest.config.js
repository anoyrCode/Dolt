module.exports = {
  preset: "jest-expo",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  // The first render in a test file pays a one-time warm-up (NativeWind style
  // compilation, icon modules) that can pass the 5s default on a busy machine.
  testTimeout: 30000,
  moduleNameMapper: {
    "^lucide-react-native$": "<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js",
  },
};
