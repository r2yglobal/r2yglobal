/* One invoice as an A4 page: for the client it belongs to, and for the admin. */
(function () {
  'use strict';
  const P = window.R2Y_PORTAL, { esc } = P, root = document.getElementById('invoice'), q = new URLSearchParams(location.search), id = q.get('id') || '';
  const LANGS = { en: 'EN', fr: 'FR', ar: 'ع' };
  let inv = null, admin = false, lang = LANGS[q.get('lang')] ? q.get('lang') : 'en', t = P.t(lang);

  async function api(path, body) {
    try {
      const r = await fetch(path, { credentials: 'same-origin', method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
      return await r.json();
    } catch (_) { return { ok: false, error: 'server' }; }
  }
  const money = (c) => `<bdi>${esc(P.money(c, inv.currency, lang))}</bdi>`, day = (d) => esc(P.day(d, lang));
  const lines = (...v) => v.filter(Boolean).map((x) => `<span dir="auto">${esc(x)}</span>`).join('');
  const back = () => (admin ? `/admin#invoice/${esc(inv.id)}` : `${lang === 'en' ? '' : `/${lang}`}/account#invoices`);

  function notice() {
    const s = P.state(inv);
    if (s === 'draft') return `<p class="inv-note">${esc(t('v.draft'))}</p>`;
    if (s === 'paid') return `<p class="inv-note inv-note--ok">${esc(t('v.paid', P.day(inv.paidAt, lang)))}</p>`;
    if (s === 'check' && !admin) return `<p class="inv-note">${esc(t('v.checking'))}</p>`;
    return '';
  }
  function draw() {
    t = P.t(lang);
    Object.assign(document.documentElement, { lang, dir: lang === 'ar' ? 'rtl' : 'ltr' });
    if (!inv) { root.innerHTML = `<p class="inv-msg">${esc(t('loading'))}</p>`; return; }
    document.title = `${inv.no} — ${inv.company.name}`; // also the suggested name of the PDF
    const { company: co, bank, to } = inv, canPay = inv.status === 'sent' && !admin;
    const bankRows = ['accountName', 'bankName', 'accountNumber', 'swift', 'bankCode', 'bankAddress', 'extra'].filter((k) => bank[k]);
    const hasBank = bank.bankName && bank.accountNumber;
    const sums = [['v.products', inv.subtotal], ['v.service', inv.service], ['v.shipping', inv.shipping]].filter(([, n], i) => !i || n);
    root.innerHTML = `<header class="inv-bar"><a class="inv-back" href="${back()}">${esc(t('v.back'))}</a>
        <div class="lang" role="group">${Object.entries(LANGS).map(([k, l]) => `<a href="?id=${encodeURIComponent(id)}&lang=${k}" data-lang="${k}"${k === lang ? ' aria-current="true"' : ''}>${l}</a>`).join('')}</div>
        <div class="btn-row">${canPay && inv.payUrl ? `<a class="btn" href="${esc(inv.payUrl)}" target="_blank" rel="noopener noreferrer">${esc(t('v.online'))}</a>` : ''}${canPay && !inv.notice ? `<button class="btn${inv.payUrl ? ' btn--ghost' : ''}" type="button" data-pay>${esc(t('v.did'))}</button>` : ''}<button class="btn btn--ghost" type="button" data-print>${esc(t('v.print'))}</button></div></header>
      ${notice()}
      <article class="inv">
        <header class="inv-head"><span class="logo-mark"><b>R2Y<sup>®</sup></b><small>GLOBAL</small></span><h1>${esc(t('v.invoice'))}</h1></header>
        <dl class="inv-meta">${[['v.no', inv.no], ['v.date', P.day(inv.date, lang)], ['v.due', P.day(inv.due, lang)], ['v.order', inv.orderNo]].filter(([, v]) => v).map(([k, v]) => `<div><dt>${esc(t(k))}</dt><dd><bdi>${esc(v)}</bdi></dd></div>`).join('')}</dl>
        <div class="inv-parties">
          <section><h2>${esc(t('v.from'))}</h2><b>${esc(co.name)}</b>${lines(co.address, co.phone && `\u200e${co.phone}`, co.email, co.website)}${co.registration ? `<span>${esc(t('v.reg'))} <bdi>${esc(co.registration)}</bdi></span>` : ''}</section>
          <section><h2>${esc(t('v.to'))}</h2><b dir="auto">${esc(to.name)}</b>${lines(to.company, to.address, to.phone && `\u200e${to.phone}`, to.email)}</section>
        </div>
        <table><thead><tr><th>${esc(t('v.desc'))}</th><th>${esc(t('v.qty'))}</th><th>${esc(t('v.price'))}</th><th>${esc(t('v.amount'))}</th></tr></thead>
          <tbody>${inv.items.map((i) => `<tr><td dir="auto">${esc(i.description)}</td><td>${esc(P.num(i.quantity, lang))}</td><td>${money(i.price)}</td><td>${money(i.amount)}</td></tr>`).join('')}</tbody></table>
        <dl class="inv-sums">${sums.map(([k, n]) => `<div><dt>${esc(t(k))}</dt><dd>${money(n)}</dd></div>`).join('')}<div class="inv-total"><dt>${esc(t('v.total'))}</dt><dd>${money(inv.total)}</dd></div></dl>
        ${inv.note ? `<section class="inv-free"><h2>${esc(t('v.note'))}</h2><p dir="auto">${esc(inv.note)}</p></section>` : ''}
        <div class="inv-end">
          <section class="inv-bank"><h2>${esc(t('v.bank'))}</h2>${hasBank ? `<dl>${bankRows.map((k) => `<div><dt>${esc(t(`b.${k}`))}</dt><dd><bdi>${esc(bank[k])}</bdi></dd></div>`).join('')}<div><dt>${esc(t('v.ref'))}</dt><dd><bdi>${esc(inv.no)}</bdi></dd></div></dl>` : admin ? `<p class="inv-missing">${esc(t('v.nobank'))}</p>` : ''}</section>
          <section class="inv-stamp"><div>${esc(t('v.stamp'))}</div><div>${esc(t('v.sign'))}</div></section>
        </div>
      </article>
      <dialog class="inv-dialog"><form><h2>${esc(t('v.did.t'))}</h2><p>${esc(t('v.did.d'))}</p><div class="field"><label for="ref">${esc(t('v.did.f'))} <small>(${esc(t('f.optional'))})</small></label><input id="ref" name="reference" maxlength="120"></div><p class="form-alert" role="alert" hidden></p><div class="btn-row"><button class="btn">${esc(t('v.did.go'))}</button><button class="btn btn--ghost" type="button" data-close>${esc(t('v.cancel'))}</button></div></form></dialog>`;
  }
  root.addEventListener('click', (e) => {
    const l = e.target.closest('.lang a');
    if (l) { e.preventDefault(); lang = l.dataset.lang; history.replaceState(null, '', l.href); draw(); }
    if (e.target.closest('[data-print]')) print();
    if (e.target.closest('[data-pay]')) root.querySelector('dialog').showModal();
    if (e.target.closest('[data-close]')) root.querySelector('dialog').close();
  });
  root.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('.btn'), alert = e.target.querySelector('.form-alert');
    btn.disabled = true;
    const r = await api('/api/portal', { id: inv.id, reference: e.target.reference.value });
    btn.disabled = false;
    if (!r.ok) { alert.textContent = t('e.server'); alert.hidden = false; return; }
    Object.assign(inv, r.invoice); draw(); scrollTo(0, 0);
  });
  (async () => {
    draw();
    const r = await api(`/api/invoice?id=${encodeURIComponent(id)}`);
    if (r.error === 'unauthorized') { location.replace(`${lang === 'en' ? '' : `/${lang}`}/account#invoices`); return; }
    if (!r.ok) { root.innerHTML = `<p class="inv-msg">${esc(t(r.error === 'not_found' ? 'e.not_found' : 'e.server'))}</p>`; return; }
    ({ invoice: inv, admin } = r);
    if (!q.get('lang')) lang = inv.lang;
    draw();
  })();
})();
