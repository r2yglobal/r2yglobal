/* Local preview of the whole site, running the real /api code. Not deployed.

     node tools/dev.mjs          then open http://localhost:3000

   Records are kept in .data/db.json through a small stand-in for the online database.
   The local admin password is admin123 unless ADMIN_PASSWORD is set. */
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), require = createRequire(import.meta.url);
const PORT = Number(process.env.PORT || 3000), DB = process.env.R2Y_DB || join(ROOT, '.data/db.json');
const TOKEN = randomBytes(24).toString('hex');
process.env.ADMIN_PASSWORD ||= 'admin123';
Object.assign(process.env, { KV_REST_API_URL: `http://127.0.0.1:${PORT}/__db`, KV_REST_API_TOKEN: TOKEN });

/* ---- stand-in for Upstash Redis: only the commands the site uses ---- */
const db = existsSync(DB) ? JSON.parse(readFileSync(DB, 'utf8')) : {};
const keep = () => { mkdirSync(dirname(DB), { recursive: true }); writeFileSync(DB, JSON.stringify(db, null, 1)); };
const live = (k) => { if (db[k]?.exp && db[k].exp < Date.now()) delete db[k]; return db[k]; };
const hash = (k) => ((live(k) || (db[k] = { h: {} })).h);
const COMMANDS = {
  GET: (k) => live(k)?.v ?? null,
  SET: (k, v, ex, s) => { db[k] = { v, ...(ex === 'EX' && { exp: Date.now() + s * 1000 }) }; return 'OK'; },
  DEL: (k) => { const had = live(k) ? 1 : 0; delete db[k]; return had; },
  GETDEL: (k) => { const v = live(k)?.v ?? null; delete db[k]; return v; },
  INCR: (k) => { const e = live(k) || (db[k] = { v: '0' }); e.v = String(Number(e.v) + 1); return Number(e.v); },
  EXPIRE: (k, s) => { if (!live(k)) return 0; db[k].exp = Date.now() + s * 1000; return 1; },
  HGET: (k, f) => live(k)?.h[f] ?? null,
  HSET: (k, f, v) => { const h = hash(k), added = f in h ? 0 : 1; h[f] = v; return added; },
  HSETNX: (k, f, v) => { const h = hash(k); if (f in h) return 0; h[f] = v; return 1; },
  HDEL: (k, f) => { const h = hash(k), had = f in h ? 1 : 0; delete h[f]; return had; },
  HGETALL: (k) => Object.entries(live(k)?.h || {}).flat(),
};

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml', '.bin': 'application/octet-stream', '.woff2': 'font/woff2' };
const isFile = (p) => existsSync(p) && statSync(p).isFile();
const body = async (req) => { const parts = []; for await (const c of req) parts.push(c); return Buffer.concat(parts).toString('utf8'); };

async function handle(req, res) {
  const url = new URL(req.url, 'http://localhost'), path = decodeURIComponent(url.pathname);
  res.status = (n) => { res.statusCode = n; return res; };
  res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); return res; };

  if (path === '/__db') {
    const got = Buffer.from(req.headers.authorization || ''), want = Buffer.from(`Bearer ${TOKEN}`);
    if (got.length !== want.length || !timingSafeEqual(got, want)) return res.status(401).json({ error: 'unauthorized' });
    const [name, ...args] = JSON.parse(await body(req)), run = COMMANDS[name];
    if (!run) return res.status(400).json({ error: `Add ${name} to tools/dev.mjs` });
    const result = run(...args);
    if (!/^H?GET(ALL)?$/.test(name)) keep();
    return res.json({ result });
  }

  if (path.startsWith('/api/')) {
    const file = join(ROOT, `${normalize(path)}.js`);
    if (/\/_|\.\./.test(path) || !isFile(file)) return res.status(404).json({ ok: false, error: 'not_found' });
    const raw = await body(req);
    try { req.body = raw ? JSON.parse(raw) : {}; } catch { req.body = {}; }
    req.query = Object.fromEntries(url.searchParams);
    for (const k of Object.keys(require.cache)) if (k.startsWith(join(ROOT, 'api'))) delete require.cache[k]; // pick up edits
    return require(file)(req, res);
  }

  if (path === '/article') { // old article links, as in vercel.json
    const slug = url.searchParams.get('p') || '';
    res.writeHead(308, { Location: /^[a-z0-9-]+$/.test(slug) ? `/blog/${slug}` : '/blog' }); return res.end();
  }
  const base = join(ROOT, normalize(path)), hidden = /\/(\.|api\/|tools\/|templates\/|node_modules\/)/.test(path);
  const file = hidden ? '' : [base, `${base}.html`, join(base, 'index.html')].find((f) => f.startsWith(ROOT) && isFile(f));
  res.writeHead(file ? 200 : 404, { 'Content-Type': TYPES[extname(file || '.html')] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
  return res.end(req.method === 'HEAD' ? undefined : readFileSync(file || join(ROOT, '404.html')));
}

http.createServer((req, res) => handle(req, res).catch((e) => { console.error(e); if (!res.headersSent) res.status(500).json({ ok: false, error: 'server' }); }))
  .listen(PORT, '127.0.0.1', () => console.log(`R2Y Global preview on http://localhost:${PORT}`));
