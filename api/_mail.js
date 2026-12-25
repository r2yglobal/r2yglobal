// Emails, sent through Resend (https://resend.com) when RESEND_API_KEY is set in Vercel.
// Every function answers 'sent', 'off' (no key) or 'failed', and never stops the action that called it.
const SITE = 'https://r2yglobal.com';
const FROM = () => process.env.MAIL_FROM || 'R2Y Global <contact@r2yglobal.com>';
const TEAM = () => process.env.NOTIFY_TO || 'contact@r2yglobal.com';
const mailOn = () => Boolean(process.env.RESEND_API_KEY);

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const oneLine = (s) => String(s).replace(/\s+/g, ' ').trim().slice(0, 180);

async function send({ to, subject, html, text, replyTo }) {
  if (!mailOn()) return { state: 'off' };
  try {
    const r = await fetch(process.env.MAIL_API || 'https://api.resend.com/emails', {
      method: 'POST', signal: AbortSignal.timeout(8000),
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: FROM(), to: [to], subject: oneLine(subject), html, text, ...(replyTo && { reply_to: replyTo }) }),
    });
    if (r.ok) return { state: 'sent' };
    const why = oneLine((await r.json().catch(() => ({}))).message || `Resend answered ${r.status}`);
    console.error('Email not sent:', why);
    return { state: 'failed', why };
  } catch (e) { console.error('Email not sent:', e.message); return { state: 'failed', why: 'The email service did not answer' }; }
}

/* ---------------- Emails to clients: [English, French, Arabic] ---------------- */
const L = {
  hello: ['Hello {0},', 'Bonjour {0},', 'مرحبًا {0}،'],
  invS: ['Your invoice {0} is ready', 'Votre facture {0} est prête', 'فاتورتك {0} جاهزة'],
  invT: ['Your invoice is ready. The total is {0}.', 'Votre facture est prête. Le total est de {0}.', 'فاتورتك جاهزة، والمبلغ الإجمالي {0}.'],
  invB: ['See invoice and pay', 'Voir et régler la facture', 'عرض الفاتورة والدفع'],
  stS: ['Order {0}: {1}', 'Commande {0} : {1}', 'الطلب {0}: {1}'],
  stT: ['Your order “{0}” has moved to a new step: {1}.', 'Votre commande « {0} » est passée à une nouvelle étape : {1}.', 'انتقل طلبك «{0}» إلى مرحلة جديدة: {1}.'],
  edS: ['Order {0} was updated', 'Votre commande {0} a été modifiée', 'تم تحديث الطلب {0}'],
  edT: ['We’ve updated the details of your order “{0}”.', 'Nous avons mis à jour les informations de votre commande « {0} ».', 'حدّثنا تفاصيل طلبك «{0}».'],
  stB: ['Follow your order', 'Suivre ma commande', 'تابع طلبك'],
  due: ['Payment due', 'Échéance', 'تاريخ الاستحقاق'], order: ['Order', 'Commande', 'الطلب'], qty: ['Quantity', 'Quantité', 'الكمية'], mode: ['Transport', 'Transport', 'وسيلة النقل'], where: ['Location', 'Lieu', 'الموقع'],
  carrier: ['Carrier', 'Transporteur', 'شركة النقل'], track: ['Tracking number', 'Numéro de suivi', 'رقم التتبع'], eta: ['Estimated arrival', 'Arrivée estimée', 'الوصول المتوقع'], note: ['Note from R2Y', 'Note de R2Y', 'ملاحظة من R2Y'],
  foot: ['Questions? Reply to this email or message us on WhatsApp: {0}', 'Une question ? Répondez à cet e-mail ou écrivez-nous sur WhatsApp : {0}', 'لديك سؤال؟ ردّ على هذه الرسالة أو راسلنا على واتساب: {0}'],
  requested: ['Under review', 'En cours d’étude', 'قيد المراجعة'], processing: ['Processing', 'En traitement', 'قيد المعالجة'], production: ['In production', 'En production', 'قيد التصنيع'], quality: ['Quality check', 'Contrôle qualité', 'فحص الجودة'], shipped: ['Shipped', 'Expédiée', 'تم الشحن'], customs: ['Customs', 'Douane', 'الجمارك'], delivery: ['Out for delivery', 'En livraison', 'خارج للتسليم'], delivered: ['Delivered', 'Livrée', 'تم التسليم'], cancelled: ['Cancelled', 'Annulée', 'ملغى'],
  sea: ['Sea freight', 'Fret maritime', 'شحن بحري'], air: ['Air freight', 'Fret aérien', 'شحن جوي'], rail: ['Rail freight', 'Fret ferroviaire', 'شحن بالقطار'], express: ['Express courier', 'Express', 'شحن سريع'], road: ['Road freight', 'Fret routier', 'شحن بري'],
};
const PHONE = '+86 195 0527 5774';
const speak = (lang) => { const i = Math.max(0, ['en', 'fr', 'ar'].indexOf(lang)); return (k, ...v) => v.reduce((s, x, n) => s.replace(`{${n}}`, () => x), L[k][i]); };
const locale = (l) => (l === 'ar' ? 'ar-u-nu-latn' : l === 'fr' ? 'fr-FR' : 'en-GB');
const money = (c, cur, l) => new Intl.NumberFormat(locale(l), { style: 'currency', currency: cur, currencyDisplay: 'code' }).format(c / 100);
const day = (d, l) => (d ? new Intl.DateTimeFormat(locale(l), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d)) : '');

