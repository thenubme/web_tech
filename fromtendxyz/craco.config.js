const path = require("path");

module.exports = {
  webpack: {
    configure: (webpackConfig) => {
      // Fix @popperjs/core resolution — CRA5 webpack can't resolve the ESM exports map properly
      // Redirect to the bundled CJS build which has no sub-path imports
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
