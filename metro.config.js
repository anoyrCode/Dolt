const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);

// 1rem = 16px, so text is 16/14/12px and `h-11` is a true 44pt target (§19, §32).
module.exports = withNativeWind(config, { input: "./global.css", inlineRem: 16 });
