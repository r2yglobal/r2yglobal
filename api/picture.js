// /api/picture?order=…&n=0: a product picture, only for the client who sent it and for the admin
const { isAuthed } = require('./_lib');
const S = require('./_shop');

module.exports = async (req, res) => {
  const no = (code) => { res.setHeader('Cache-Control', 'no-store'); return res.status(code).json({ ok: false, error: code === 500 ? 'server' : 'not_found' }); };
  if (req.method !== 'GET') return no(404);
  try {
    const q = req.query || {}, admin = isAuthed(req), c = admin ? null : await S.currentClient(req);
    if (!admin && !c) return no(404);
    const o = await S.orders.get(q.order);
    if (!o || (!admin && o.clientId !== c.id)) return no(404);
    const id = (o.pictures || [])[Number(q.n)], data = id && await S.pictures.get(id);
    if (!data) return no(404);
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.statusCode = 200;
    return res.end(Buffer.from(data, 'base64'));
  } catch (e) { console.error(req.url, e); return no(500); }
};
