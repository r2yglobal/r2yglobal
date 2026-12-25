// POST /api/contact — stores a "Send us a message" submission.
const crypto = require('crypto');
const { store, readBody, clientIp, clean } = require('./_lib');
const { newMessage } = require('./_mail');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SERVICES = ['sourcing', 'quality', 'shipping', 'customs', 'warehousing', 'samples', 'other'];

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'method' });
  }

  const body = await readBody(req);

  // Honeypot: real visitors never fill this hidden field.
  if (body.website) return res.status(200).json({ ok: true });

  const msg = {
    id: `${Date.now().toString(36)}-${crypto.randomBytes(4).toString('hex')}`,
    createdAt: new Date().toISOString(),
    status: 'new',
    name: clean(body.name, 120),
    email: clean(body.email, 160).toLowerCase(),
    phone: clean(body.phone, 40),
    company: clean(body.company, 120),
    country: clean(body.country, 80),
    service: SERVICES.includes(body.service) ? body.service : 'other',
    message: clean(body.message, 5000),
    lang: ['en', 'fr', 'ar'].includes(body.lang) ? body.lang : 'en',
  };

  const errors = {};
  if (msg.name.length < 2) errors.name = 'required';
  if (!EMAIL_RE.test(msg.email)) errors.email = 'invalid';
  if (msg.message.length < 10) errors.message = 'short';
  if (Object.keys(errors).length) return res.status(400).json({ ok: false, error: 'validation', fields: errors });

  try {
    const ipHash = crypto.createHash('sha256').update(clientIp(req)).digest('hex').slice(0, 16);
    if (await store.limited(`contact:${ipHash}`, 5, 600)) {
      return res.status(429).json({ ok: false, error: 'rate' });
    }
    await store.save(msg);
  } catch (err) {
    console.error('contact save failed', err);
    return res.status(500).json({ ok: false, error: 'server' });
  }

  await newMessage(msg);
  return res.status(200).json({ ok: true, id: msg.id });
};
