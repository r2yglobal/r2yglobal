/* R2Y Global admin: overview, orders, invoices, clients, settings. */
(function () {
  'use strict';
  const P = window.R2Y_PORTAL, { esc, STAGES } = P, t = P.t('en'), $ = (id) => document.getElementById(id);
  const root = $('shop'), dialog = $('dialog');
  const CUR = ['USD', 'EUR', 'GBP', 'HKD', 'CNY', 'AED'], LANG = { en: 'English', fr: 'French', ar: 'Arabic' };
  const today = (plus = 0) => { const d = new Date(Date.now() + plus * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const money = (c, cur) => esc(P.money(c, cur, 'en')), day = (d) => esc(P.day(d, 'en'));
  let db = null, search = '', dirty = false;

  const ERR = {
    name: 'Enter a name.', email: 'Enter a valid email address.', email_taken: 'Another client already uses this email.', title: 'Enter the product name.', url: 'Links must start with https://',
    amount: 'Check the amounts: use numbers only, not below zero.', quantity: 'Check the quantities: they must be above zero.', description: 'Describe each product line.', total: 'The invoice total is zero. Add the product cost or fees first.',
    no_bank: 'Add your bank details in Settings before sending, or put an online payment link on this invoice.', in_use: 'This client has orders or invoices, so they can’t be deleted.', order: 'That order belongs to another client.',
    started: 'Only a new or cancelled order can be deleted.', has_invoice: 'This order has an invoice, so it can’t be deleted.',
    not_draft: 'This invoice was already sent. Move it back to draft to change it.', not_found: 'This record no longer exists. Refresh the page.', storage: 'Storage isn’t connected in Vercel.', unauthorized: 'Your session ended. Refresh the page and sign in again.',
  };
  function toast(text) { const e = $('toast'); e.textContent = text; e.hidden = false; clearTimeout(toast.h); toast.h = setTimeout(() => { e.hidden = true; }, 3200); }
  let changes = 0;
  async function call(body) {
    if (body) changes += 1;
    try {
      const r = await fetch('/api/admin/shop', { credentials: 'same-origin', method: body ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
      const d = await r.json();
      if (!d.ok) d.text = ERR[d.error] || 'That didn’t work. Check your connection and try again.';
      return d;
    } catch (_) { return { ok: false, text: 'Couldn’t reach the server. Check your connection and try again.' }; }
  }
  const put = (kind, row) => { const i = db[kind].findIndex((x) => x.id === row.id); if (i < 0) db[kind].unshift(row); else db[kind][i] = row; };
  const mailed = (r) => ({ sent: '. The client got an email', failed: '. The email could not be sent' }[r.emailed] || '');
  const tellBox = () => (db.settings.mailOn ? '<label class="adm-check"><input type="checkbox" name="email" value="1" checked> Email the client about this</label>' : '');
  async function run(body, kind, done) { // send a change, keep the answer, redraw
    const r = await call(body);
    if (!r.ok) { toast(r.text); return null; }
    const row = r[kind.slice(0, -1)];
    if (row) put(kind, row);
    dirty = false; draw();
    if (done) toast(done + mailed(r));
    return row || r;
  }

  /* ---------- pieces ---------- */
  const client = (id) => db.clients.find((c) => c.id === id) || { name: 'Deleted client' };
  const pill = (s, text) => `<span class="pt-pill pt-pill--${s}">${esc(text)}</span>`;
  const orderPill = (o) => o.status === 'requested' ? pill('check', 'New from client') : pill(o.status === 'delivered' ? 'paid' : o.status === 'cancelled' ? 'cancelled' : 'on', t(`s.${o.status}`));
  const invPill = (i) => { const s = P.state(i); return pill(s, { sent: 'Waiting for payment', check: 'Client says paid', late: 'Overdue' }[s] || t(`st.${s}`)); };
  const f = (name, label, value, o = {}) => `<div class="field${o.full ? ' field--full' : ''}"><label for="a-${name}">${label}${o.hint ? ` <small>${o.hint}</small>` : ''}</label>${o.area ? `<textarea id="a-${name}" name="${name}" rows="${o.area}">${esc(value)}</textarea>` : `<input id="a-${name}" name="${name}" type="${o.type || 'text'}" value="${esc(value)}"${o.need ? ' required' : ''}${o.attr ? ` ${o.attr}` : ''}>`}</div>`;
  const pick = (name, label, options, value, o = {}) => `<div class="field"><label for="a-${name}">${label}</label><select id="a-${name}" name="${name}"${o.need ? ' required' : ''}>${options.map(([v, l]) => `<option value="${esc(v)}"${v === value ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;
  const head = (title, actions = '', sub = '') => `<div class="adm-head"><div><h1>${title}</h1>${sub ? `<p class="adm-muted">${sub}</p>` : ''}</div><div class="adm-actions">${actions}</div></div>`;
  const act = (name, label, kind = '', data = '') => `<button type="button" class="adm-btn${kind ? ` adm-btn--${kind}` : ''}" data-act="${name}" ${data}>${label}</button>`;
  const go = (href, label, kind = '') => `<a class="adm-btn${kind ? ` adm-btn--${kind}` : ''}" href="${href}">${label}</a>`;
  const finder = (ph) => `<label class="adm-search"><span class="sr-only">${ph}</span><input type="search" id="shop-search" placeholder="${ph}" value="${esc(search)}"></label>`;
  const matches = (...v) => !search || v.join(' ').toLowerCase().includes(search.trim().toLowerCase());
  const rows = (items, none) => (items.length ? `<ul class="adm-rows">${items.join('')}</ul>` : `<p class="adm-empty">${none}</p>`);
  const orderRow = (o) => `<li><a href="#order/${o.id}"><span><b>${esc(o.title)}</b><small>${esc(o.no)}, ${esc(client(o.clientId).name)}</small></span>${orderPill(o)}<span class="adm-end">${o.eta ? `<small>Arrives ${day(o.eta)}</small>` : `<small>Opened ${day(o.createdAt)}</small>`}</span></a></li>`;
  const invRow = (i) => `<li><a href="#invoice/${i.id}"><span><b>${esc(i.no)}</b><small>${esc(client(i.clientId).name)}, ${day(i.date)}</small></span>${invPill(i)}<span class="adm-end"><b>${money(i.total, i.currency)}</b></span></a></li>`;
  const sums = (list) => { const s = {}; list.forEach((i) => { s[i.currency] = (s[i.currency] || 0) + i.total; }); return Object.entries(s).map(([c, n]) => money(n, c)).join('<br>') || '0'; };
  const bankWarn = () => (db.settings.hasBank ? '' : `<div class="adm-banner">Your bank details are missing, so invoices can’t be sent yet. <a href="#settings"><u>Add them in Settings</u></a></div>`);

  const asked = () => db.orders.filter((o) => o.status === 'requested');

  /* ---------- pages ---------- */
  const pages = {
    overview() {
      const open = db.invoices.filter((i) => i.status === 'sent'), check = open.filter((i) => i.notice), late = open.filter((i) => P.state(i) === 'late'), month = today().slice(0, 7);
      const moving = db.orders.filter((o) => STAGES.includes(o.status) && o.status !== 'delivered'), fresh = asked();
      return `${head('Overview', act('new-client', 'New client') + act('new-order', 'New order') + go('#invoice/new', 'New invoice', 'primary'))}${bankWarn()}
        <div class="adm-stats">${[[moving.length, 'Active orders'], [db.orders.filter((o) => ['shipped', 'customs', 'delivery'].includes(o.status)).length, 'Shipping now'], [sums(open), 'Waiting for payment'], [sums(db.invoices.filter((i) => i.status === 'paid' && (i.paidAt || '').startsWith(month))), 'Paid this month']].map(([n, l]) => `<div class="adm-stat"><b>${n}</b><span>${l}</span></div>`).join('')}</div>
        ${fresh.length ? `<section class="adm-sec"><h2>New orders from clients</h2>${rows(fresh.map(orderRow))}</section>` : ''}${check.length ? `<section class="adm-sec"><h2>Payments to check</h2>${rows(check.map(invRow))}</section>` : ''}${late.length ? `<section class="adm-sec"><h2>Overdue invoices</h2>${rows(late.map(invRow))}</section>` : ''}
        <section class="adm-sec"><h2>Active orders</h2>${rows(moving.slice(0, 8).map(orderRow), 'No active orders. Add a client, then open their first order.')}</section>`;
    },
    orders() {
      return `${head('Orders', act('new-order', 'New order', 'primary'))}<div class="adm-toolbar">${finder('Search order, client, tracking number…')}</div>${rows(db.orders.filter((o) => matches(o.no, o.title, client(o.clientId).name, o.trackingNumber)).map(orderRow), search ? 'No orders match your search.' : 'No orders yet.')}`;
    },
    order(id) {
      const o = db.orders.find((x) => x.id === id); if (!o) return missing('orders');
      const c = client(o.clientId), next = STAGES[STAGES.indexOf(o.status) + 1] || o.status, inv = db.invoices.filter((i) => i.orderId === id);
      const facts = [['Client', `<a href="#client/${o.clientId}">${esc(c.name)}</a>`], ['Quantity', esc(o.quantity)], ['Transport', esc(t(`m.${o.mode}`))], ['Received', o.source === 'client' ? day(o.createdAt) : ''], ['From', esc(o.origin)], ['To', esc(o.destination)], ['Carrier', esc(o.carrier)], ['Tracking number', esc(o.trackingNumber)], ['Estimated arrival', day(o.eta)]].filter(([, v]) => v);
      const isNew = o.status === 'requested', digits = (c.phone || '').replace(/\D/g, ''), pics = (o.pictures || []).map((_, i) => `/api/picture?order=${id}&n=${i}`);
      const hello = { en: `Hello ${c.name}, thank you for your order ${o.no} (${o.title}).`, fr: `Bonjour ${c.name}, merci pour votre commande ${o.no} (${o.title}).`, ar: `مرحبًا ${c.name}، شكرًا على طلبك ${o.no} (${o.title}).` }[c.lang || 'en'];
      return `<a class="adm-crumb" href="#orders">All orders</a>${head(esc(o.title), (isNew ? act('accept-order', 'Start this order', 'primary') : '') + act('edit-order', 'Edit order') + go(`#invoice/new/${id}`, 'Create invoice', isNew ? '' : 'primary') + (['requested', 'cancelled'].includes(o.status) && !inv.length ? act('delete-order', 'Delete order', 'danger') : ''), `${esc(o.no)} ${orderPill(o)}`)}
        ${isNew ? `<div class="adm-banner adm-banner--info">${esc(c.name)} sent this order from their account. Agree the price with them, then press <b>Start this order</b> to begin tracking.</div>` : ''}
        ${o.source === 'client' ? `<section class="adm-panel adm-ask"><h2>What the client wants</h2><p class="pt-desc" dir="auto">${esc(o.description)}</p>${pics.length ? `<div class="adm-pics">${pics.map((p, i) => `<a href="${p}" target="_blank" rel="noopener"><img src="${p}" alt="Product picture ${i + 1}"></a>`).join('')}</div>` : '<p class="adm-muted">No picture was added.</p>'}<div class="adm-actions">${digits.length > 6 ? `<a class="adm-btn" target="_blank" rel="noopener" href="https://wa.me/${digits}?text=${encodeURIComponent(hello)}">Message on WhatsApp</a>` : ''}${c.email ? `<a class="adm-btn" href="mailto:${esc(c.email)}?subject=${encodeURIComponent(`${o.no}, R2Y Global`)}&body=${encodeURIComponent(hello)}">Send an email</a>` : ''}</div></section>` : ''}
        <div class="adm-two"><section class="adm-panel"><h2>Update tracking</h2><p class="adm-muted">The client sees this in their account straight away.</p>
          <form data-form="stage" data-id="${id}">${pick('status', 'New stage', [...STAGES, 'cancelled'].map((s) => [s, t(`s.${s}`)]), next)}${f('location', 'Location', '', { hint: '(optional)', attr: 'placeholder="For example Yantian port"' })}${f('note', 'Note for the client', '', { hint: '(optional)', full: true })}${tellBox()}<button class="adm-btn adm-btn--primary">Update tracking</button></form>
          <ol class="pt-log">${[...o.history].reverse().map((h, i) => `<li><b>${esc(t(`s.${h.status}`))}</b><time>${day(h.at)}${h.location ? `, ${esc(h.location)}` : ''}</time>${h.note ? `<p>${esc(h.note)}</p>` : ''}${i === 0 && o.history.length > 1 ? `<button type="button" class="adm-link" data-act="undo-stage">Undo this update</button>` : ''}</li>`).join('')}</ol></section>
          <section class="adm-panel"><h2>Order details</h2><dl class="pt-facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>${o.note ? `<div class="pt-note"><b>Note for the client</b><p>${esc(o.note)}</p></div>` : ''}<h2>Invoices</h2>${rows(inv.map(invRow), 'No invoice for this order yet.')}</section></div>`;
    },
    invoices() {
      return `${head('Invoices', go('#invoice/new', 'New invoice', 'primary'))}${bankWarn()}<div class="adm-toolbar">${finder('Search invoice number or client…')}</div>${rows(db.invoices.filter((i) => matches(i.no, client(i.clientId).name, i.to.company, i.orderNo)).map(invRow), search ? 'No invoices match your search.' : 'No invoices yet.')}`;
    },
    invoice(id, orderId) {
      const i = id === 'new' ? null : db.invoices.find((x) => x.id === id);
      if (id !== 'new' && !i) return missing('invoices');
      if (!i || i.status === 'draft') return editor(i, orderId);
      const c = client(i.clientId), digits = (i.to.phone || c.phone || '').replace(/\D/g, ''), link = `${location.origin}${i.lang === 'en' ? '' : `/${i.lang}`}/account#invoices`;
      const say = { en: `Hello ${i.to.name}, your invoice ${i.no} from R2Y Global is ready (${P.money(i.total, i.currency, 'en')}). See it and pay here: ${link}`, fr: `Bonjour ${i.to.name}, votre facture ${i.no} de R2Y Global est prête (${P.money(i.total, i.currency, 'fr')}). Consultez-la et réglez-la ici : ${link}`, ar: `مرحبًا ${i.to.name}، فاتورتك ${i.no} من R2Y Global جاهزة (${P.money(i.total, i.currency, 'ar')}). اطّلع عليها وادفعها هنا: ${link}` }[i.lang];
      const facts = [['Client', `<a href="#client/${i.clientId}">${esc(c.name)}</a>`], ['Order', i.orderId ? `<a href="#order/${i.orderId}">${esc(i.orderNo)}</a>` : ''], ['Product cost', money(i.subtotal, i.currency)], ['Service fees', money(i.service, i.currency)], ['Shipping fees', money(i.shipping, i.currency)], ['Total', `<b>${money(i.total, i.currency)}</b>`], ['Date', day(i.date)], ['Due', day(i.due)], ['Paid', day(i.paidAt)], ['Payment reference', esc(i.payment)]].filter(([, v]) => v);
      return `<a class="adm-crumb" href="#invoices">All invoices</a>${head(esc(i.no), go(`/invoice?id=${id}&lang=${i.lang}`, 'View and print', 'primary'), invPill(i))}
        ${i.status === 'sent' && i.notice ? `<div class="adm-banner adm-banner--info">${esc(c.name)} says this was paid on ${day(i.notice.at)}${i.notice.reference ? `, reference <b>${esc(i.notice.reference)}</b>` : ''}. Check your bank account before you mark it as paid.</div>` : ''}
        <div class="adm-two"><section class="adm-panel"><h2>Details</h2><dl class="pt-facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></section>
        <section class="adm-panel">${i.status === 'sent' ? `<h2>Tell the client</h2><p class="adm-muted">The invoice is in their account. ${db.settings.mailOn ? 'They were emailed when you sent it. You can also send the link yourself.' : 'Emails aren’t connected yet, so send them the link.'}</p><div class="adm-actions">${digits.length > 6 ? `<a class="adm-btn" target="_blank" rel="noopener" href="https://wa.me/${digits}?text=${encodeURIComponent(say)}">Send on WhatsApp</a>` : ''}<a class="adm-btn" href="mailto:${esc(i.to.email || c.email)}?subject=${encodeURIComponent(`${i.no}, R2Y Global`)}&body=${encodeURIComponent(say)}">Send by email</a></div>
          <h2>Record the payment</h2><form data-form="paid" data-id="${id}">${f('paidAt', 'Received on', today(), { type: 'date', need: true })}${f('reference', 'Reference', i.notice ? i.notice.reference : '', { hint: '(optional)' })}<button class="adm-btn adm-btn--primary">Mark as paid</button></form>
          <h2>Change it</h2><div class="adm-actions">${act('inv-draft', 'Move back to draft')}${act('inv-cancel', 'Cancel invoice', 'danger')}</div>` : i.status === 'paid' ? `<h2>Paid</h2><p class="adm-muted">Marked by mistake?</p><div class="adm-actions">${act('inv-unpaid', 'Mark as not paid')}</div>` : '<h2>Cancelled</h2><p class="adm-muted">The client no longer sees this invoice.</p>'}</section></div>`;
    },
    clients() {
      return `${head('Clients', act('new-client', 'New client', 'primary'))}<div class="adm-toolbar">${finder('Search name, company, email, phone…')}</div>${rows(db.clients.filter((c) => matches(c.name, c.company, c.email, c.phone)).map((c) => `<li><a href="#client/${c.id}"><span><b>${esc(c.name)}</b><small>${esc([c.company, c.country].filter(Boolean).join(', ') || c.email)}</small></span>${c.hasPassword ? '' : pill('draft', 'Not signed in yet')}<span class="adm-end"><small>${db.orders.filter((o) => o.clientId === c.id).length} orders</small></span></a></li>`), search ? 'No clients match your search.' : 'No clients yet. They appear here when they create an account, or you can add them yourself.')}`;
    },
    client(id) {
      const c = db.clients.find((x) => x.id === id); if (!c) return missing('clients');
      const facts = [['Company', c.company], ['Email', c.email], ['Phone', c.phone], ['Address', c.address], ['Country', c.country], ['Language', LANG[c.lang]], ['Joined', P.day(c.createdAt, 'en')], ['Added by', c.source === 'admin' ? 'You' : 'Signed up on the website']].filter(([, v]) => v);
      const orders = db.orders.filter((o) => o.clientId === id), invoices = db.invoices.filter((i) => i.clientId === id);
      return `<a class="adm-crumb" href="#clients">All clients</a>${head(esc(c.name), act('edit-client', 'Edit client') + act('new-order', 'New order', '', `data-client="${id}"`) + go(`#invoice/new/client-${id}`, 'New invoice', 'primary'))}
        <div class="adm-two"><section class="adm-panel"><h2>Details</h2><dl class="pt-facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
          <h2>Account access</h2><p class="adm-muted">${c.hasPassword ? 'If they forget their password, send them a new link.' : 'Send them a link so they can choose a password and sign in.'}</p><div class="adm-actions">${act('client-link', c.hasPassword ? 'Create password link' : 'Create sign-in link')}${orders.length || invoices.length ? '' : act('delete-client', 'Delete client', 'danger')}</div><div id="link-out"></div></section>
        <section class="adm-panel"><h2>Orders</h2>${rows(orders.map(orderRow), 'No orders yet.')}<h2>Invoices</h2>${rows(invoices.map(invRow), 'No invoices yet.')}</section></div>`;
    },
    settings() {
      const { company: c, bank: b } = db.settings;
      return `${head('Settings')}<form data-form="settings" class="adm-panel adm-form"><h2>Bank details on invoices</h2><p class="adm-muted">Changes apply to new invoices. Invoices you already sent keep the details they were sent with.</p>
        <div class="form-grid">${f('b.accountName', 'Account name', b.accountName)}${f('b.bankName', 'Bank name', b.bankName)}${f('b.accountNumber', 'Account number or IBAN', b.accountNumber)}${f('b.swift', 'SWIFT / BIC', b.swift)}${f('b.bankCode', 'Bank code', b.bankCode, { hint: '(optional)' })}${f('b.bankAddress', 'Bank address', b.bankAddress, { hint: '(optional)' })}${f('b.extra', 'Other details', b.extra, { hint: '(optional, for example a second account)', full: true, area: 3 })}</div>
        <h2>Company details on invoices</h2><div class="form-grid">${f('c.name', 'Legal name', c.name, { need: true })}${f('c.registration', 'Business registration number', c.registration)}${f('c.address', 'Address', c.address)}${f('c.phone', 'Phone', c.phone)}${f('c.email', 'Email', c.email)}${f('c.website', 'Website', c.website)}</div><p class="adm-error" role="alert" hidden></p><button class="adm-btn adm-btn--primary">Save settings</button></form>
        <section class="adm-panel adm-mail"><h2>Emails to clients ${db.settings.mailOn ? pill('paid', 'Connected') : pill('draft', 'Not connected')}</h2><p class="adm-muted">${db.settings.mailOn ? 'Clients are emailed when you send an invoice or update an order. You are emailed when a client sends an order or a message.' : 'Verify r2yglobal.com at resend.com, add its key in Vercel as RESEND_API_KEY, then redeploy.'}</p>${db.settings.mailOn ? `<form data-form="test-mail" class="adm-form"><p class="adm-muted">Send a test to see what clients receive. It is an example order, marked as a test.</p><div class="form-grid">${f('email', 'Send the test to', '', { type: 'email', need: true, attr: 'list="mail-list" placeholder="client@example.com" autocomplete="off"' })}${pick('lang', 'Language', [['en', 'English'], ['fr', 'French'], ['ar', 'Arabic']], 'en')}</div><datalist id="mail-list">${db.clients.filter((c) => c.email).map((c) => `<option value="${esc(c.email)}">${esc(c.name)}</option>`).join('')}</datalist><p class="adm-error" role="alert" hidden></p><button class="adm-btn">Send a test email</button><p id="mail-out" role="status"></p></form>` : ''}</section>`;
    },
  };
  const missing = (list) => `<p class="adm-empty">This record no longer exists. <a href="#${list}"><u>Go back</u></a></p>`;

  /* ---------- invoice editor ---------- */
  const amount = (c) => (c ? (c / 100).toFixed(2) : '');
  const line = (i = {}) => `<div class="adm-line"><label><span>Product</span><input name="description" value="${esc(i.description)}"></label><label><span>Quantity</span><input name="quantity" type="number" min="0" step="any" value="${esc(i.quantity || 1)}"></label><label><span>Unit price</span><input name="price" type="number" min="0" step="0.01" placeholder="0.00" value="${amount(i.price)}"></label><output></output><button type="button" data-act="del-line" aria-label="Remove this product">×</button></div>`;
  function editor(i, from = '') {
    if (!db.clients.length) return `${head('New invoice')}<p class="adm-empty">Add a client first: their name, phone and location go on the invoice.</p><div class="adm-actions">${act('new-client', 'New client', 'primary')}</div>`;
    const o = !i && db.orders.find((x) => x.id === from), cid = i ? i.clientId : o ? o.clientId : from.replace('client-', ''), c = db.clients.find((x) => x.id === cid);
    const v = i || { to: c || {}, items: [{ description: o ? o.title : '', quantity: 1 }], currency: localStorage.getItem('r2y-cur') || 'USD', lang: c ? c.lang : 'en', date: today(), due: today(7), orderId: o ? o.id : '' };
    const to = { ...v.to, address: i ? v.to.address : place(v.to) };
    return `<a class="adm-crumb" href="#invoices">All invoices</a>${head(i ? esc(i.no) : 'New invoice', i ? go(`/invoice?id=${i.id}&lang=${i.lang}`, 'Preview') + act('delete-invoice', 'Delete draft', 'danger') : '', i ? invPill(i) : '')}${bankWarn()}
      <form data-form="invoice" data-id="${i ? i.id : ''}" class="adm-panel adm-form"><h2>Client</h2><div class="form-grid">${pick('clientId', 'Client', [['', 'Choose a client'], ...db.clients.map((x) => [x.id, x.company ? `${x.name}, ${x.company}` : x.name])], cid, { need: true })}<div id="order-pick">${orderPick(cid, v.orderId)}</div>
        ${f('to.name', 'Name', to.name, { need: true })}${f('to.phone', 'Phone number', to.phone)}${f('to.address', 'Location', to.address)}${f('to.company', 'Company', to.company, { hint: '(optional)' })}<input type="hidden" name="to.email" value="${esc(to.email)}"></div>
        <h2>Costs</h2><div class="form-grid adm-3">${pick('currency', 'Currency', CUR.map((x) => [x, x]), v.currency)}${pick('lang', 'Invoice language', Object.entries(LANG), v.lang)}</div>
        <div class="adm-lines"><div class="adm-line adm-line--head" aria-hidden="true"><span>Product</span><span>Quantity</span><span>Unit price</span><span>Product cost</span></div>${v.items.map(line).join('') || line()}</div><button type="button" class="adm-link" data-act="add-line">Add another product</button>
        <div class="form-grid adm-3">${f('service', 'Service fees', amount(v.service), { type: 'number', attr: 'min="0" step="0.01" placeholder="0.00"' })}${f('shipping', 'Shipping fees', amount(v.shipping), { type: 'number', attr: 'min="0" step="0.01" placeholder="0.00"' })}<div class="adm-sum"><span>Total</span><b id="sum"></b></div></div>
        <h2>Payment</h2><div class="form-grid">${f('date', 'Invoice date', v.date, { type: 'date', need: true })}${f('due', 'Payment due', v.due, { type: 'date' })}${f('payUrl', 'Online payment link', v.payUrl, { type: 'url', full: true, hint: '(optional: adds a Pay online button)', attr: 'placeholder="https://"' })}${f('note', 'Notes', v.note, { hint: '(optional)', full: true, area: 2 })}</div>
        <p class="adm-error" role="alert" hidden></p><div class="adm-actions"><button class="adm-btn" value="save">Save draft</button><button class="adm-btn adm-btn--primary" value="send">Save and send to client</button></div></form>`;
  }
  const place = (c) => [c.address, c.country].filter(Boolean).join(', ');
  const orderPick = (cid, value) => pick('orderId', 'Order', [['', 'No order'], ...db.orders.filter((o) => o.clientId === cid).map((o) => [o.id, `${o.no}, ${o.title}`])], value);
  function readInvoice(form) {
    const d = Object.fromEntries(new FormData(form)), to = {};
    for (const k of ['name', 'phone', 'address', 'company', 'email']) to[k] = d[`to.${k}`];
    const items = [...form.querySelectorAll('.adm-line:not(.adm-line--head)')].map((l) => Object.fromEntries(['description', 'quantity', 'price'].map((k) => [k, l.querySelector(`[name=${k}]`).value])));
    return { clientId: d.clientId, orderId: d.orderId, to, items, currency: d.currency, lang: d.lang, service: d.service, shipping: d.shipping, date: d.date, due: d.due, payUrl: d.payUrl, note: d.note };
  }
  function total() {
    const form = root.querySelector('[data-form=invoice]'); if (!form) return;
    const d = readInvoice(form), c = (x) => Math.round(Number(x || 0) * 100);
    let sum = c(d.service) + c(d.shipping);
    form.querySelectorAll('.adm-line:not(.adm-line--head) output').forEach((o, i) => { const n = Math.round(Number(d.items[i].quantity || 0) * c(d.items[i].price)); sum += n; o.textContent = P.money(n, d.currency, 'en'); });
    $('sum').textContent = P.money(sum, d.currency, 'en');
  }

  /* ---------- pop-up forms ---------- */
  function openForm(kind, title, fields, row = {}) {
    dialog.innerHTML = `<form data-form="${kind}" data-id="${row.id || ''}"><h2>${title}</h2><div class="form-grid">${fields}</div><p class="adm-error" role="alert" hidden></p><div class="adm-actions"><button class="adm-btn adm-btn--primary">Save</button><button type="button" class="adm-btn" data-act="close">Cancel</button></div></form>`;
    dialog.showModal();
  }
  const clientForm = (c = {}) => openForm('client', c.id ? 'Edit client' : 'New client', `${f('name', 'Full name', c.name, { need: true })}${f('phone', 'Phone or WhatsApp', c.phone, { type: 'tel', hint: '(with country code)' })}${f('email', 'Email', c.email, { type: 'email', need: true, hint: '(they sign in with it)' })}${f('company', 'Company', c.company, { hint: '(optional)' })}${f('address', 'Location', c.address)}${f('country', 'Country', c.country)}${c.id ? '' : pick('lang', 'Language', Object.entries(LANG), 'en')}`, c);
  const orderForm = (o = {}) => (db.clients.length ? openForm('order', o.id ? 'Edit order' : 'New order', `${pick('clientId', 'Client', [['', 'Choose a client'], ...db.clients.map((c) => [c.id, c.name])], o.clientId, { need: true })}${f('title', 'Product', o.title, { need: true })}${f('quantity', 'Quantity', o.quantity, { hint: '(optional)' })}${pick('mode', 'Transport', ['sea', 'air', 'rail', 'express', 'road'].map((m) => [m, t(`m.${m}`)]), o.mode || 'sea')}${f('origin', 'From', o.origin ?? 'Shenzhen, China')}${f('destination', 'To', o.destination)}${f('carrier', 'Carrier', o.carrier, { hint: '(optional)' })}${f('trackingNumber', 'Tracking number', o.trackingNumber, { hint: '(optional)' })}${f('trackingUrl', 'Tracking link', o.trackingUrl, { type: 'url', hint: '(optional)', attr: 'placeholder="https://"' })}${f('eta', 'Estimated arrival', o.eta, { type: 'date', hint: '(optional)' })}${f('note', 'Note for the client', o.note, { hint: '(optional)', full: true, area: 2 })}${tellBox()}`, o) : (toast('Add the client first'), clientForm()));

  /* ---------- drawing ---------- */
  function draw() {
    if (!db) return;
    const [page, id, extra] = location.hash.slice(1).split('/'), inbox = page === 'messages', view = pages[page] ? page : 'overview';
    $('inbox').hidden = !inbox; root.hidden = inbox;
    const tab = { order: 'orders', invoice: 'invoices', client: 'clients' }[view] || view;
    $('adm-nav').querySelectorAll('a').forEach((a) => { if (a.hash === `#${inbox ? 'messages' : tab}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    $('nav-orders').textContent = asked().length; $('nav-orders').hidden = !asked().length;
    if (!inbox) { root.innerHTML = pages[view](id, extra); total(); }
  }
  async function load() {
    const r = await call();
    if (!r.ok) { root.innerHTML = `<p class="adm-empty">${esc(r.text)}</p>`; return; }
    db = r; draw();
  }
  // New client orders appear by themselves: look once a minute and when the tab is opened again,
  // and never redraw while something is being typed.
  let looking = false;
  async function look() {
    if (!db || looking || document.hidden) return;
    looking = true;
    const before = changes, r = await call(); looking = false;
    if (!r.ok || !db || changes !== before) return; // something was saved meanwhile: this answer is old
    const known = new Set(db.orders.map((o) => o.id)), fresh = r.orders.filter((o) => o.status === 'requested' && !known.has(o.id));
    const typing = dirty || dialog.open || (root.contains(document.activeElement) && document.activeElement.matches('input, select, textarea')) || [...root.querySelectorAll('[data-form=stage] input')].some((i) => i.value);
    const [page] = location.hash.slice(1).split('/');
    if (typing || page === 'invoice' || page === 'settings') { if (fresh.length) { db.orders.unshift(...fresh); db.clients = r.clients; $('nav-orders').textContent = asked().length; $('nav-orders').hidden = false; } } else { db = r; draw(); }
    if (fresh.length) toast(fresh.length === 1 ? `New order from ${client(fresh[0].clientId).name}` : `${fresh.length} new orders from clients`);
  }
  setInterval(look, 60000);
  document.addEventListener('visibilitychange', look);

  /* ---------- events ---------- */
  const here = () => location.hash.slice(1).split('/')[1];
  const doing = {
    'new-client': () => clientForm(), 'edit-client': () => clientForm(client(here())),
    'new-order': (b) => orderForm({ clientId: b.dataset.client }), 'edit-order': () => orderForm(db.orders.find((o) => o.id === here())),
    close: () => dialog.close(),
    'accept-order': () => run({ action: 'orderStatus', id: here(), status: 'processing', email: '1' }, 'orders', 'Order started. The client can follow it now'),
    async 'delete-order'() {
      if (!confirm('Delete this order and its pictures? The client won’t see it any more. This can’t be undone.')) return;
      const id = here(), r = await call({ action: 'deleteOrder', id });
      if (!r.ok) { toast(r.text); return; }
      db.orders = db.orders.filter((o) => o.id !== id); location.hash = '#orders'; toast('Order deleted');
    },
    'undo-stage': () => run({ action: 'undoStatus', id: here() }, 'orders', 'Last update removed'),
    'inv-draft': () => run({ action: 'invoiceStatus', id: here(), status: 'draft' }, 'invoices', 'Moved to draft. The client can’t see it now'),
    'inv-unpaid': () => run({ action: 'invoiceStatus', id: here(), status: 'sent' }, 'invoices', 'Marked as not paid'),
    'inv-cancel': () => confirm('Cancel this invoice? The client won’t see it any more. This can’t be undone.') && run({ action: 'invoiceStatus', id: here(), status: 'cancelled' }, 'invoices', 'Invoice cancelled'),
    async 'delete-invoice'() {
      if (!confirm('Delete this draft? This can’t be undone.')) return;
      const id = here(), r = await call({ action: 'deleteInvoice', id });
      if (!r.ok) { toast(r.text); return; }
      db.invoices = db.invoices.filter((i) => i.id !== id); dirty = false; location.hash = '#invoices'; toast('Draft deleted');
    },
    async 'delete-client'() {
      const id = here();
      if (!confirm(`Delete ${client(id).name}? This can’t be undone.`)) return;
      const r = await call({ action: 'deleteClient', id });
      if (!r.ok) { toast(r.text); return; }
      db.clients = db.clients.filter((c) => c.id !== id); location.hash = '#clients'; toast('Client deleted');
    },
    async 'client-link'() {
      const c = client(here()), r = await call({ action: 'clientLink', id: c.id });
      if (!r.ok) { toast(r.text); return; }
      const url = `${location.origin}${c.lang === 'en' ? '' : `/${c.lang}`}/account#set=${r.token}`, digits = (c.phone || '').replace(/\D/g, '');
      const say = { en: `Hello ${c.name}, open this link to choose the password of your R2Y Global account: ${url}`, fr: `Bonjour ${c.name}, ouvrez ce lien pour choisir le mot de passe de votre compte R2Y Global : ${url}`, ar: `مرحبًا ${c.name}، افتح هذا الرابط لاختيار كلمة مرور حسابك في R2Y Global: ${url}` }[c.lang];
      $('link-out').innerHTML = `<div class="adm-linkbox"><label for="the-link">Works once, for ${r.days} days. Send it only to ${esc(c.name)}.</label><input id="the-link" readonly value="${esc(url)}"><div class="adm-actions">${act('copy-link', 'Copy link')}${digits.length > 6 ? `<a class="adm-btn" target="_blank" rel="noopener" href="https://wa.me/${digits}?text=${encodeURIComponent(say)}">Send on WhatsApp</a>` : ''}</div></div>`;
    },
    async 'copy-link'() { const i = $('the-link'); try { await navigator.clipboard.writeText(i.value); toast('Link copied'); } catch (_) { i.select(); toast('Press Cmd+C or Ctrl+C to copy'); } },
    'add-line': (b) => { root.querySelector('.adm-lines').insertAdjacentHTML('beforeend', line()); dirty = true; total(); root.querySelector('.adm-line:last-child input').focus(); },
    'del-line': (b) => { if (root.querySelectorAll('.adm-line').length > 2) b.closest('.adm-line').remove(); else b.closest('.adm-line').outerHTML = line(); dirty = true; total(); },
  };
  $('view-app').addEventListener('click', onAct); dialog.addEventListener('click', onAct);
  function onAct(e) { const b = e.target.closest('[data-act]'); if (b && (root.contains(b) || dialog.contains(b))) doing[b.dataset.act](b); }

  const forms = {
    client: async (d, id) => { const r = await call({ ...d, action: 'saveClient', id }); if (r.ok) { put('clients', r.client); dialog.close(); if (!id && !location.hash.startsWith('#invoice/new')) location.hash = `#client/${r.client.id}`; draw(); toast('Client saved'); } return r; },
    order: async (d, id) => { const r = await call({ ...d, action: 'saveOrder', id }); if (r.ok) { put('orders', r.order); dialog.close(); location.hash = `#order/${r.order.id}`; draw(); toast(`Order saved${mailed(r)}`); } return r; },
    stage: async (d, id) => { await run({ ...d, action: 'orderStatus', id }, 'orders', 'Tracking updated'); return { ok: true }; },
    paid: async (d, id) => { await run({ ...d, action: 'invoiceStatus', status: 'paid', id }, 'invoices', 'Invoice marked as paid'); return { ok: true }; },
    settings: async (d) => {
      const group = (p) => Object.fromEntries(Object.entries(d).filter(([k]) => k.startsWith(p)).map(([k, v]) => [k.slice(2), v]));
      const r = await call({ action: 'saveSettings', company: group('c.'), bank: group('b.') });
      if (r.ok) { db.settings = { ...r.settings, mailOn: db.settings.mailOn, hasBank: Boolean(r.settings.bank.bankName && r.settings.bank.accountNumber) }; dirty = false; draw(); toast('Settings saved'); }
      return r;
    },
    'test-mail': async (d) => {
      $('mail-out').textContent = 'Sending…';
      const r = await call({ ...d, action: 'testMail' });
      $('mail-out').textContent = !r.ok ? '' : r.emailed === 'sent' ? `Sent to ${r.to}. Check the inbox, and the spam folder.` : `Not sent. ${r.why || ''}`;
      return r;
    },
    invoice: async (d, id, form, how) => {
      let r = await call({ ...readInvoice(form), action: 'saveInvoice', id });
      if (!r.ok) return r;
      const saved = r.invoice; put('invoices', saved); dirty = false;
      localStorage.setItem('r2y-cur', saved.currency);
      if (how === 'send') { r = await call({ action: 'sendInvoice', id: saved.id }); if (r.ok) put('invoices', r.invoice); }
      history.replaceState(null, '', `#invoice/${saved.id}`); draw(); scrollTo(0, 0);
      if (r.ok) { toast(how === 'send' ? `Invoice sent to the client’s account${mailed(r)}` : 'Draft saved'); return r; }
      toast(`Saved as a draft. ${r.text}`); return { ok: true };
    },
  };
  async function onSubmit(e) {
    const form = e.target, kind = form.dataset.form; if (!forms[kind]) return;
    e.preventDefault();
    const buttons = form.querySelectorAll('button'), err = form.querySelector('.adm-error');
    if (err) err.hidden = true;
    const d = Object.fromEntries(new FormData(form)), how = e.submitter && e.submitter.value;
    buttons.forEach((b) => { b.disabled = true; });
    const r = await forms[kind](d, form.dataset.id, form, how);
    buttons.forEach((b) => { b.disabled = false; });
    if (!r.ok && err) { err.textContent = r.text; err.hidden = false; }
  }
  root.addEventListener('submit', onSubmit); dialog.addEventListener('submit', onSubmit);
  root.addEventListener('input', (e) => {
    if (e.target.id === 'shop-search') { search = e.target.value; const at = e.target.selectionStart; draw(); const s = $('shop-search'); s.focus(); try { s.setSelectionRange(at, at); } catch (_) {} return; }
    if (e.target.closest('[data-form=invoice], [data-form=settings]')) dirty = true;
    total();
  });
  root.addEventListener('change', (e) => { // choosing a client fills in their details
    if (e.target.name !== 'clientId') return;
    const c = client(e.target.value), form = e.target.form, set = (k, v) => { form.elements[k].value = v || ''; };
    set('to.name', c.id && c.name); set('to.phone', c.phone); set('to.address', place(c)); set('to.company', c.company); set('to.email', c.email);
    if (c.lang) set('lang', c.lang);
    $('order-pick').innerHTML = orderPick(c.id, '');
  });
  let last = location.hash;
  addEventListener('hashchange', () => {
    if (location.hash === last) return;
    if (dirty && !confirm('Leave without saving your changes?')) { history.replaceState(null, '', last); return; }
    dirty = false; last = location.hash; search = ''; draw(); scrollTo(0, 0);
  });
  addEventListener('beforeunload', (e) => { if (dirty) e.preventDefault(); });
  document.addEventListener('r2y:admin', load);
  document.addEventListener('r2y:signout', () => { db = null; dirty = false; root.innerHTML = ''; });
})();
