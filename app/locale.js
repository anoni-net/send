import { FluentBundle, FluentResource } from '@fluent/bundle';
import { delay } from './utils';

function makeBundle(locale, ftl) {
  const bundle = new FluentBundle(locale, { useIsolating: false });
  bundle.addResource(new FluentResource(ftl));
  return bundle;
}

// The page stays empty until its strings are loaded, so one dropped connection
// should not be the end of it. webpack forgets a chunk that failed to load, which
// is what makes asking again work.
async function retry(load, attempts = 3) {
  for (let i = 1; ; i++) {
    try {
      return await load();
    } catch (e) {
      if (i === attempts) {
        throw e;
      }
      await delay(i * 500);
    }
  }
}

export async function getTranslator(locale) {
  const bundles = [];
  const { default: en } = await retry(() =>
    import('../public/locales/en-US/send.ftl')
  );
  if (locale !== 'en-US') {
    const { default: ftl } = await retry(() =>
      import(`../public/locales/${locale}/send.ftl`)
    );
    bundles.push(makeBundle(locale, ftl));
  }
  bundles.push(makeBundle('en-US', en));
  return function(id, data) {
    for (let bundle of bundles) {
      if (bundle.hasMessage(id)) {
        return bundle.formatPattern(bundle.getMessage(id).value, data);
      }
    }
    // Falling off the end returned undefined, and nanohtml skips a non-string
    // child, so a missing key rendered as an empty element rather than anything
    // anyone would notice. That is how a reference to a string absent from all
    // 85 locales survived. Returning the id makes the gap visible.
    return id;
  };
}
