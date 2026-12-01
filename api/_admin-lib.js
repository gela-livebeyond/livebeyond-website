// Shared helpers for the /admin editor. Files starting with "_" are not public endpoints.
//
// Needs two Environment Variables in Vercel (Project › Settings › Environment Variables):
//   ADMIN_PASSWORD  the password the team types at /admin
//   GITHUB_TOKEN    a fine-grained GitHub token with "Contents: Read and write"
//                   on the livebeyond-website repository
// Optional: GITHUB_REPO (default below), GITHUB_BRANCH (default "main"),
//           ADMIN_SECRET (signs the login cookie; derived from the others if unset).

const crypto = require('crypto');

const REPO = process.env.GITHUB_REPO || 'gela-livebeyond/livebeyond-website';
const BRANCH = process.env.GITHUB_BRANCH || 'main';
const COOKIE = 'lb_admin';
const SESSION_HOURS = 12;

function secret() {
  return process.env.ADMIN_SECRET ||
    crypto.createHash('sha256').update('lb-admin|' + (process.env.ADMIN_PASSWORD || '') + '|' + (process.env.GITHUB_TOKEN || '')).digest('hex');
}

function sign(value) {
  return crypto.createHmac('sha256', secret()).update(value).digest('hex');
}

function safeEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

function configured() {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.GITHUB_TOKEN);
}

function makeSessionCookie() {
  const expires = Date.now() + SESSION_HOURS * 3600e3;
  const value = expires + '.' + sign(String(expires));
  return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_HOURS * 3600}`;
}

function clearSessionCookie() {
  return `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;
}

function isLoggedIn(req) {
  const raw = (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(COOKIE + '='));
  if (!raw) return false;
  const [expires, mac] = raw.slice(COOKIE.length + 1).split('.');
  if (!expires || !mac || Number(expires) < Date.now()) return false;
  return safeEqual(mac, sign(expires));
}

async function gh(path, options = {}) {
  const res = await fetch('https://api.github.com/repos/' + REPO + path, {
    ...options,
    headers: {
      Authorization: 'Bearer ' + process.env.GITHUB_TOKEN,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'User-Agent': 'livebeyond-admin',
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    },
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = { message: text }; }
  if (!res.ok) {
    const err = new Error((data && data.message) || ('GitHub error ' + res.status));
    err.status = res.status;
    throw err;
  }
  return data;
}

// Reads index.html from GitHub (the source of truth), with its blob sha.
async function readIndex() {
  const f = await gh('/contents/index.html?ref=' + encodeURIComponent(BRANCH));
  return { html: Buffer.from(f.content, 'base64').toString('utf8'), sha: f.sha };
}

// Commits index.html plus any new images in ONE commit on the branch.
async function commitFiles(files, message) {
  const ref = await gh('/git/ref/heads/' + encodeURIComponent(BRANCH));
  const headSha = ref.object.sha;
  const head = await gh('/git/commits/' + headSha);
  const tree = [];
  for (const f of files) {
    const blob = await gh('/git/blobs', { method: 'POST', body: JSON.stringify({ content: f.base64, encoding: 'base64' }) });
    tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha });
  }
  const newTree = await gh('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: head.tree.sha, tree }) });
  const commit = await gh('/git/commits', { method: 'POST', body: JSON.stringify({ message, tree: newTree.sha, parents: [headSha] }) });
  await gh('/git/refs/heads/' + encodeURIComponent(BRANCH), { method: 'PATCH', body: JSON.stringify({ sha: commit.sha }) });
  return commit.sha;
}

function send(res, status, body, headers = {}) {
  Object.entries({ 'Cache-Control': 'no-store', ...headers }).forEach(([k, v]) => res.setHeader(k, v));
  res.status(status).json(body);
}

module.exports = { configured, makeSessionCookie, clearSessionCookie, isLoggedIn, safeEqual, readIndex, commitFiles, send };
