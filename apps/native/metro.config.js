const { getDefaultConfig } = require("expo/metro-config");
const { withNativeWind } = require("nativewind/metro");

const config = getDefaultConfig(__dirname);
config.transformer.minifierPath = "metro-minify-terser";
config.transformer.minifierConfig = {
  compress: false,
  mangle: false,
  output: { comments: true },
};
module.exports = withNativeWind(config, { input: "./global.css" });
