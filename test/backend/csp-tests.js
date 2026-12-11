const assert = require('assert');
const cspMiddleware = require('../../server/csp');

const policy = {
  useDefaults: false,
  directives: {
    defaultSrc: ["'self'"],
    connectSrc: [
      "'self'",
      function(req) {
        return req.baseUrl.replace(/^http(s?):\/\//, 'ws$1://');
      }
    ],
    upgradeInsecureRequests: []
  }
};

function header(baseUrl) {
  const mw = cspMiddleware(policy, req => req.baseUrl);
  const headers = {};
  const res = {
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
    }
  };
  let called = false;
  mw({ baseUrl }, res, () => (called = true));
  assert.ok(called, 'next() was not called');
  return headers['content-security-policy'];
}

describe('CSP', function() {
  it('upgrades insecure requests on an https base URL', function() {
    const csp = header('https://send.example.com');
    assert.match(csp, /upgrade-insecure-requests/);
    assert.match(csp, /connect-src 'self' wss:\/\/send\.example\.com/);
  });

  it('leaves the upgrade out on a plain http base URL', function() {
    const csp = header('http://send.example.onion');
    assert.doesNotMatch(csp, /upgrade-insecure-requests/);
    assert.match(csp, /connect-src 'self' ws:\/\/send\.example\.onion/);
    assert.match(csp, /default-src 'self'/);
  });

  it('does not change the policy object it was given', function() {
    header('http://send.example.onion');
    assert.ok('upgradeInsecureRequests' in policy.directives);
    assert.match(header('https://send.example.com'), /upgrade-insecure/);
  });
});
