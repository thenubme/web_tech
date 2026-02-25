const path = require("path");

module.exports = {
  webpack: {
    configure: (webpackConfig) => {
      webpackConfig.resolve = webpackConfig.resolve || {};
      webpackConfig.resolve.alias = {
        ...webpackConfig.resolve.alias,
        "@popperjs/core": path.resolve(
          __dirname,
          "node_modules/@popperjs/core/dist/cjs/popper.js"
        ),
      };
      return webpackConfig;
    },
  },
};
