// GET /api/invoice?id=… -> the full invoice, for the admin or the client it belongs to
const { isAuthed } = require('./_lib');
const S = require('./_shop');

module.exports = S.handler({
  async GET(req) {
    const inv = await S.invoices.get(String((req.query && req.query.id) || ''));
    const admin = isAuthed(req);
    const c = admin ? null : await S.currentClient(req);
    if (!admin && !c) throw new S.Problem(401, 'unauthorized');
    if (!inv || (!admin && (inv.clientId !== c.id || !['sent', 'paid'].includes(inv.status)))) throw new S.Problem(404, 'not_found');
    // A draft shows today's company and bank details; a sent invoice keeps the ones it was sent with
    const s = inv.company ? {} : await S.settings();
    return { admin, invoice: { ...s, ...inv } };
  },
});
