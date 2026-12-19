// /api/admin/messages (admin session required)
//   GET            -> { messages: [...], persistent }
//   PATCH  {id, status: 'new'|'read'|'archived'}
//   DELETE ?id=...
const { store, isAuthed, readBody } = require('../_lib');

const STATUSES = ['new', 'read', 'archived'];

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!isAuthed(req)) return res.status(401).json({ ok: false, error: 'unauthorized' });

  try {
    if (req.method === 'GET') {
      return res.status(200).json({ ok: true, persistent: store.persistent(), messages: await store.all() });
    }

    if (req.method === 'PATCH') {
      const { id, status } = await readBody(req);
      if (!STATUSES.includes(status)) return res.status(400).json({ ok: false, error: 'status' });
      const msg = await store.get(String(id || ''));
      if (!msg) return res.status(404).json({ ok: false, error: 'not_found' });
      msg.status = status;
      msg.updatedAt = new Date().toISOString();
      await store.save(msg);
      return res.status(200).json({ ok: true, message: msg });
    }

    if (req.method === 'DELETE') {
      const id = String((req.query && req.query.id) || '');
      if (!id) return res.status(400).json({ ok: false, error: 'id' });
      await store.remove(id);
      return res.status(200).json({ ok: true });
    }
  } catch (err) {
    console.error('admin messages failed', err);
    return res.status(500).json({ ok: false, error: 'server' });
  }

  res.setHeader('Allow', 'GET, PATCH, DELETE');
  return res.status(405).json({ ok: false, error: 'method' });
};