function letter(lang, { name, lines, facts, button, url }) {
  const t = speak(lang), rtl = lang === 'ar', side = rtl ? 'right' : 'left', rows = facts.filter(([, v]) => v);
  const p = (s) => `<p style="margin:0 0 16px;white-space:pre-line">${esc(s)}</p>`;
  return {
    html: `<!doctype html><html lang="${lang}" dir="${rtl ? 'rtl' : 'ltr'}"><body style="margin:0;background:#f3efeb;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.6;color:#23150c"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3efeb"><tr><td align="center" style="padding:28px 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden"><tr><td style="background:#150c06;padding:20px 28px;color:#ffffff;font-size:22px;font-weight:bold;text-align:${side}">R2Y GLOBAL</td></tr><tr><td dir="${rtl ? 'rtl' : 'ltr'}" style="padding:28px;text-align:${side}">${p(t('hello', name))}${lines.map(p).join('')}${rows.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px">${rows.map(([k, v]) => `<tr><td style="padding:9px 0;border-bottom:1px solid #e8dfd7;color:#6d5a4c;text-align:${side}">${esc(k)}</td><td style="padding:9px 0;border-bottom:1px solid #e8dfd7;text-align:${rtl ? 'left' : 'right'}"><span dir="auto">${esc(v)}</span></td></tr>`).join('')}</table>` : ''}<a href="${esc(url)}" style="display:inline-block;background:#b8481f;color:#ffffff;text-decoration:none;font-weight:bold;padding:13px 24px;border-radius:999px">${esc(button)}</a><p style="margin:26px 0 0;font-size:14px;color:#6d5a4c">${esc(t('foot', '\u2066' + PHONE + '\u2069'))}<br>R2Y GLOBAL LIMITED</p></td></tr></table></td></tr></table></body></html>`,
    text: [t('hello', name), ...lines, rows.map(([k, v]) => `${k}: ${v}`).join('\n'), `${button}: ${url}`, t('foot', PHONE)].filter(Boolean).join('\n\n'),
  };
}
const account = (lang, hash) => `${SITE}${lang === 'en' ? '' : `/${lang}`}/account#${hash}`;
const mail = async (c, lang, subject, body) => (c && c.email ? (await send({ to: c.email, replyTo: TEAM(), subject, ...letter(lang, { name: c.name, ...body }) })).state : 'off');

const invoiceReady = (c, inv) => {
  const t = speak(inv.lang), total = money(inv.total, inv.currency, inv.lang);
  return mail(c, inv.lang, t('invS', inv.no), { lines: [t('invT', total)], facts: [[t('order'), inv.orderNo], [t('due'), day(inv.due, inv.lang)]], button: t('invB'), url: account(inv.lang, 'invoices') });
};
const facts = (t, o, lang) => [[t('mode'), L[o.mode] && t(o.mode)], [t('carrier'), o.carrier], [t('track'), o.trackingNumber], [t('eta'), ['delivered', 'cancelled'].includes(o.status) ? '' : day(o.eta, lang)]];
const orderMoved = (c, o) => {
  const t = speak(c.lang), h = o.history.at(-1), stage = t(o.status);
  return mail(c, c.lang, t('stS', o.no, stage), { lines: [t('stT', o.title, stage), h.note].filter(Boolean), facts: [[t('where'), h.location], ...facts(t, o, c.lang)], button: t('stB'), url: account(c.lang, `order/${o.id}`) });
};
const orderEdited = (c, o) => {
  const t = speak(c.lang);
  return mail(c, c.lang, t('edS', o.no), { lines: [t('edT', o.title), o.note && `${t('note')}: ${o.note}`].filter(Boolean), facts: [[t('qty'), o.quantity], ...facts(t, o, c.lang)], button: t('stB'), url: account(c.lang, `order/${o.id}`) });
};

/* ---------------- Emails to the R2Y team ---------------- */
const table = (rows) => `<table>${rows.map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#7a5a3a">${esc(k)}</td><td>${esc(v || '—')}</td></tr>`).join('')}</table>`;
const newMessage = (m) => send({
  to: TEAM(), replyTo: m.email, subject: `New website message from ${m.name}`,
  html: `${table(['name', 'email', 'phone', 'company', 'country', 'service', 'lang'].map((k) => [k, m[k]]))}<p style="white-space:pre-wrap">${esc(m.message)}</p>`,
});
const newOrder = (c, o) => send({
  to: TEAM(), replyTo: c.email, subject: `New order ${o.no} from ${c.name}`,
  html: `${table([['product', o.title], ['quantity', o.quantity], ['freight', o.mode], ['deliver to', o.destination], ['pictures', String(o.pictures.length)], ['client', c.name], ['phone', c.phone], ['email', c.email]])}<p style="white-space:pre-wrap">${esc(o.description)}</p><p><a href="${SITE}/admin#order/${esc(o.id)}">Open it in the admin</a></p>`,
});
const test = () => send({ to: TEAM(), subject: 'R2Y Global: test email', html: '<p>Emails from the website work. Clients will now hear about invoices and order updates by email.</p>' });

module.exports = { mailOn, TEAM, invoiceReady, orderMoved, orderEdited, newMessage, newOrder, test };
