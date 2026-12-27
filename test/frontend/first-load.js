// The first visit has to show the page whatever the service worker does.
//
// It did not: nothing was drawn until the worker was installed, active and in
// control, so on iOS Safari a first visit could stay empty until it was
// reloaded. Each case below serves the real app with one part of that made slow
// or broken, and opens it in a fresh browser. WebKit is here on purpose, the
// case that matters most does not happen in Chromium.
const { chromium, webkit } = require('playwright');
const webpack = require('webpack');
const config = require('../../webpack.config');
const middleware = require('webpack-dev-middleware');
const express = require('express');
const devRoutes = require('../../server/bin/test');

const LIMIT_MS = 3000;
const never = () => {};
const script = source => (req, res) => res.type('js').send(source);

// path: what to interfere with. times: only the first few requests.
const CASES = [
  { name: 'nothing wrong' },
  {
    name: 'the worker script never arrives',
    path: /^\/serviceWorker\.js/,
    act: never
  },
  {
    name: 'the worker never finishes installing',
    path: /^\/serviceWorker\.js/,
    act: script(
      "addEventListener('install', e => e.waitUntil(new Promise(() => {})))"
    )
  },
  {
    name: 'the worker never takes control',
    path: /^\/serviceWorker\.js/,
    act: script("addEventListener('install', () => skipWaiting())")
  },
  {
    // Not used by the page itself, only cached by the worker.
    name: 'an image the worker caches never arrives',
    path: /^\/(send-fb|send-twitter)\..*\.jpg/,
    act: never,
    mustHit: true
  },
  {
    name: 'the strings fail to load twice',
    path: /send_ftl.*\.js$/,
    // An error status: browsers repeat a dropped connection by themselves.
    act: (req, res) => res.status(503).end(),
    times: 2,
    mustHit: true
  }
];

let current = CASES[0];
let hits = 0;

const app = express();
app.use((req, res, next) => {
  const { path, act, times = Infinity } = current;
  if (path && path.test(req.path) && hits < times) {
    hits++;
    return act(req, res);
  }
  next();
});
const wpm = middleware(webpack(config(null, { mode: 'development' })));
app.use(wpm);
devRoutes(app, { middleware: wpm });

async function open(type, url) {
  const browser = await type.launch(
    type === chromium ? { args: ['--no-sandbox'] } : {}
  );
  try {
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: 'commit' });
    const start = Date.now();
    await page.waitForFunction(
      () => {
        const main = document.querySelector('main');
        return main && main.innerText.trim().length > 0;
      },
      null,
      { timeout: LIMIT_MS }
    );
    const shown = Date.now() - start;
    // Leave the worker time to do what the case is about.
    if (current.mustHit && !hits) {
      await page.waitForTimeout(2000);
    }
    return shown;
  } finally {
    await browser.close();
  }
}

const server = app.listen(async function() {
  const url = `http://localhost:${server.address().port}/`;
  let failures = 0;
  await new Promise(resolve => wpm.waitUntilValid(resolve));
  for (const type of [chromium, webkit]) {
    for (const c of CASES) {
      current = c;
      hits = 0;
      const label = `${type.name()}: ${c.name}`;
      try {
        const shown = await open(type, url);
        if (c.mustHit && !hits) {
          throw new Error('the case never applied, check its path');
        }
        console.log(`  ok   ${label} (${shown}ms)`);
      } catch (e) {
        failures++;
        console.log(`  FAIL ${label}: ${e.message.split('\n')[0]}`);
      }
    }
  }
  server.closeAllConnections();
  server.close(() => process.exit(failures ? 1 : 0));
});
