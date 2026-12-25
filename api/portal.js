// /api/portal: what a signed-in client sees, only ever their own records
//   GET  -> { client, orders, invoices }
//   POST -> { id, reference } "I have sent the payment" for an invoice
//   POST -> { action: 'order', title, description, quantity, mode, destination, pictures } a new order, waiting for the admin
const { readBody, clean, store } = require('./_lib');
const S = require('./_shop');
const mail = require('./_mail');

const VISIBLE = ['sent', 'paid']; // drafts and cancelled invoices stay with the admin
const FREIGHT = ['sea', 'air']; // what a client can choose; the admin can still change it to any transport
const MAX_WAITING = 20;
const pick = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]));
const forClient = (o) => ({ ...pick(o, ORDER), pictures: (o.pictures || []).length });
const ORDER = ['id', 'no', 'title', 'description', 'quantity', 'mode', 'origin', 'destination', 'carrier', 'trackingNumber', 'trackingUrl', 'eta', 'status', 'history', 'note', 'createdAt'];
const INVOICE = ['id', 'no', 'orderId', 'date', 'due', 'currency', 'total', 'status', 'paidAt', 'notice'];

async function signedIn(req) {
  const c = await S.currentClient(req);
  if (!c) throw new S.Problem(401, 'unauthorized');
  return c;
}

async function newOrder(c, b) {
  const title = clean(b.title, 200), description = clean(b.description, 3000), quantity = clean(b.quantity, 80);
  if (!title) throw new S.Problem(400, 'title');
  if (!description) throw new S.Problem(400, 'description');
  if (!quantity) throw new S.Problem(400, 'quantity');
  if (!FREIGHT.includes(b.mode)) throw new S.Problem(400, 'mode');
  const sent = Array.isArray(b.pictures) ? b.pictures : [];
  if (sent.length > S.MAX_PICTURES) throw new S.Problem(400, 'picture');
  const files = sent.map(S.pictureData);
  const waiting = (await S.orders.all()).filter((o) => o.clientId === c.id && o.status === 'requested').length;
  if (waiting >= MAX_WAITING || await store.limited(`order:${c.id}`, 10, 3600)) throw new S.Problem(429, 'many');
  const at = S.now(), pictures = await Promise.all(files.map(S.pictures.add));
  const o = await S.orders.save({
    id: S.newId(), no: await S.nextNumber('R2Y'), clientId: c.id, source: 'client', title, description, quantity, mode: b.mode, pictures,
    origin: 'China', destination: clean(b.destination, 200), carrier: '', trackingNumber: '', trackingUrl: '', eta: '', note: '',
    status: 'requested', history: [{ status: 'requested', at, note: '', location: '' }], createdAt: at, updatedAt: at,
  });
  await mail.newOrder(c, o);
  return o;
}

module.exports = S.handler({
  async GET(req) {
    const c = await signedIn(req);
    const [orders, invoices] = await Promise.all([S.orders.all(), S.invoices.all()]);
    return {
      client: S.publicClient(c),
      orders: orders.filter((o) => o.clientId === c.id).map(forClient),
      invoices: invoices.filter((i) => i.clientId === c.id && VISIBLE.includes(i.status)).map((i) => pick(i, INVOICE)),
    };
  },
  async POST(req) {
    const c = await signedIn(req), b = await readBody(req);
    if (b.action === 'order') return { order: forClient(await newOrder(c, b)) };
    const inv = await S.invoices.get(b.id);
    if (!inv || inv.clientId !== c.id || !VISIBLE.includes(inv.status)) throw new S.Problem(404, 'not_found');
    if (inv.status !== 'sent') throw new S.Problem(409, 'paid');
    inv.notice = { at: S.now(), reference: clean(b.reference, 120) };
    await S.invoices.save(inv);
    return { invoice: pick(inv, INVOICE) };
  },
});
