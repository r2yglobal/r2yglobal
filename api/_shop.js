// Clients, orders and invoices: storage, client sign-in and input checks.
// Shared by account.js, portal.js, invoice.js and admin/shop.js.
const crypto = require('crypto');
const { promisify } = require('util');
const { redis, parseCookies, clean } = require('./_lib');

const scrypt = promisify(crypto.scrypt);
const COOKIE = 'r2y_client';
const SESSION_DAYS = 30;
const LINK_DAYS = 7;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const STAGES = ['processing', 'production', 'quality', 'shipped', 'customs', 'delivery', 'delivered'];
const CURRENCIES = ['USD', 'EUR', 'GBP', 'HKD', 'CNY', 'AED'];
const MODES = ['sea', 'air', 'rail', 'express', 'road'];

// Printed on every invoice. The admin can change these under Settings.
const COMPANY = {
  name: 'R2Y GLOBAL LIMITED', registration: '81973701', address: 'Shenzhen, Guangdong, China',
  phone: '+86 195 0527 5774', email: 'contact@r2yglobal.com', website: 'r2yglobal.com',
};
const BANK_KEYS = ['accountName', 'bankName', 'accountNumber', 'swift', 'bankCode', 'bankAddress', 'extra'];

class Problem extends Error {
  constructor(status, code) { super(code); this.status = status; this.code = code; }
}

/* ---------------- Storage: one Redis hash per kind of record ---------------- */
const table = (name) => {
  const key = `r2y:${name}`;
  return {
    async get(id) { const raw = id ? await redis(['HGET', key, String(id)]) : null; return raw ? JSON.parse(raw) : null; },
    async save(row) { await redis(['HSET', key, row.id, JSON.stringify(row)]); return row; },
    async remove(id) { await redis(['HDEL', key, id]); },
    async all() {
      const flat = (await redis(['HGETALL', key])) || [], out = [];
      for (let i = 1; i < flat.length; i += 2) { try { out.push(JSON.parse(flat[i])); } catch (_) { /* skip bad row */ } }
      return out.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    },
  };
};
const clients = table('clients');
const orders = table('orders');
const invoices = table('invoices');

// Product pictures sent by clients: JPEG only, made small in the browser, one record each
const MAX_PICTURES = 3, MAX_PICTURE_BYTES = 400 * 1024;
function pictureData(v) {
  const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/]+={0,2})$/.exec(typeof v === 'string' && v.length < MAX_PICTURE_BYTES * 1.4 ? v : '');
  const bytes = m && Buffer.from(m[1], 'base64');
  if (!bytes || bytes.length > MAX_PICTURE_BYTES || bytes.length < 100 || bytes.readUIntBE(0, 3) !== 0xffd8ff) throw new Problem(400, 'picture');
  return bytes.toString('base64');
}
const pictures = {
  get: (id) => redis(['GET', `r2y:picture:${id}`]),
  async add(data) { const id = newId(); await redis(['SET', `r2y:picture:${id}`, data]); return id; },
  remove: (id) => redis(['DEL', `r2y:picture:${id}`]),
};

const newId = () => crypto.randomBytes(12).toString('hex');
const now = () => new Date().toISOString();
async function nextNumber(prefix) {
  const year = new Date().getUTCFullYear();
  const n = await redis(['INCR', `r2y:seq:${prefix}:${year}`]);
  return `${prefix}-${year}-${String(n).padStart(4, '0')}`;
}
async function settings() {
  const raw = await redis(['GET', 'r2y:settings']);
  const s = raw ? JSON.parse(raw) : {};
  return { company: { ...COMPANY, ...s.company }, bank: { accountName: COMPANY.name, ...s.bank } };
}
const hasBank = (bank) => Boolean(bank.bankName && bank.accountNumber);

/* ---------------- Clients ---------------- */
// The address book of emails: HSETNX makes sure one email can only ever belong to one client.
const claimEmail = async (email, id) => (await redis(['HSETNX', 'r2y:emails', email, id])) === 1;
const freeEmail = (email) => redis(['HDEL', 'r2y:emails', email]);
const clientByEmail = async (email) => clients.get(await redis(['HGET', 'r2y:emails', email]));

