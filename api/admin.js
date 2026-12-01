// Back end for the /admin editor (one endpoint, several actions):
//   POST /api/admin?action=login   { password }       -> sets a 12-hour login cookie
//   POST /api/admin?action=logout                     -> clears it
//   GET  /api/admin?action=status                     -> { loggedIn, configured }
//   GET  /api/admin?action=load                       -> { html, sha } of index.html in GitHub
//   POST /api/admin?action=save    { html, baseSha, images:[{name, base64}], summary }
//        -> commits index.html and new images to GitHub in one commit; Vercel then redeploys.
// Set-up and the password live in Vercel Environment Variables (see api/_admin-lib.js).

const lib = require('./_admin-lib');

const IMAGE_NAME = /^[a-z0-9][a-z0-9-]{0,80}\.(webp|jpg|jpeg|png)$/;
const MAX_HTML = 1.5e6;
const MAX_IMAGE_B64 = 3.5e6;

module.exports = async (req, res) => {
  const action = (req.query && req.query.action) || '';
  try {
    if (action === 'status') {
      return lib.send(res, 200, { loggedIn: lib.isLoggedIn(req), configured: lib.configured() });
    }

    if (action === 'login') {
      if (req.method !== 'POST') return lib.send(res, 405, { error: 'Use POST' });
      if (!lib.configured()) return lib.send(res, 503, { error: 'The editor is not set up yet: ADMIN_PASSWORD and GITHUB_TOKEN must be added in Vercel.' });
      const password = (req.body && req.body.password) || '';
      if (!lib.safeEqual(password, process.env.ADMIN_PASSWORD)) {
        await new Promise(r => setTimeout(r, 900)); // slow down guessing
        return lib.send(res, 401, { error: 'Wrong password.' });
      }
      return lib.send(res, 200, { ok: true }, { 'Set-Cookie': lib.makeSessionCookie() });
    }

    if (action === 'logout') {
      return lib.send(res, 200, { ok: true }, { 'Set-Cookie': lib.clearSessionCookie() });
    }

    // Everything below needs a valid login.
    if (!lib.isLoggedIn(req)) return lib.send(res, 401, { error: 'Please log in again.' });

    if (action === 'load') {
      const { html, sha } = await lib.readIndex();
      return lib.send(res, 200, { html, sha });
    }

    if (action === 'save') {
      if (req.method !== 'POST') return lib.send(res, 405, { error: 'Use POST' });
      const { html, baseSha, images = [], summary = '' } = req.body || {};
      if (typeof html !== 'string' || !/^<!DOCTYPE html>/i.test(html) || !/<\/html>\s*$/i.test(html)) {
        return lib.send(res, 400, { error: 'The page could not be saved (it looked incomplete). Nothing was changed.' });
      }
      if (html.length > MAX_HTML) return lib.send(res, 413, { error: 'The page is too large to save.' });
      const current = await lib.readIndex();
      if (current.sha !== baseSha) {
        return lib.send(res, 409, { error: 'Someone else saved changes while you were editing. Copy any text you need, then reload the editor.' });
      }
      const scriptCount = s => (s.match(/<script\b/gi) || []).length;
      if (scriptCount(html) !== scriptCount(current.html)) {
        return lib.send(res, 400, { error: 'Safety check failed (page scripts changed). Nothing was saved.' });
      }
      const files = [{ path: 'index.html', base64: Buffer.from(html, 'utf8').toString('base64') }];
      for (const img of images) {
        if (!img || !IMAGE_NAME.test(img.name || '') || typeof img.base64 !== 'string' || img.base64.length > MAX_IMAGE_B64) {
          return lib.send(res, 400, { error: 'One of the images could not be saved (name or size). Nothing was changed.' });
        }
        files.push({ path: img.name, base64: img.base64 });
      }
      const note = String(summary).replace(/[\r\n]+/g, ' ').slice(0, 120);
      const message = 'Website edit from /admin' + (note ? ': ' + note : '') +
        (images.length ? ` (+${images.length} image${images.length > 1 ? 's' : ''})` : '');
      const commit = await lib.commitFiles(files, message);
      // Git's id for the new index.html, so the next save can check nobody else saved in between.
      const buf = Buffer.from(html, 'utf8');
      const sha = require('crypto').createHash('sha1').update('blob ' + buf.length + '\0').update(buf).digest('hex');
      return lib.send(res, 200, { ok: true, commit, sha });
    }

    return lib.send(res, 404, { error: 'Unknown action' });
  } catch (e) {
    const status = e.status === 401 || e.status === 403 ? 502 : 500;
    const hint = e.status === 401 || e.status === 403
      ? 'GitHub refused the request: the GITHUB_TOKEN in Vercel is missing, expired or lacks "Contents: Read and write".'
      : 'Something went wrong while talking to GitHub: ' + e.message;
    return lib.send(res, status, { error: hint });
  }
};
