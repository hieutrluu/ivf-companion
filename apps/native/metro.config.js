const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);
config.transformer.minifierPath = require.resolve("./metro-no-minify.js");
module.exports = withNativeWind(config, { input: "./global.css" });
