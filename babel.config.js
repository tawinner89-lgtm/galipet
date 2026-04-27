module.exports = function (api) {
  api.cache(true);
  return {
    presets: [
      ["babel-preset-expo", { jsxImportSource: "nativewind" }],
      "nativewind/babel",
    ],
    plugins: [
      "react-native-reanimated/plugin",
      [
        "module-resolver",
        {
          root: ["./"],
          alias: {
            "@": "./src",
            "@app": "./src/app",
            "@features": "./src/features",
            "@shared": "./src/shared",
            "@core": "./src/core",
            "@assets": "./src/assets",
          },
        },
      ],
    ],
  };
};
