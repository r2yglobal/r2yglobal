// /api/account: client sign-up, sign-in and details
//   GET  -> { client | null }
//   POST -> { action: 'register' | 'login' | 'logout' | 'set' | 'profile' | 'password', … }
const { store, readBody, clientIp, clean } = require('./_lib');
const S = require('./_shop');

async function limit(name, value, max) {
  if (await store.limited(`${name}:${S.digest(value).slice(0, 16)}`, max, 900)) throw new S.Problem(429, 'rate');
}
async function signedIn(req) {
  const c = await S.currentClient(req);
  if (!c) throw new S.Problem(401, 'unauthorized');
  return c;
}

const actions = {
  async register(b, req, res) {
    if (b.website) throw new S.Problem(400, 'name'); // hidden field: only robots fill it
    await limit('signup', clientIp(req), 6);
    const password = await S.hashPassword(b.password);
    const c = await S.createClient(b, { password, source: 'website' });
    await S.startSession(res, c);
    return { client: S.publicClient(c) };
  },
  async login(b, req, res) {
    const email = clean(b.email, 160).toLowerCase();
    await limit('clogin', clientIp(req), 20);
    await limit('clogin-e', email, 10);
    const c = await S.clientByEmail(email);
    if (!(await S.checkPassword(b.password, c && c.password))) throw new S.Problem(401, 'wrong_login');
    await S.startSession(res, c);
    return { client: S.publicClient(c) };
  },
  async logout(b, req, res) { await S.endSession(req, res); return {}; },
  // One-time link made by the admin: first password, or a forgotten one
  async set(b, req, res) {
    await limit('setpw', clientIp(req), 20);
    const password = await S.hashPassword(b.password);
    const c = await S.useLink(b.token);
    if (!c) throw new S.Problem(400, 'link');
    c.password = password; c.version += 1;
    await S.clients.save(c);
    await S.startSession(res, c);
    return { client: S.publicClient(c) };
  },
  async profile(b, req) {
    const c = Object.assign(await signedIn(req), S.profile(b));
    await S.clients.save(c);
    return { client: S.publicClient(c) };
  },
  async password(b, req, res) {
    const c = await signedIn(req);
    await limit('chpw', c.id, 10);
    if (!(await S.checkPassword(b.current, c.password))) throw new S.Problem(400, 'wrong_password');
    c.password = await S.hashPassword(b.password); c.version += 1;
    await S.clients.save(c);
    await S.startSession(res, c);
    return {};
  },
};

module.exports = S.handler({
  async GET(req) { const c = await S.currentClient(req); return { client: c && S.publicClient(c) }; },
  async POST(req, res) {
    const b = await readBody(req);
    if (!Object.hasOwn(actions, b.action)) throw new S.Problem(400, 'action');
    return actions[b.action](b, req, res);
  },
});
