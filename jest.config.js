// Tests run in a fixed zone east of UTC, so a completion just after local
// midnight falls on the previous UTC day — the case stats bucketing must get
// right (§26). Workers inherit this from the parent process.
process.env.TZ = "Asia/Jakarta";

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
