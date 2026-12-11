// Test harness: serves the app from this folder on 127.0.0.1 with a test config that points Firebase at
// the local emulators (project demo-cafelab-biz), and a test-only CSP that also allows the emulator ports.
// Nothing here talks to the live Firebase project or the live site.
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const PROJECT = 'demo-cafelab-biz', HOST = '127.0.0.1', FS_PORT = 8181, AUTH_PORT = 9199;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };

function testConfig() {
  return `window.BICA_FIREBASE={apiKey:"demo-key",authDomain:"${PROJECT}.firebaseapp.com",projectId:"${PROJECT}",appId:"1:1:web:1",` +
    `staffDomain:"staff.cafelab.invalid",emulator:{host:"${HOST}",fsPort:${FS_PORT},authPort:${AUTH_PORT}}};`;
}
function serve() {
  return new Promise(res => {
    const srv = http.createServer((req, rsp) => {
      const u = new URL(req.url, 'http://x');
      if (u.pathname === '/config.js') { rsp.writeHead(200, { 'content-type': TYPES['.js'] }); return rsp.end(testConfig()); }
      let f = path.join(ROOT, decodeURIComponent(u.pathname));
      if (!f.startsWith(ROOT) || f.includes(`${path.sep}node_modules${path.sep}`)) { rsp.writeHead(403); return rsp.end(); }
      if (u.pathname.endsWith('/')) f = path.join(f, 'index.html');
      fs.readFile(f, (e, b) => {
        if (e) { rsp.writeHead(404); return rsp.end(); }
        if (f.endsWith('.html')) {
          // the test-only copy of the page: same CSP, plus the emulator ports in connect-src
          const s = b.toString(), n = s.replace(/connect-src 'self'/, `connect-src 'self' http://${HOST}:${FS_PORT} http://${HOST}:${AUTH_PORT}`);
          if (f.endsWith('index.html') && n === s) throw new Error('CSP connect-src not found in index.html');
          b = Buffer.from(n);
        }
        rsp.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' });
        rsp.end(b);
      });
    });
    srv.listen(0, HOST, () => res({ srv, base: `http://${HOST}:${srv.address().port}/` }));
  });
}
const AUTH = `http://${HOST}:${AUTH_PORT}`, FS = `http://${HOST}:${FS_PORT}`;
async function j(url, opt = {}) { const r = await fetch(url, opt); const t = await r.text(); try { return JSON.parse(t); } catch (e) { return t; } }
const emulator = {
  // wipe all test users and documents
  async reset() {
    await fetch(`${AUTH}/emulator/v1/projects/${PROJECT}/accounts`, { method: 'DELETE' });
    await fetch(`${FS}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' });
  },
  async users() { return (await j(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:query`, { method: 'POST', headers: { authorization: 'Bearer owner', 'content-type': 'application/json' }, body: '{}' })).userInfo || []; },
  // what the verification e-mail would contain: open its link like the manager would
  async verifyEmail(email) {
    const codes = (await j(`${AUTH}/emulator/v1/projects/${PROJECT}/oobCodes`)).oobCodes || [];
    const c = codes.filter(x => x.email === email && x.requestType === 'VERIFY_EMAIL').pop();
    if (!c) throw new Error('no verification mail for ' + email);
    const r = await fetch(c.oobLink.replace(/^https?:\/\/[^/]+/, AUTH)); if (!r.ok) throw new Error('verify link failed ' + r.status);
    return true;
  },
  async oobCodes() { return (await j(`${AUTH}/emulator/v1/projects/${PROJECT}/oobCodes`)).oobCodes || []; },
  // read a document as an admin (bypasses rules)
  async getDoc(p) { return j(`${FS}/v1/projects/${PROJECT}/databases/(default)/documents/${p}`, { headers: { authorization: 'Bearer owner' } }); },
};
module.exports = { serve, emulator, PROJECT, HOST, FS_PORT, AUTH_PORT, ROOT };
