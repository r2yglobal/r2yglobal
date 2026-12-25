// /api/admin/shop (admin session required)
//   GET  -> { clients, orders, invoices, settings }
//   POST -> { action, … } see the list below
const { isAuthed, readBody, clean } = require('../_lib');
const S = require('../_shop');
const mail = require('../_mail');

const need = async (tbl, id) => { const row = await tbl.get(id); if (!row) throw new S.Problem(404, 'not_found'); return row; };
const adminClient = ({ password, version, ...c }) => ({ ...c, hasPassword: Boolean(password) });

const actions = {
  /* ---- clients ---- */
  async saveClient(b) {
    if (!b.id) return { client: adminClient(await S.createClient(b, { source: 'admin' })) };
    const c = await need(S.clients, b.id), email = S.emailOf(b.email), p = S.profile(b);
    if (email !== c.email) {
      if (!(await S.claimEmail(email, c.id))) throw new S.Problem(409, 'email_taken');
      await S.freeEmail(c.email);
    }
    return { client: adminClient(await S.clients.save(Object.assign(c, p, { email }))) };
  },
  async clientLink(b) { const c = await need(S.clients, b.id); return { token: await S.createLink(c.id), days: S.LINK_DAYS }; },
  async deleteClient(b) {
    const c = await need(S.clients, b.id);
    const [orders, invoices] = await Promise.all([S.orders.all(), S.invoices.all()]);
    if ([...orders, ...invoices].some((x) => x.clientId === c.id)) throw new S.Problem(409, 'in_use');
    await S.clients.remove(c.id); await S.freeEmail(c.email);
    return {};
  },

  /* ---- orders ---- */
  async saveOrder(b) {
    const old = b.id ? await need(S.orders, b.id) : null;
    const client = await need(S.clients, b.clientId);
    const o = {
      ...old, clientId: client.id, title: clean(b.title, 200), quantity: clean(b.quantity, 80),
      mode: S.MODES.includes(b.mode) ? b.mode : 'sea', origin: clean(b.origin, 120), destination: clean(b.destination, 120),
      carrier: clean(b.carrier, 120), trackingNumber: clean(b.trackingNumber, 120), trackingUrl: S.https(b.trackingUrl),
      eta: S.dateOr(b.eta, ''), note: clean(b.note, 1000), updatedAt: S.now(),
    };
    if (!o.title) throw new S.Problem(400, 'title');
    if (!old) Object.assign(o, { id: S.newId(), no: await S.nextNumber('R2Y'), createdAt: S.now(), status: 'processing', history: [{ status: 'processing', at: S.now(), note: '', location: '' }] });
    await S.orders.save(o);
    return { order: o, emailed: b.email ? await mail[old ? 'orderEdited' : 'orderMoved'](client, o) : 'no' };
  },
  async orderStatus(b) {
    const o = await need(S.orders, b.id);
    if (![...S.STAGES, 'cancelled'].includes(b.status)) throw new S.Problem(400, 'status');
    o.status = b.status;
    o.history.push({ status: b.status, at: S.now(), note: clean(b.note, 300), location: clean(b.location, 120) });
    o.updatedAt = S.now();
    await S.orders.save(o);
    return { order: o, emailed: b.email ? await mail.orderMoved(await S.clients.get(o.clientId), o) : 'no' };
  },
  // Only for orders that never started: a client's request, or a cancelled order without invoices
  async deleteOrder(b) {
    const o = await need(S.orders, b.id);
    if (!['requested', 'cancelled'].includes(o.status)) throw new S.Problem(409, 'started');
    if ((await S.invoices.all()).some((i) => i.orderId === o.id)) throw new S.Problem(409, 'has_invoice');
    await S.orders.remove(o.id);
    await Promise.all((o.pictures || []).map(S.pictures.remove));
    return {};
  },
  async undoStatus(b) {
    const o = await need(S.orders, b.id);
    if (o.history.length < 2) throw new S.Problem(409, 'status');
    o.history.pop(); o.status = o.history.at(-1).status; o.updatedAt = S.now();
    return { order: await S.orders.save(o) };
  },

  /* ---- invoices ---- */
  async saveInvoice(b) {
    const old = b.id ? await need(S.invoices, b.id) : null;
    if (old && old.status !== 'draft') throw new S.Problem(409, 'not_draft');
    const client = await need(S.clients, b.clientId);
    const order = b.orderId ? await need(S.orders, b.orderId) : null;
    if (order && order.clientId !== client.id) throw new S.Problem(400, 'order');
    const items = (Array.isArray(b.items) ? b.items : []).slice(0, 40).map((i) => {
      const it = { description: clean(i.description, 300), quantity: Number(i.quantity === '' || i.quantity == null ? 1 : i.quantity), price: S.cents(i.price) };
      if (!Number.isFinite(it.quantity) || it.quantity <= 0 || it.quantity > 1e9) throw new S.Problem(400, 'quantity');
      return { ...it, amount: Math.round(it.quantity * it.price) };
    }).filter((i) => i.description || i.price);
    if (items.some((i) => !i.description)) throw new S.Problem(400, 'description');
    const service = S.cents(b.service), shipping = S.cents(b.shipping);
    const subtotal = items.reduce((n, i) => n + i.amount, 0), today = S.now().slice(0, 10);
    const to = b.to || {};
    const inv = {
      ...old, clientId: client.id, orderId: order ? order.id : '', orderNo: order ? order.no : '',
      to: {
        name: clean(to.name, 120) || client.name, company: clean(to.company, 120), phone: clean(to.phone, 40),
        email: clean(to.email, 160), address: clean(to.address, 300),
      },
      items, service, shipping, subtotal, total: subtotal + service + shipping,
      currency: S.CURRENCIES.includes(b.currency) ? b.currency : 'USD', lang: ['en', 'fr', 'ar'].includes(b.lang) ? b.lang : 'en',
      date: S.dateOr(b.date, today), due: S.dateOr(b.due, ''), note: clean(b.note, 1000), payUrl: S.https(b.payUrl), updatedAt: S.now(),
    };
    if (!old) Object.assign(inv, { id: S.newId(), no: await S.nextNumber('INV'), createdAt: S.now(), status: 'draft' });
    return { invoice: await S.invoices.save(inv) };
  },
  async sendInvoice(b) {
    const inv = await need(S.invoices, b.id), s = await S.settings();
    if (inv.status !== 'draft') throw new S.Problem(409, 'not_draft');
    if (inv.total <= 0) throw new S.Problem(400, 'total');
    if (!S.hasBank(s.bank) && !inv.payUrl) throw new S.Problem(400, 'no_bank');
    await S.invoices.save(Object.assign(inv, { status: 'sent', sentAt: S.now(), company: s.company, bank: s.bank }));
    const c = await S.clients.get(inv.clientId);
    return { invoice: inv, emailed: await mail.invoiceReady(c && { ...c, name: inv.to.name }, inv) };
  },
  async invoiceStatus(b) {
    const inv = await need(S.invoices, b.id), move = `${inv.status}>${b.status}`;
    if (move === 'sent>paid') Object.assign(inv, { paidAt: S.dateOr(b.paidAt, S.now().slice(0, 10)), payment: clean(b.reference, 120) });
    else if (move === 'paid>sent') { delete inv.paidAt; delete inv.payment; }
    else if (move === 'sent>draft') { ['sentAt', 'company', 'bank', 'notice'].forEach((k) => delete inv[k]); }
    else if (!['sent>cancelled', 'draft>cancelled'].includes(move)) throw new S.Problem(409, 'status');
    inv.status = b.status; inv.updatedAt = S.now();
    return { invoice: await S.invoices.save(inv) };
  },
  async deleteInvoice(b) {
    const inv = await need(S.invoices, b.id);
    if (inv.status !== 'draft') throw new S.Problem(409, 'not_draft');
    await S.invoices.remove(inv.id);
    return {};
  },

  /* ---- settings ---- */
  async testMail(b) {
    const to = b.email ? S.emailOf(b.email) : mail.TEAM(), lang = ['en', 'fr', 'ar'].includes(b.lang) ? b.lang : 'en';
    const r = b.email ? await mail.sample(to, lang) : await mail.test();
    return { emailed: r.state, why: r.why, to };
  },
  async saveSettings(b) {
    const { redis } = require('../_lib');
    const take = (src, keys) => Object.fromEntries(keys.map((k) => [k, clean((src || {})[k], k === 'extra' ? 1000 : 300)]));
    const s = { company: take(b.company, Object.keys(S.COMPANY)), bank: take(b.bank, S.BANK_KEYS) };
    if (!s.company.name) throw new S.Problem(400, 'name');
    await redis(['SET', 'r2y:settings', JSON.stringify(s)]);
    return { settings: s };
  },
};

const guard = (req) => { if (!isAuthed(req)) throw new S.Problem(401, 'unauthorized'); };
module.exports = S.handler({
  async GET(req) {
    guard(req);
    const [clients, orders, invoices, settings] = await Promise.all([S.clients.all(), S.orders.all(), S.invoices.all(), S.settings()]);
    return { clients: clients.map(adminClient), orders, invoices, settings: { ...settings, hasBank: S.hasBank(settings.bank), mailOn: mail.mailOn() } };
  },
  async POST(req) {
    guard(req);
    const b = await readBody(req);
    if (!Object.hasOwn(actions, b.action)) throw new S.Problem(400, 'action');
    return actions[b.action](b);
  },
});
