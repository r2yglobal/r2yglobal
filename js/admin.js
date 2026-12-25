/* R2Y Global — admin sign-in, and the inbox for "Send us a message" submissions. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const SERVICE = {
    sourcing: 'Product sourcing', quality: 'Quality control', shipping: 'Shipping door to door', customs: 'Import / export & customs',
    warehousing: 'Warehousing', samples: 'Samples & private label', other: 'Other',
  };
  const LANG = { en: 'English', fr: 'French', ar: 'Arabic' };

  let messages = [];
  let tab = 'new';
  let query = '';
  let selected = null;
  let timer = 0;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function toast(text) {
    const t = $('toast');
    t.textContent = text;
    t.hidden = false;
    clearTimeout(toast.h);
    toast.h = setTimeout(() => { t.hidden = true; }, 2200);
  }

  async function api(path, opts = {}) {
    const res = await fetch(path, { credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, ...opts });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && path !== '/api/admin/login') { showLogin(); throw new Error('unauthorized'); }
    return { res, data };
  }

  function ago(iso) {
    const s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (s < 60) return 'just now';
    if (s < 3600) return Math.floor(s / 60) + ' min ago';
    if (s < 86400) return Math.floor(s / 3600) + ' h ago';
    if (s < 86400 * 7) return Math.floor(s / 86400) + ' d ago';
    return new Date(iso).toLocaleDateString();
  }
  const full = (iso) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

  /* ---------- views ---------- */
  function showLogin(note) {
    clearInterval(timer);
    $('view-app').hidden = true;
    $('view-login').hidden = false;
    if (note) $('login-note').innerHTML = note;
    $('pw').focus();
  }

  async function showApp() {
    $('view-login').hidden = true;
    $('view-app').hidden = false;
    document.dispatchEvent(new Event('r2y:admin')); // admin-shop.js loads orders, invoices and clients
    await load();
    clearInterval(timer);
    timer = setInterval(() => load(true), 60000);
  }

  async function load(quiet) {
    try {
      const { res, data } = await api('/api/admin/messages');
      if (!res.ok) { if (!quiet) toast('Couldn’t load messages'); return; }
      const before = messages.filter((m) => m.status === 'new').length;
      messages = data.messages || [];
      $('storage-banner').hidden = data.persistent !== false;
      const after = messages.filter((m) => m.status === 'new').length;
      if (quiet && after > before) toast(`${after - before} new message${after - before > 1 ? 's' : ''}`);
      render();
    } catch (_) { /* handled */ }
  }

  function filtered() {
    const q = query.trim().toLowerCase();
    return messages.filter((m) => {
      if (tab === 'new' && m.status !== 'new') return false;
      if (tab === 'inbox' && m.status === 'archived') return false;
      if (tab === 'archived' && m.status !== 'archived') return false;
      if (!q) return true;
      return [m.name, m.email, m.company, m.country, m.phone, m.message].some((v) => String(v || '').toLowerCase().includes(q));
    });
  }

  function render() {
    const counts = {
      new: messages.filter((m) => m.status === 'new').length,
      inbox: messages.filter((m) => m.status !== 'archived').length,
      archived: messages.filter((m) => m.status === 'archived').length,
    };
    document.querySelectorAll('.adm-tabs button').forEach((b) => {
      b.setAttribute('aria-selected', String(b.dataset.tab === tab));
      b.querySelector('span').textContent = counts[b.dataset.tab];
    });
    const week = messages.filter((m) => Date.now() - new Date(m.createdAt) < 7 * 86400e3).length;
    $('stats').innerHTML = [
      [messages.length, 'Total messages'], [counts.new, 'Unread'], [week, 'Last 7 days'], [counts.archived, 'Archived'],
    ].map(([n, l]) => `<div class="adm-stat"><b>${n}</b><span>${l}</span></div>`).join('');
    document.title = `${counts.new ? `(${counts.new}) ` : ''}R2Y Global admin`;
    $('nav-unread').textContent = counts.new;
    $('nav-unread').hidden = !counts.new;

    const list = filtered();
    $('list').innerHTML = list.length
      ? list.map((m) => `<li><button type="button" class="adm-item${m.status === 'new' ? ' is-new' : ''}" data-id="${esc(m.id)}" aria-current="${m.id === selected}">
          <span class="adm-item__top"><span class="adm-item__name">${esc(m.name)}</span><span class="adm-item__time">${ago(m.createdAt)}</span></span>
          <span class="adm-item__svc">${esc(SERVICE[m.service] || m.service)}${m.country ? ' — ' + esc(m.country) : ''}</span>
          <span class="adm-item__snip">${esc(m.message)}</span>
        </button></li>`).join('')
      : `<li class="adm-empty">${query ? 'No messages match your search.' : tab === 'new' ? 'You’re all caught up. New messages from the contact form will appear here.' : 'No messages here yet.'}</li>`;

    if (!selected || !messages.some((m) => m.id === selected)) selected = list[0] ? list[0].id : null;
    renderDetail();
  }

  function renderDetail() {
    const m = messages.find((x) => x.id === selected);
    const el = $('detail');
    if (!m) { el.innerHTML = '<p class="adm-empty">Select a message to read it.</p>'; return; }
    const digits = (m.phone || '').replace(/[^\d]/g, '');
    const subject = encodeURIComponent('Re: your message to R2Y Global');
    const greet = { en: `Hello ${m.name},\n\n`, fr: `Bonjour ${m.name},\n\n`, ar: `مرحبًا ${m.name}،\n\n` }[m.lang] || `Hello ${m.name},\n\n`;
    el.innerHTML = `
      <button type="button" class="adm-btn adm-back" id="btn-back">← All messages</button>
      <div class="adm-detail__head">
        <div><h2>${esc(m.name)}</h2><p class="adm-muted">${full(m.createdAt)}</p></div>
        <span class="adm-pill${m.status === 'new' ? ' adm-pill--new' : ''}">${m.status === 'new' ? 'Unread' : m.status === 'archived' ? 'Archived' : 'Read'}</span>
      </div>
      <dl class="adm-fields">
        <div><dt>Email</dt><dd><a href="mailto:${esc(m.email)}">${esc(m.email)}</a></dd></div>
        <div><dt>Phone / WhatsApp</dt><dd>${m.phone ? `<a href="tel:${esc(m.phone)}">${esc(m.phone)}</a>` : '—'}</dd></div>
        <div><dt>Company</dt><dd>${esc(m.company) || '—'}</dd></div>
        <div><dt>Country</dt><dd>${esc(m.country) || '—'}</dd></div>
        <div><dt>Service</dt><dd>${esc(SERVICE[m.service] || m.service)}</dd></div>
        <div><dt>Site language</dt><dd>${esc(LANG[m.lang] || m.lang)}</dd></div>
      </dl>
      <div class="adm-msg" dir="auto">${esc(m.message)}</div>
      <div class="adm-actions">
        <a class="adm-btn adm-btn--primary" href="mailto:${esc(m.email)}?subject=${subject}&body=${encodeURIComponent(greet)}">Reply by email</a>
        ${digits.length >= 7 ? `<a class="adm-btn" href="https://wa.me/${digits}?text=${encodeURIComponent(greet.trim())}" target="_blank" rel="noopener">Reply on WhatsApp</a>` : ''}
        <button type="button" class="adm-btn" data-act="${m.status === 'new' ? 'read' : 'new'}">${m.status === 'new' ? 'Mark as read' : 'Mark as unread'}</button>
        <button type="button" class="adm-btn" data-act="${m.status === 'archived' ? 'read' : 'archived'}">${m.status === 'archived' ? 'Move to inbox' : 'Archive'}</button>
        <button type="button" class="adm-btn adm-btn--danger" data-act="delete">Delete</button>
      </div>`;
  }

  async function setStatus(id, status, silent) {
    const m = messages.find((x) => x.id === id);
    if (!m) return;
    const prev = m.status;
    m.status = status;
    render();
    const { res } = await api('/api/admin/messages', { method: 'PATCH', body: JSON.stringify({ id, status }) }).catch(() => ({ res: { ok: false } }));
    if (!res.ok) { m.status = prev; render(); toast('Couldn’t update the message'); return; }
    if (!silent) toast(status === 'archived' ? 'Archived' : status === 'new' ? 'Marked as unread' : prev === 'archived' ? 'Moved to inbox' : 'Marked as read');
  }

  /* ---------- events ---------- */
  $('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('login-error');
    err.hidden = true;
    $('login-btn').disabled = true;
    const { res, data } = await api('/api/admin/login', { method: 'POST', body: JSON.stringify({ password: $('pw').value }) })
      .catch(() => ({ res: { ok: false, status: 0 }, data: {} }));
    $('login-btn').disabled = false;
    if (res.ok) { $('pw').value = ''; showApp(); return; }
    err.hidden = false;
    err.textContent = data.error === 'wrong_password' ? 'That password is incorrect.'
      : data.error === 'rate' ? 'Too many attempts. Wait 15 minutes and try again.'
      : data.error === 'not_configured' ? 'No admin password is set. Add ADMIN_PASSWORD in Vercel → Settings → Environment Variables, then redeploy.'
      : 'Couldn’t reach the server. Check your connection and try again.';
  });

  $('list').addEventListener('click', (e) => {
    const b = e.target.closest('.adm-item');
    if (!b) return;
    selected = b.dataset.id;
    document.querySelector('.adm-main').classList.add('show-detail');
    const m = messages.find((x) => x.id === selected);
    if (m && m.status === 'new') setStatus(m.id, 'read', true); else render();
  });

  $('detail').addEventListener('click', async (e) => {
    if (e.target.id === 'btn-back') { document.querySelector('.adm-main').classList.remove('show-detail'); return; }
    const act = e.target.closest('[data-act]');
    if (!act || !selected) return;
    const id = selected;
    if (act.dataset.act === 'delete') {
      const m = messages.find((x) => x.id === id);
      if (!confirm(`Delete the message from ${m ? m.name : 'this sender'}? This can’t be undone.`)) return;
      const { res } = await api('/api/admin/messages?id=' + encodeURIComponent(id), { method: 'DELETE' }).catch(() => ({ res: { ok: false } }));
      if (!res.ok) { toast('Couldn’t delete the message'); return; }
      messages = messages.filter((x) => x.id !== id);
      selected = null;
      document.querySelector('.adm-main').classList.remove('show-detail');
      render();
      toast('Message deleted');
      return;
    }
    setStatus(id, act.dataset.act);
  });

  document.querySelector('.adm-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tab]');
    if (!b) return;
    tab = b.dataset.tab;
    selected = null;
    render();
  });
  $('search').addEventListener('input', (e) => { query = e.target.value; selected = null; render(); });
  $('btn-refresh').addEventListener('click', () => load().then(() => toast('Up to date')));
  $('btn-logout').addEventListener('click', async () => {
    await api('/api/admin/login', { method: 'DELETE' }).catch(() => {});
    messages = [];
    document.dispatchEvent(new Event('r2y:signout'));
    showLogin('Signed out. Sign in again to continue.');
  });
  $('btn-export').addEventListener('click', () => {
    const cols = ['createdAt', 'status', 'name', 'email', 'phone', 'company', 'country', 'service', 'lang', 'message'];
    const cell = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
    const csv = '\ufeff' + [cols.join(','), ...messages.map((m) => cols.map((c) => cell(m[c])).join(','))].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = `r2y-messages-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  /* ---------- boot ---------- */
  (async () => {
    const { data } = await api('/api/admin/login').catch(() => ({ data: {} }));
    if (data.authed) showApp();
    else showLogin(data.configured === false
      ? 'No admin password is set yet. Add <b>ADMIN_PASSWORD</b> in Vercel → Settings → Environment Variables, then redeploy.'
      : null);
  })();
})();
