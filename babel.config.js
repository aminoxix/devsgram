module.exports = function (api) {
  api.cache(true);
  return {
    // No NativeWind JSX runtime: nothing uses className, and its wrapper
    // drops function-valued Pressable styles in release builds.
    presets: ["babel-preset-expo"],
    plugins: ["react-native-reanimated/plugin"],
  };
};
