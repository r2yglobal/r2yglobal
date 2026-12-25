// /api/portal: what a signed-in client sees, only ever their own records
//   GET  -> { client, orders, invoices }
//   POST -> { id, reference } "I have sent the payment" for an invoice
const { readBody, clean } = require('./_lib');
const S = require('./_shop');

const VISIBLE = ['sent', 'paid']; // drafts and cancelled invoices stay with the admin
const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]));
const ORDER = ['id', 'no', 'title', 'quantity', 'mode', 'origin', 'destination', 'carrier', 'trackingNumber', 'trackingUrl', 'eta', 'status', 'history', 'note', 'createdAt'];
const INVOICE = ['id', 'no', 'orderId', 'date', 'due', 'currency', 'total', 'status', 'paidAt', 'notice'];

async function signedIn(req) {
  const c = await S.currentClient(req);
  if (!c) throw new S.Problem(401, 'unauthorized');
  return c;
}

module.exports = S.handler({
  async GET(req) {
    const c = await signedIn(req);
    const [orders, invoices] = await Promise.all([S.orders.all(), S.invoices.all()]);
    return {
      client: S.publicClient(c),
      orders: orders.filter((o) => o.clientId === c.id).map((o) => pick(o, ORDER)),
      invoices: invoices.filter((i) => i.clientId === c.id && VISIBLE.includes(i.status)).map((i) => pick(i, INVOICE)),
    };
  },
  async POST(req) {
    const c = await signedIn(req), b = await readBody(req), inv = await S.invoices.get(b.id);
    if (!inv || inv.clientId !== c.id || !VISIBLE.includes(inv.status)) throw new S.Problem(404, 'not_found');
    if (inv.status !== 'sent') throw new S.Problem(409, 'paid');
    inv.notice = { at: S.now(), reference: clean(b.reference, 120) };
    await S.invoices.save(inv);
    return { invoice: pick(inv, INVOICE) };
  },
});
