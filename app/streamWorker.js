// How long to wait for the service worker before giving up on it. It is only
// needed for streaming downloads; without it they fall back to downloading the
// whole file and decrypting it in the page.
const CONTROL_WAIT_MS = 4000;

// Registers the service worker and resolves to whether it controls this page.
//
// This used to be awaited before the app was mounted, so nothing was drawn until
// the worker was installed, active and in control. Two of those steps had no
// limit: a first visit stayed on an empty page for as long as the worker took,
// and for good when it never finished. Nothing may wait for this promise except
// a streaming download.
//
// Registration resolving is not the same as the worker controlling the page. On
// a first visit the page was loaded before any worker existed, and `controller`
// stays null until the worker's clients.claim() takes effect.
export default function registerWorker(wait = CONTROL_WAIT_MS) {
  const workers = navigator.serviceWorker;
  return new Promise(resolve => {
    const settle = () => {
      clearTimeout(timer);
      workers.removeEventListener('controllerchange', settle);
      resolve(!!workers.controller);
    };
    const timer = setTimeout(settle, wait);
    if (workers.controller) {
      settle();
    } else {
      workers.addEventListener('controllerchange', settle);
    }
    // An async wrapper, because register() throws rather than rejects in some
    // private browsing modes.
    (async () => workers.register('/serviceWorker.js'))().catch(settle);
  });
}