function profile(b) {
  const p = {
    name: clean(b.name, 120), company: clean(b.company, 120), phone: clean(b.phone, 40),
    address: clean(b.address, 300), country: clean(b.country, 80),
  };
  if (p.name.length < 2) throw new Problem(400, 'name');
  return p;
}
function emailOf(v) {
  const email = clean(v, 160).toLowerCase();
  if (!EMAIL_RE.test(email)) throw new Problem(400, 'email');
  return email;
}
async function createClient(b, extra) {
  const email = emailOf(b.email), p = profile(b), id = newId();
  const c = { id, email, ...p, lang: ['en', 'fr', 'ar'].includes(b.lang) ? b.lang : 'en', version: 1, createdAt: now(), ...extra };
  if (!(await claimEmail(email, id))) throw new Problem(409, 'email_taken');
  try { return await clients.save(c); } catch (e) { await freeEmail(email); throw e; }
}
const publicClient = (c) => ({ id: c.id, email: c.email, name: c.name, company: c.company, phone: c.phone, address: c.address, country: c.country });

/* ---------------- Passwords, sessions, one-time links ---------------- */
async function hashPassword(pw) {
  if (typeof pw !== 'string' || pw.length < 8 || pw.length > 200) throw new Problem(400, 'password');
  const salt = crypto.randomBytes(16);
  return `${salt.toString('base64url')}.${(await scrypt(pw, salt, 64)).toString('base64url')}`;
}
async function checkPassword(pw, stored) {
  // An unknown email costs the same time as a wrong password, so neither can be told apart
  const [salt, hash] = (stored || `${'A'.repeat(22)}.${'A'.repeat(86)}`).split('.');
  const want = Buffer.from(hash, 'base64url'), got = await scrypt(String(pw || '').slice(0, 200), Buffer.from(salt, 'base64url'), 64);
  return crypto.timingSafeEqual(want, got) && Boolean(stored);
}
// Only a fingerprint of each secret token is stored
const digest = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');
const cookie = (value, maxAge) => `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${process.env.VERCEL ? '; Secure' : ''}`;

async function startSession(res, c) {
  const token = crypto.randomBytes(32).toString('base64url'), seconds = SESSION_DAYS * 86400;
  await redis(['SET', `r2y:session:${digest(token)}`, `${c.id}:${c.version}`, 'EX', String(seconds)]);
  res.setHeader('Set-Cookie', cookie(token, seconds));
}
async function endSession(req, res) {
  const token = parseCookies(req)[COOKIE];
  if (token) await redis(['DEL', `r2y:session:${digest(token)}`]);
  res.setHeader('Set-Cookie', cookie('', 0));
}
async function currentClient(req) {
  const token = parseCookies(req)[COOKIE];
  if (!token) return null;
  const [id, version] = String((await redis(['GET', `r2y:session:${digest(token)}`])) || '').split(':');
  const c = id ? await clients.get(id) : null;
  return c && String(c.version) === version ? c : null; // a new password ends every older session
}
async function createLink(clientId) {
  const token = crypto.randomBytes(32).toString('base64url');
  await redis(['SET', `r2y:link:${digest(token)}`, clientId, 'EX', String(LINK_DAYS * 86400)]);
  return token;
}
const useLink = async (token) => clients.get(await redis(['GETDEL', `r2y:link:${digest(token)}`]));

/* ---------------- Input checks ---------------- */
const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const dateOr = (v, other) => (isDate(v) ? v : other);
function https(v) {
  const s = clean(v, 600);
  if (!s) return '';
  try { if (new URL(s).protocol === 'https:') return s; } catch (_) { /* not an address */ }
  throw new Problem(400, 'url');
}
// Money is kept in cents, as whole numbers
function cents(v) {
  if (v === '' || v == null) return 0;
  const n = Math.round(Number(v) * 100);
  if (!Number.isFinite(n) || n < 0 || n > 1e12) throw new Problem(400, 'amount');
  return n;
}

function handler(methods) {
  return async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const run = methods[req.method];
    if (!run) { res.setHeader('Allow', Object.keys(methods).join(', ')); return res.status(405).json({ ok: false, error: 'method' }); }
    try {
      return res.status(200).json({ ok: true, ...(await run(req, res)) });
    } catch (e) {
      if (e instanceof Problem) return res.status(e.status).json({ ok: false, error: e.code });
      if (e.message === 'STORAGE_NOT_CONFIGURED') return res.status(503).json({ ok: false, error: 'storage' });
      console.error(req.url, e);
      return res.status(500).json({ ok: false, error: 'server' });
    }
  };
}

module.exports = {
  Problem, STAGES, CURRENCIES, MODES, BANK_KEYS, COMPANY, LINK_DAYS, MAX_PICTURES, clients, orders, invoices, pictures, pictureData, newId, now, nextNumber, settings, hasBank,
  claimEmail, freeEmail, clientByEmail, profile, emailOf, createClient, publicClient, hashPassword, checkPassword, startSession, endSession,
  currentClient, createLink, useLink, dateOr, https, cents, handler, digest,
};
