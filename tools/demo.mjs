/* Fills the LOCAL preview with sample records (never the live site). Start tools/dev.mjs first:  node tools/demo.mjs */
const BASE = 'http://127.0.0.1:3000';
const DEMO = { name: 'Demo Client', company: 'Sample Trading', email: 'client@example.test', password: 'demo-client-1', phone: '+212 600 000 000', address: '12 Sample Street, Casablanca', country: 'Morocco', lang: 'en' };
let cookie = '';
const post = async (path, body) => {
  const r = await fetch(BASE + path, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(body) });
  const d = await r.json(); if (!d.ok) throw new Error(`${body.action || path}: ${d.error}`);
  return { d, set: (r.headers.get('set-cookie') || '').split(';')[0] };
};
const { client } = (await post('/api/account', { ...DEMO, action: 'register' })).d;
cookie = (await post('/api/admin/login', { password: process.env.ADMIN_PASSWORD || 'admin123' })).set;
const shop = async (action, body) => (await post('/api/admin/shop', { ...body, action })).d;
const { settings } = await (await fetch(`${BASE}/api/admin/shop`, { headers: { cookie } })).json();
await shop('saveSettings', { company: settings.company, bank: { accountName: 'R2Y GLOBAL LIMITED', bankName: 'SAMPLE BANK (replace in Settings)', accountNumber: '000-000000-000', swift: 'SAMPLEXX' } });
const order = async (o, stages) => {
  const { order: x } = await shop('saveOrder', { clientId: client.id, origin: 'Shenzhen, China', destination: 'Casablanca, Morocco', ...o });
  for (const [status, location, note] of stages) await shop('orderStatus', { id: x.id, status, location, note });
  return x;
};
const a = await order({ title: 'LED desk lamps', quantity: '1,200 pcs', mode: 'sea', carrier: 'Sample Line', trackingNumber: 'SMPL1234567', eta: '2027-01-28' }, [['production', 'Zhongshan'], ['quality', 'Shenzhen', 'Sample photos will be shared on WhatsApp.'], ['shipped', 'Yantian port', 'Container loaded.']]);
await order({ title: 'Kitchen storage boxes', quantity: '3,000 pcs', mode: 'sea', eta: '2027-02-20' }, [['production', 'Yiwu']]);
const c = await order({ title: 'Phone accessories, first order', quantity: '500 pcs', mode: 'air' }, [['shipped', 'Shenzhen airport'], ['delivered', 'Casablanca']]);
const bill = async (o, items, service, shipping, extra) => (await shop('saveInvoice', { clientId: client.id, orderId: o.id, to: { ...DEMO, address: `${DEMO.address}, ${DEMO.country}` }, items, service, shipping, currency: 'USD', lang: 'en', ...extra })).invoice;
const i1 = await bill(a, [{ description: 'LED desk lamps', quantity: 1200, price: 4.35 }], 420, 980, { due: '2027-01-10', note: 'Sample invoice for the local preview.' });
const i2 = await bill(c, [{ description: 'Phone accessories', quantity: 500, price: 1.9 }], 95, 310, {});
for (const i of [i1, i2]) await shop('sendInvoice', { id: i.id });
await shop('invoiceStatus', { id: i2.id, status: 'paid' });
console.log('Sample client, 3 orders and 2 invoices added to the local preview');
