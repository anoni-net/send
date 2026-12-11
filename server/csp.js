const helmet = require('helmet');

// upgrade-insecure-requests tells the browser to fetch every http:// URL on the
// page over https://. On the usual https deployment that is belt and braces.
// On an instance whose base URL is plain http, such as an onion service, every
// URL on the page is http://, so the directive asks the browser to rewrite the
// scripts, the stylesheet and the upload WebSocket onto an https:// origin that
// does not exist. Whether a browser exempts .onion from the rewrite is not
// something to depend on, so the policy simply leaves it out there.
//
// The choice follows the base URL the server would put in a share link, the
// same one the upload response and the WebSocket connect-src use: BASE_URL, or
// the request's own scheme and host when DETECT_BASE_URL is on.
module.exports = function cspMiddleware(policy, deriveBaseUrl) {
  const secure = helmet.contentSecurityPolicy(policy);
  const directives = Object.assign({}, policy.directives);
  delete directives.upgradeInsecureRequests;
  const plain = helmet.contentSecurityPolicy(
    Object.assign({}, policy, { directives })
  );
  return function(req, res, next) {
    const http = /^http:\/\//i.test(deriveBaseUrl(req));
    return (http ? plain : secure)(req, res, next);
  };
};
