// Shared helpers for the R2Y Global serverless API (Vercel Node runtime).
// Files that start with "_" inside /api are not exposed as routes.
const crypto = require('crypto');

const HASH_KEY = 'r2y:messages';
const COOKIE = 'r2y_admin';
const SESSION_HOURS = 12;

/* ---------------- Storage (Upstash Redis REST, via Vercel Marketplace) ---------------- */

function redisConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}

async function redis(command) {
  const cfg = redisConfig();
  if (!cfg) throw new Error('STORAGE_NOT_CONFIGURED');
  const r = await fetch(cfg.url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${cfg.token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok || data.error) throw new Error(data.error || `Redis HTTP ${r.status}`);
  return data.result;
}

// In-memory fallback so the site still works before storage is connected.
// It does NOT persist between serverless invocations — connect Upstash Redis on Vercel.
const memory = globalThis.__r2yMemory || (globalThis.__r2yMemory = new Map());

const store = {
  persistent: () => Boolean(redisConfig()),
  async save(msg) {
    if (!redisConfig()) return void memory.set(msg.id, msg);
    await redis(['HSET', HASH_KEY, msg.id, JSON.stringify(msg)]);
  },
  async get(id) {
    if (!redisConfig()) return memory.get(id) || null;
    const raw = await redis(['HGET', HASH_KEY, id]);
    return raw ? JSON.parse(raw) : null;
  },
  async all() {
    let list;
    if (!redisConfig()) list = [...memory.values()];
    else {
      const flat = (await redis(['HGETALL', HASH_KEY])) || [];
      list = [];
      for (let i = 1; i < flat.length; i += 2) {
        try { list.push(JSON.parse(flat[i])); } catch (_) { /* skip bad row */ }
      }
    }
    return list.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  },
  async remove(id) {
    if (!redisConfig()) return void memory.delete(id);
    await redis(['HDEL', HASH_KEY, id]);
  },
  // Simple fixed-window rate limit. Returns true when the caller is over the limit.
  async limited(key, max, windowSec) {
    if (!redisConfig()) return false;
    const k = `r2y:rl:${key}`;
    const n = await redis(['INCR', k]);
    if (n === 1) await redis(['EXPIRE', k, String(windowSec)]);
    return n > max;
  },
};

/* ---------------- Auth (signed, HttpOnly cookie) ---------------- */

function secret() {
  return process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD || '';
}

function sign(payload) {
  return crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

function createSession() {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + SESSION_HOURS * 3600e3 })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

function parseCookies(req) {
  const out = {};
  (req.headers.cookie || '').split(';').forEach((part) => {
    const i = part.indexOf('=');
    if (i > -1) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

function isAuthed(req) {
  if (!secret()) return false;
  const token = parseCookies(req)[COOKIE];
  if (!token || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  if (!safeEqual(sig, sign(payload))) return false;
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString()).exp > Date.now();
  } catch (_) {
    return false;
  }
}

function sessionCookie(value, maxAge) {
  const secure = process.env.VERCEL ? '; Secure' : '';
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}

/* ---------------- Misc ---------------- */

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch (_) { return {}; }
  }
  return {};
}

function clientIp(req) {
  return String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
}

function clean(v, max) {
  return String(v == null ? '' : v).replace(/\u0000/g, '').trim().slice(0, max);
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Optional: email a copy of each new message through Resend (set RESEND_API_KEY).
async function notifyByEmail(msg) {
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  const to = process.env.NOTIFY_TO || 'contact@r2yglobal.com';
  const from = process.env.NOTIFY_FROM || 'R2Y Global Website <onboarding@resend.dev>';
  const rows = ['name', 'email', 'phone', 'company', 'country', 'service', 'lang']
    .map((k) => `<tr><td style="padding:4px 12px 4px 0;color:#7a5a3a">${k}</td><td>${escapeHtml(msg[k] || '—')}</td></tr>`)
    .join('');
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: msg.email,
        subject: `New website message from ${msg.name}`,
        html: `<table>${rows}</table><p style="white-space:pre-wrap">${escapeHtml(msg.message)}</p>`,
      }),
    });
  } catch (_) { /* notification is best-effort */ }
}

module.exports = {
  redis, redisConfig, parseCookies, store, isAuthed, createSession, sessionCookie, safeEqual, readBody, clientIp, clean, notifyByEmail,
  SESSION_HOURS,
};
