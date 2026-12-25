/* Client account: sign in, orders and tracking, invoices, details. */
(function () {
  'use strict';
  const P = window.R2Y_PORTAL, { esc, STAGES } = P, lang = document.documentElement.lang, t = P.t(lang);
  const root = document.getElementById('portal'), WA = root.dataset.whatsapp;
  const home = lang === 'en' ? '' : `/${lang}`;
  const money = (c, cur) => `<bdi>${esc(P.money(c, cur, lang))}</bdi>`, day = (d) => esc(P.day(d, lang));
  let data = null, filter = 'active', setToken = '';

  async function api(path, body) {
    try {
      const r = await fetch(path, { credentials: 'same-origin', method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
      return await r.json();
    } catch (_) { return { ok: false, error: 'server' }; }
  }
  const problem = (code) => { const s = t(`e.${code}`); return s === `e.${code}` ? t('e.server') : s; };

  /* ---------- pieces ---------- */
  const field = (id, name, type, o = {}) => `<div class="field${o.full ? ' field--full' : ''}"><label for="${id}">${esc(t(`f.${o.label || name}`))}${o.optional ? ` <small>(${esc(t('f.optional'))})</small>` : ''}</label>
    <input id="${id}" name="${name}" type="${type}" value="${esc(o.value)}"${o.auto ? ` autocomplete="${o.auto}"` : ''}${o.optional ? '' : ' required'}${type === 'email' || type === 'tel' ? ' dir="ltr"' : ''}${o.min ? ` minlength="8" aria-describedby="${id}-h"` : ''}>${o.min ? `<small class="pt-hint" id="${id}-h">${esc(t('f.pwhint'))}</small>` : ''}</div>`;
  const alertBox = '<p class="form-alert" role="alert" hidden></p>';
  const pill = (state, text) => `<span class="pt-pill pt-pill--${state}">${esc(text)}</span>`;
  const orderPill = (o) => pill(o.status === 'delivered' ? 'paid' : o.status === 'cancelled' ? 'cancelled' : 'on', t(`s.${o.status}`));
  const invoicePill = (i) => { const s = P.state(i); return pill(s, t(`st.${s}`)); };
  const invoiceUrl = (i) => `/invoice?id=${encodeURIComponent(i.id)}&lang=${lang}`;
  const place = (o) => [o.origin, o.destination].filter(Boolean).map(esc).join(` <span class="pt-to" aria-hidden="true"></span> `);

  // The route: seven stops from order to delivery
  function route(o, labels) {
    if (o.status === 'cancelled') return '';
    const at = STAGES.indexOf(o.status);
    return `<ol class="pt-route${labels ? ' pt-route--full' : ''}" style="--at:${at / (STAGES.length - 1)}" aria-label="${esc(t('o.history'))}: ${esc(t(`s.${o.status}`))}">${STAGES.map((s, i) => `<li class="${i < at ? 'is-done' : i === at ? 'is-now' : ''}"${i === at ? ' aria-current="step"' : ''}><i></i>${labels ? `<span>${esc(t(`s.${s}`))}</span>` : ''}</li>`).join('')}</ol>`;
  }
  const orderCard = (o) => `<li><a class="pt-order" href="#order/${esc(o.id)}">
      <span class="pt-order__top"><b>${esc(o.title)}</b>${orderPill(o)}</span>
      <span class="pt-order__sub"><bdi>${esc(o.no)}</bdi>${place(o) ? `<span>${place(o)}</span>` : ''}${o.eta && o.status !== 'delivered' && o.status !== 'cancelled' ? `<span>${esc(t('o.eta'))}: ${day(o.eta)}</span>` : ''}</span>
      ${route(o)}</a></li>`;
  const invoiceRow = (i) => `<li><a class="pt-inv" href="${invoiceUrl(i)}"><span class="pt-inv__no"><bdi>${esc(i.no)}</bdi><small>${day(i.date)}${i.due && i.status === 'sent' ? ` · ${esc(t('i.due'))} ${day(i.due)}` : ''}</small></span>${invoicePill(i)}<b>${money(i.total, i.currency)}</b><span class="pt-inv__go">${esc(t(i.status === 'sent' && !i.notice ? 'i.view' : 'i.open'))}</span></a></li>`;
  const empty = (k, action) => `<div class="pt-empty"><h2>${esc(t(k))}</h2><p>${esc(t(`${k}.d`))}</p>${action || ''}</div>`;
  const quote = `<a class="btn" href="${home}/contact">${esc(t('o.ask'))}</a>`;

  /* ---------- signed out ---------- */
  function gate(kind, note) {
    const forms = {
      login: `<form data-do="login">${field('p-email', 'email', 'email', { auto: 'username' })}${field('p-pw', 'password', 'password', { auto: 'current-password' })}${alertBox}<button class="btn">${esc(t('in.go'))}</button></form>
        <p class="pt-switch">${esc(t('in.no'))} <a href="#signup">${esc(t('up.go'))}</a></p><p class="pt-hint"><a href="${WA}" target="_blank" rel="noopener">${esc(t('in.forgot'))}</a></p>`,
      signup: `<form data-do="register"><div class="form-grid">${field('p-name', 'name', 'text', { auto: 'name' })}${field('p-company', 'company', 'text', { auto: 'organization', optional: true })}${field('p-email', 'email', 'email', { auto: 'email' })}${field('p-phone', 'phone', 'tel', { auto: 'tel' })}${field('p-address', 'address', 'text', { auto: 'street-address', optional: true })}${field('p-country', 'country', 'text', { auto: 'country-name', optional: true })}${field('p-pw', 'password', 'password', { auto: 'new-password', min: true, full: true })}</div>
        <div class="hp" aria-hidden="true"><label for="p-website">Website</label><input id="p-website" name="website" tabindex="-1" autocomplete="off"></div>${alertBox}<button class="btn">${esc(t('up.go'))}</button></form><p class="pt-switch">${esc(t('up.have'))} <a href="#login">${esc(t('in.go'))}</a></p>`,
      set: `<form data-do="set">${field('p-pw', 'password', 'password', { auto: 'new-password', min: true })}${alertBox}<button class="btn">${esc(t('set.go'))}</button></form>`,
    };
    const [title, lead] = { login: ['in.title', 'in.lead'], signup: ['up.title', 'in.lead'], set: ['set.title', 'set.lead'] }[kind];
    root.innerHTML = `<div class="pt-gate"><div class="pt-gate__intro"><h1>${esc(t(title))}</h1><p class="lead">${esc(t(lead))}</p>${route({ status: 'shipped' }, true)}</div><div class="form-card">${forms[kind]}</div></div>`;
    if (note) showAlert(root.querySelector('form'), note);
  }
  function showAlert(form, text) { const a = form.querySelector('.form-alert'); a.textContent = text; a.hidden = !text; }

  /* ---------- signed in ---------- */
  function overview() {
    const o = data.orders, prep = ['processing', 'production', 'quality'], count = (f) => o.filter(f).length;
    const due = data.invoices.filter((i) => i.status === 'sent' && !i.notice), sums = {};
    due.forEach((i) => { sums[i.currency] = (sums[i.currency] || 0) + i.total; });
    const nums = [['n.total', o.length], ['n.prep', count((x) => prep.includes(x.status))], ['n.ship', count((x) => ['shipped', 'customs', 'delivery'].includes(x.status))], ['n.done', count((x) => x.status === 'delivered')]];
    return `<dl class="pt-nums">${nums.map(([k, n]) => `<div><dt>${esc(t(k))}</dt><dd>${n}</dd></div>`).join('')}</dl>
      <section class="pt-due${due.length ? ' is-due' : ''}"><div><h2>${esc(t('due.t'))}</h2>${due.length ? `<p class="pt-due__sum">${Object.entries(sums).map(([c, n]) => money(n, c)).join('<br>')}</p>` : `<p>${esc(t('due.none'))}</p>`}</div>${due.length ? `<ul class="pt-list">${due.slice(0, 3).map(invoiceRow).join('')}</ul>` : ''}</section>
      ${o.length ? `<section><div class="pt-head"><h2>${esc(t('recent'))}</h2>${o.length > 3 ? `<a class="text-link" href="#orders">${esc(t('all'))}</a>` : ''}</div><ul class="pt-list">${o.slice(0, 3).map(orderCard).join('')}</ul></section>` : empty('o.none', quote)}`;
  }
  function ordersView() {
    if (!data.orders.length) return empty('o.none', quote);
    const tests = { active: (o) => !['delivered', 'cancelled'].includes(o.status), delivered: (o) => o.status === 'delivered', all: () => true };
    const list = data.orders.filter(tests[filter]);
    return `<div class="chips">${[['active', 'o.active'], ['delivered', 'n.done'], ['all', 'o.all']].map(([k, l]) => `<button type="button" class="chip" data-filter="${k}" aria-pressed="${k === filter}">${esc(t(l))} ${data.orders.filter(tests[k]).length}</button>`).join('')}</div>
      <ul class="pt-list">${list.map(orderCard).join('') || `<li class="pt-none">${esc(t('o.nomatch'))}</li>`}</ul>`;
  }
  function orderView(id) {
    const o = data.orders.find((x) => x.id === id);
    if (!o) return `<p class="pt-none">${esc(t('e.not_found'))}</p>`;
    const facts = [['o.qty', o.quantity], ['o.mode', t(`m.${o.mode}`)], ['o.from', o.origin], ['o.to', o.destination], ['o.carrier', o.carrier], ['o.track', o.trackingNumber], ['o.eta', o.status === 'delivered' ? '' : P.day(o.eta, lang)]].filter(([, v]) => v);
    const inv = data.invoices.filter((i) => i.orderId === o.id);
    return `<a class="pt-back" href="#orders">${esc(t('o.back'))}</a>
      <div class="pt-head"><div><h2>${esc(o.title)}</h2><p class="pt-muted"><bdi>${esc(o.no)}</bdi></p></div>${orderPill(o)}</div>${route(o, true)}
      <div class="pt-cols"><section><h3>${esc(t('o.history'))}</h3><ol class="pt-log">${[...o.history].reverse().map((h) => `<li><b>${esc(t(`s.${h.status}`))}</b><time>${day(h.at)}${h.location ? ` · ${esc(h.location)}` : ''}</time>${h.note ? `<p dir="auto">${esc(h.note)}</p>` : ''}</li>`).join('')}</ol></section>
      <section><dl class="pt-facts">${facts.map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd><bdi>${esc(v)}</bdi></dd></div>`).join('')}</dl>${o.note ? `<div class="pt-note"><b>${esc(t('o.note'))}</b><p dir="auto">${esc(o.note)}</p></div>` : ''}
        <div class="btn-row">${o.trackingUrl ? `<a class="btn" href="${esc(o.trackingUrl)}" target="_blank" rel="noopener noreferrer">${esc(t('o.trackgo'))}</a>` : ''}<a class="btn btn--ghost" href="${WA}?text=${encodeURIComponent(t('o.wa', o.no))}" target="_blank" rel="noopener">${esc(t('o.help'))}</a></div></section></div>
      ${inv.length ? `<section><h3>${esc(t('o.invoices'))}</h3><ul class="pt-list">${inv.map(invoiceRow).join('')}</ul></section>` : ''}`;
  }
  const invoicesView = () => (data.invoices.length ? `<ul class="pt-list">${data.invoices.map(invoiceRow).join('')}</ul>` : empty('i.none'));
  function detailsView() {
    const c = data.client;
    return `<div class="pt-cols"><form class="form-card" data-do="profile"><h2>${esc(t('t.details'))}</h2><p class="pt-muted">${esc(t('d.lead'))}</p><div class="form-grid">${field('d-name', 'name', 'text', { value: c.name, auto: 'name' })}${field('d-company', 'company', 'text', { value: c.company, auto: 'organization', optional: true })}${field('d-phone', 'phone', 'tel', { value: c.phone, auto: 'tel' })}${field('d-country', 'country', 'text', { value: c.country, auto: 'country-name', optional: true })}${field('d-address', 'address', 'text', { value: c.address, auto: 'street-address', optional: true, full: true })}</div>
        <p class="pt-hint"><bdi>${esc(c.email)}</bdi><br>${esc(t('d.email'))}</p>${alertBox}<button class="btn">${esc(t('d.save'))}</button></form>
      <form class="form-card" data-do="password"><h2>${esc(t('d.pw'))}</h2><input type="text" autocomplete="username" value="${esc(c.email)}" hidden>${field('d-cur', 'current', 'password', { auto: 'current-password' })}${field('d-new', 'password', 'password', { auto: 'new-password', min: true, label: 'new' })}${alertBox}<button class="btn">${esc(t('d.pw'))}</button></form></div>`;
  }

  function draw(focus) {
    const [view, id] = location.hash.slice(1).split('/');
    if (!data) { gate(setToken ? 'set' : view === 'signup' ? 'signup' : 'login'); return; }
    const views = { orders: ordersView, order: () => orderView(id), invoices: invoicesView, details: detailsView }, on = views[view] ? view : 'home';
    const due = data.invoices.filter((i) => i.status === 'sent' && !i.notice).length;
    root.innerHTML = `<div class="pt-app"><header class="pt-top"><h1 tabindex="-1">${esc(t('hello', data.client.name.split(' ')[0]))}</h1><button type="button" class="pt-out" data-out>${esc(t('out'))}</button></header>
      <nav class="pt-tabs" aria-label="${esc(t('t.home'))}">${['home', 'orders', 'invoices', 'details'].map((k) => `<a href="#${k}"${k === on || (k === 'orders' && on === 'order') ? ' aria-current="page"' : ''}>${esc(t(`t.${k}`))}${k === 'invoices' && due ? ` <b>${due}</b>` : ''}</a>`).join('')}</nav>
      <div class="pt-body">${(views[on] || overview)()}</div></div>`;
    if (focus) { scrollTo(0, 0); root.querySelector('h1').focus({ preventScroll: true }); }
  }
  async function load() {
    const r = await api('/api/portal');
    data = r.ok ? r : null;
    if (!r.ok && r.error !== 'unauthorized') { gate('login', problem(r.error)); return; }
    draw();
  }
  function toast(text) { const e = document.getElementById('pt-toast'); e.textContent = text; e.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => { e.hidden = true; }, 2600); }

  /* ---------- events ---------- */
  root.addEventListener('submit', async (e) => {
    const form = e.target, action = form.dataset.do;
    e.preventDefault();
    const btn = form.querySelector('button.btn');
    showAlert(form, ''); btn.disabled = true;
    const r = await api('/api/account', { ...Object.fromEntries(new FormData(form)), action, lang, ...(action === 'set' && { token: setToken }) });
    btn.disabled = false;
    if (!r.ok) {
      if (r.error === 'unauthorized') { data = null; draw(); return; }
      showAlert(form, problem(r.error)); return;
    }
    if (action === 'profile') { data.client = r.client; draw(); toast(t('d.saved')); return; }
    if (action === 'password') { form.reset(); toast(t('d.pwsaved')); return; }
    setToken = '';
    if (!/^#(order|invoices|details)/.test(location.hash)) history.replaceState(null, '', '#home');
    await load(); scrollTo(0, 0);
  });
  root.addEventListener('click', async (e) => {
    const f = e.target.closest('[data-filter]');
    if (f) { filter = f.dataset.filter; draw(); root.querySelector(`[data-filter="${filter}"]`).focus(); return; }
    if (e.target.closest('[data-out]')) { await api('/api/account', { action: 'logout' }); data = null; history.replaceState(null, '', location.pathname); draw(); scrollTo(0, 0); }
  });
  function readLink() {
    const m = location.hash.match(/^#set=([\w-]{20,})$/);
    if (m) { setToken = m[1]; data = null; history.replaceState(null, '', location.pathname); } // keep the secret out of the address bar
    return Boolean(m);
  }
  addEventListener('hashchange', () => { readLink(); draw(true); });
  addEventListener('pageshow', (e) => { if (e.persisted) load(); }); // back from an invoice: show its new status
  if (readLink()) draw(); else load();
})();
