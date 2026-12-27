/* global DEFAULTS LIMITS WEB_UI */
import createApp from './framework';
import routes from './routes';
import getCapabilities from './capabilities';
import controller from './controller';
import dragManager from './dragManager';
import pasteManager from './pasteManager';
import storage from './storage';
import './main.css';
import { getTranslator } from './locale';
import registerWorker from './streamWorker';
import Archive from './archive';
import { setTranslate, locale } from './utils';

(async function start() {
  const capabilities = await getCapabilities();
  if (!capabilities.crypto) {
    // WebCrypto is unavailable on any origin the browser does not consider
    // secure, so an instance served over plain http fails this check on every
    // browser ever made. Saying "your browser is not supported" there sends the
    // visitor to troubleshoot something that is not broken, and the operator
    // never hears about the real cause.
    const reason = window.isSecureContext === false ? 'insecure' : 'crypto';
    if (window.location.pathname !== `/unsupported/${reason}`) {
      return window.location.assign(`/unsupported/${reason}`);
    }
  }
  const translate = await getTranslator(locale());
  setTranslate(translate);

  /* eslint-disable-next-line require-atomic-updates --
     module bootstrap, runs once before anything else can touch window. */
  window.initialState = {
    LIMITS,
    DEFAULTS,
    WEB_UI,
    archive: new Archive([], DEFAULTS.EXPIRE_SECONDS, DEFAULTS.DOWNLOADS),
    capabilities,
    translate,
    storage,
    transfer: null,
    fileInfo: null,
    locale: locale()
  };

  const app = routes(createApp());

  // No `window.app = app`. Nothing in app/ read it, and through app.state it
  // handed anything running in the page (an extension content script, a
  // devtools paste, a future injection) state.params.key, state.fileInfo
  // .secretKey and the live Keychain with its rawSecret, already decoded and
  // ready to use. None of that is capability the #fragment does not already
  // give, so this removes convenience rather than a leak, but the convenience
  // was only ever on the attacker's side.
  app.use(controller);
  app.use(dragManager);
  app.use(pasteManager);
  app.mount('body');

  // After the page is up, and never awaited here, see streamWorker.js. It also
  // has to stay after getTranslator: once the worker takes control, requests
  // from this page are held until it has finished activating.
  if (capabilities.serviceWorker) {
    const controlled = registerWorker();
    // Safari and mobile Firefox do not stream, so they have nothing to wait for.
    if (capabilities.streamDownload) {
      app.state.workerControls = controlled;
      controlled.then(ok => {
        if (!ok) {
          capabilities.streamDownload = false;
          app.emit('render');
        }
      });
    }
  }
})();
