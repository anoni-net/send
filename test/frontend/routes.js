const html = require('nanohtml');
const assets = require('../../common/assets');
const initScript = require('../../server/initScript');

module.exports = function(app) {
  app.get('/mocha.css', function(req, res) {
    res.sendFile(require.resolve('mocha/mocha.css'));
  });
  app.get('/mocha.js', function(req, res) {
    res.sendFile(require.resolve('mocha/mocha.js'));
  });
  app.get('/test', function(req, res) {
    res.send(
      html`
        <!DOCTYPE html>
        <html>
          <head>
            <link rel="stylesheet" type="text/css" href="/mocha.css" />
            <script src="/mocha.js"></script>
            <script>
              // mocha 12's reporters are ES classes, which cannot be called
              // with .call(this). The HTML reporter renders the page; a JSON
              // reporter on the same runner fills runner.testResults, which
              // test/frontend/runner.js reads.
              const reporters = mocha.constructor.reporters;
              class Combo extends reporters.HTML {
                constructor(runner, options) {
                  super(runner, options);
                  new reporters.JSON(runner, options);
                }
              }
              mocha.setup({
                ui: 'bdd',
                reporter: Combo,
                timeout: 5000
              });
            </script>
            ${initScript({
              cspNonce: 'test',
              locale: 'en-US'
            })}
            <script src="${assets.get('tests.js')}"></script>
          </head>
          <body>
            <div id="mocha"></div>
            <script>
              window.runner = mocha.run();
            </script>
          </body>
        </html>
      `.toString()
    );
  });
};
