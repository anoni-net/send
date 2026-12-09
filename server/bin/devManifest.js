const path = require('path');

// Returns a function that reads manifest.json from webpack-dev-middleware's
// in-memory output, for common/assets.js in the development and test servers.
//
// It used to ask the middleware for the file with getFilenameFromUrl(), which
// webpack-dev-middleware 8 made asynchronous. assets.get() is called
// synchronously from server templates and app code, so the path is built from
// the compiler's output directory instead, where WebpackManifestPlugin writes.
// The compiler is a MultiCompiler (web + service worker); its outputPath is the
// directory both builds share.
//
// getMiddleware is called on every read: webpack-dev-server runs
// setupMiddlewares before it creates its middleware, so the middleware does not
// exist yet when this function is set up.
module.exports = function devManifest(getMiddleware) {
  return function readDevManifest() {
    const { compiler, outputFileSystem } = getMiddleware().context;
    const file = path.join(compiler.outputPath, 'manifest.json');
    return JSON.parse(outputFileSystem.readFileSync(file));
  };
};
