/* Checks accounts, orders and invoices against a throwaway database:  node tools/test-shop.mjs */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = mkdtempSync(join(tmpdir(), 'r2y-')), PORT = 3199, base = `http://127.0.0.1:${PORT}`;
const server = spawn(process.execPath, [fileURLToPath(new URL('./dev.mjs', import.meta.url))], { env: { ...process.env, PORT, R2Y_DB: join(dir, 'db.json'), ADMIN_PASSWORD: 'test-admin' }, stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((ok, no) => { server.stdout.once('data', ok); server.once('exit', () => no(new Error('The local server did not start'))); });
let fails = 0, n = 0;
const is = (what, got, want) => { n += 1; if (JSON.stringify(got) !== JSON.stringify(want)) { fails += 1; console.log(`FAIL ${what}: got ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`); } };
function person() {
  let cookie = '';
  const call = async (path, b, ip) => {
    const r = await fetch(base + path, { method: b ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', cookie, ...(ip && { 'x-forwarded-for': ip }) }, body: b && JSON.stringify(b) });
    const set = r.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return { code: r.status, set, ...(await r.json()) };
  };
  return Object.assign(call, { get cookie() { return cookie; }, set cookie(v) { cookie = v; } });
}
try {
  const amina = person(), karim = person(), admin = person(), nobody = person();
  const acc = '/api/account', shop = '/api/admin/shop';
  // accounts
  is('short password', (await amina(acc, { action: 'register', name: 'Amina', email: 'a@x.test', password: 'short' })).error, 'password');
  is('bad email', (await amina(acc, { action: 'register', name: 'Amina', email: 'nope', password: 'long enough' })).error, 'email');
  const reg = await amina(acc, { action: 'register', name: 'Amina', email: 'A@x.test', password: 'long enough', phone: '+212600', address: 'Casablanca' });
  is('sign up', reg.client.email, 'a@x.test');
  is('no password sent back', JSON.stringify(reg).includes('password'), false);
  is('cookie protected', /HttpOnly; SameSite=Lax/.test(reg.set), true);
  is('same email twice', (await nobody(acc, { action: 'register', name: 'Fake', email: 'a@x.test', password: 'long enough' })).error, 'email_taken');
  await karim(acc, { action: 'register', name: 'Karim', email: 'k@x.test', password: 'long enough 2' });
  is('wrong password', (await nobody(acc, { action: 'login', email: 'a@x.test', password: 'wrong' })).error, 'wrong_login');
  is('unknown email, same answer', (await nobody(acc, { action: 'login', email: 'zz@x.test', password: 'wrong' })).error, 'wrong_login');
  is('built-in names are not actions', (await nobody(acc, { action: 'constructor' })).error, 'action');
  is('portal needs sign-in', (await nobody('/api/portal')).code, 401);
  is('admin needs sign-in', (await amina(shop)).code, 401);
  is('admin action needs sign-in', (await amina(shop, { action: 'saveSettings' })).code, 401);
  const forged = person(); forged.cookie = amina.cookie.replace('r2y_client', 'r2y_admin');
  is('client session is no admin session', (await forged(shop)).code, 401);
  is('files in /api/_ are closed', (await nobody('/api/_shop')).code, 404);
  is('database is closed', (await nobody('/__db', ['GET', 'x'])).code, 401);
  // admin
  is('admin sign-in', (await admin('/api/admin/login', { password: 'test-admin' })).code, 200);
  const all = await admin(shop), A = all.clients.find((c) => c.name === 'Amina'), K = all.clients.find((c) => c.name === 'Karim');
  is('password hash never leaves', JSON.stringify(all).includes('"password"'), false);
  // orders
  is('order needs a product', (await admin(shop, { action: 'saveOrder', clientId: A.id })).error, 'title');
  is('unsafe tracking link', (await admin(shop, { action: 'saveOrder', clientId: A.id, title: 'x', trackingUrl: 'javascript:alert(1)' })).error, 'url');
  const o = (await admin(shop, { action: 'saveOrder', clientId: A.id, title: 'Lamps', mode: 'sea' })).order;
  is('order number', /^R2Y-\d{4}-0001$/.test(o.no), true);
  await admin(shop, { action: 'orderStatus', id: o.id, status: 'shipped', location: 'Shenzhen' });
  is('unknown stage', (await admin(shop, { action: 'orderStatus', id: o.id, status: 'teleported' })).error, 'status');
  await admin(shop, { action: 'orderStatus', id: o.id, status: 'delivered' });
  is('undo a stage', (await admin(shop, { action: 'undoStatus', id: o.id })).order.status, 'shipped');
  // invoices
  const draft = { action: 'saveInvoice', clientId: A.id, orderId: o.id, to: { name: 'Amina', phone: '+212600', address: 'Casablanca' }, items: [{ description: 'Lamps', quantity: 3, price: 0.1 }, { description: 'Bulbs', quantity: '1000', price: '1.15' }], service: '99.99', shipping: 250, currency: 'EUR', date: '2026-12-26' };
  is('minus amounts refused', (await admin(shop, { ...draft, shipping: -5 })).error, 'amount');
  is('order of another client refused', (await admin(shop, { ...draft, clientId: K.id })).error, 'order');
  let inv = (await admin(shop, draft)).invoice;
  is('total', [inv.subtotal, inv.total, inv.status], [115030, 150029, 'draft']);
  is('draft hidden from client', (await amina('/api/portal')).invoices, []);
  is('draft page closed to client', (await amina(`/api/invoice?id=${inv.id}`)).code, 404);
  is('no bank, no sending', (await admin(shop, { action: 'sendInvoice', id: inv.id })).error, 'no_bank');
  await admin(shop, { action: 'saveSettings', company: all.settings.company, bank: { accountName: 'R2Y', bankName: 'Test Bank', accountNumber: '000-111' } });
  is('send', (await admin(shop, { action: 'sendInvoice', id: inv.id })).invoice.status, 'sent');
  is('sent invoice locked', (await admin(shop, { ...draft, id: inv.id })).error, 'not_draft');
  is('sent invoice cannot be deleted', (await admin(shop, { action: 'deleteInvoice', id: inv.id })).error, 'not_draft');
  await admin(shop, { action: 'saveSettings', company: all.settings.company, bank: { accountName: 'R2Y', bankName: 'Other Bank', accountNumber: '999' } });
  is('sent invoice keeps its bank', (await amina(`/api/invoice?id=${inv.id}`)).invoice.bank.bankName, 'Test Bank');
  // privacy between clients
  const mine = await amina('/api/portal'), other = await karim('/api/portal');
  is('client sees own records', [mine.orders.length, mine.invoices.length], [1, 1]);
  is('other client sees nothing', [other.orders, other.invoices], [[], []]);
  is('other client cannot open it', (await karim(`/api/invoice?id=${inv.id}`)).code, 404);
  is('other client cannot report payment', (await karim('/api/portal', { id: inv.id })).code, 404);
  // payment
  is('client reports payment', (await amina('/api/portal', { id: inv.id, reference: 'TT-1' })).invoice.notice.reference, 'TT-1');
  is('still unpaid until the admin confirms', (await amina('/api/portal')).invoices[0].status, 'sent');
  inv = (await admin(shop, { action: 'invoiceStatus', id: inv.id, status: 'paid', paidAt: '2026-12-27' })).invoice;
  is('paid', [inv.status, inv.paidAt], ['paid', '2026-12-27']);
  is('paid cannot go to draft', (await admin(shop, { action: 'invoiceStatus', id: inv.id, status: 'draft' })).error, 'status');
  is('client with records is kept', (await admin(shop, { action: 'deleteClient', id: A.id })).error, 'in_use');
  // links and passwords
  const { token } = await admin(shop, { action: 'clientLink', id: A.id }), phone = person();
  is('link sets password', (await phone(acc, { action: 'set', token, password: 'brand new one' })).client.name, 'Amina');
  is('link works once', (await nobody(acc, { action: 'set', token, password: 'brand new two' })).error, 'link');
  is('old session ended', (await amina(acc)).client, null);
  is('old password ended', (await nobody(acc, { action: 'login', email: 'a@x.test', password: 'long enough' })).error, 'wrong_login');
  is('change needs current password', (await phone(acc, { action: 'password', current: 'no', password: 'something else' })).error, 'wrong_password');
  const copy = person(); copy.cookie = phone.cookie;
  await phone(acc, { action: 'logout' });
  is('signed-out session is dead', (await copy(acc)).client, null);
  await admin(shop, { action: 'saveClient', id: K.id, name: 'Karim B', email: 'karim@x.test' });
  is('email moved', (await nobody(acc, { action: 'login', email: 'karim@x.test', password: 'long enough 2' })).client.name, 'Karim B');
  is('client without records removed', (await admin(shop, { action: 'deleteClient', id: K.id })).ok, true);
  let last; for (let i = 0; i < 11; i += 1) last = await person()(acc, { action: 'login', email: 'a@x.test', password: 'guess' }, `10.0.0.${i}`);
  is('guessing is stopped', last.error, 'rate');
  // contact form still works
  is('contact form', (await nobody('/api/contact', { name: 'Test', email: 't@x.test', message: 'a long enough message' })).ok, true);
  is('message arrives', (await admin('/api/admin/messages')).messages.length, 1);
  is('no readable password stored', /long enough|brand new/.test(readFileSync(join(dir, 'db.json'), 'utf8').replace('a long enough message', '')), false);
} catch (e) { fails += 1; console.error(e); } finally { server.kill(); rmSync(dir, { recursive: true, force: true }); }
console.log(`${n - fails} of ${n} checks passed`);
process.exit(fails ? 1 : 0);
