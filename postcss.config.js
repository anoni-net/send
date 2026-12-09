// Tailwind 4 scans the @source globs in app/main.css and generates only the
// classes actually used. Its own Lightning CSS pass is turned off: by default it
// runs only when NODE_ENV is production, and the Docker build does not set
// NODE_ENV, so leaving it to the default would make the output depend on the
// environment. postcss-preset-env and cssnano handle the browser targets and
// minification, as before.
const options = {
  plugins: [
    require('@tailwindcss/postcss')({ optimize: false }),
    require('postcss-preset-env')
  ]
};

if (process.env.NODE_ENV === 'development') {
  options.map = { inline: true };
} else {
  // cssnano 10 runs its default preset when none is given, and no longer
  // accepts preset: 'default'. It takes the targets from the browserslist file
  // at the repository root, like Babel and postcss-preset-env.
  options.plugins.push(require('cssnano')());
}

module.exports = options;
