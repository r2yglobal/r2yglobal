// /api/admin/login
//   GET    -> { authed, configured, persistent }
//   POST   -> { password } sets the admin session cookie
//   DELETE -> logs out
const crypto = require('crypto');
const { store, isAuthed, createSession, sessionCookie, safeEqual, readBody, clientIp, SESSION_HOURS } = require('../_lib');

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const configured = Boolean(process.env.ADMIN_PASSWORD);

  if (req.method === 'GET') {
    return res.status(200).json({ authed: isAuthed(req), configured, persistent: store.persistent() });
  }

  if (req.method === 'DELETE') {
    res.setHeader('Set-Cookie', sessionCookie('', 0));
    return res.status(200).json({ ok: true });
  }

  if (req.method === 'POST') {
    if (!configured) return res.status(503).json({ ok: false, error: 'not_configured' });
    const ipHash = crypto.createHash('sha256').update(clientIp(req)).digest('hex').slice(0, 16);
    try {
      if (await store.limited(`login:${ipHash}`, 8, 900)) return res.status(429).json({ ok: false, error: 'rate' });
    } catch (_) { /* rate limit is best-effort */ }

    const { password } = await readBody(req);
    if (!password || !safeEqual(password, process.env.ADMIN_PASSWORD)) {
      return res.status(401).json({ ok: false, error: 'wrong_password' });
    }
    res.setHeader('Set-Cookie', sessionCookie(createSession(), SESSION_HOURS * 3600));
    return res.status(200).json({ ok: true });
  }

  res.setHeader('Allow', 'GET, POST, DELETE');
  return res.status(405).json({ ok: false, error: 'method' });
};
