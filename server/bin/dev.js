const assets = require('../../common/assets');
const devManifest = require('./devManifest');
const routes = require('../routes');
const pages = require('../routes/pages');
const tests = require('../../test/frontend/routes');
const express = require('express');
const expressWs = require('express-ws');
const morgan = require('morgan');
const config = require('../config');

module.exports = function(app, devServer) {
  const wsapp = express();
  // see the note in prod.js
  expressWs(wsapp, null, {
    wsOptions: { perMessageDeflate: false, maxPayload: 1024 * 1024 }
  });
  routes(wsapp);
  wsapp.ws('/api/ws', require('../routes/ws'));
  wsapp.listen(8081, config.listen_address);

  assets.setManifestReader(devManifest(() => devServer.middleware));
  app.use(morgan('dev', { stream: process.stderr }));
  routes(app);
  tests(app);
  // webpack-dev-server routes haven't been added yet
  // so wait for next tick to add 404 handler
  process.nextTick(() => app.use(pages.notfound));
};
