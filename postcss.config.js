// Tailwind 3's JIT engine scans the `content` globs in tailwind.config.js and
// generates only the classes actually used, which is what the separate
// @fullhuman/postcss-purgecss step used to do. The custom TailwindExtractor
// that handled `/` in class names (w-1/2) is no longer needed either: Tailwind's
// own extractor covers it.
const options = {
  plugins: [
    require('tailwindcss')('./tailwind.config.js'),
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
