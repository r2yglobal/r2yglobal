// Emails, sent through Resend (https://resend.com) when RESEND_API_KEY is set in Vercel.
// Every function answers 'sent', 'off' (no key) or 'failed', and never stops the action that called it.
const S = require('./_shop');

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
  invH: ['Your invoice is ready', 'Votre facture est prête', 'فاتورتك جاهزة'], invT: ['You’ll find the invoice and the payment details in your account.', 'Vous trouverez la facture et les informations de paiement dans votre compte.', 'ستجد الفاتورة وبيانات الدفع في حسابك.'],
  invB: ['See invoice and pay', 'Voir et régler la facture', 'عرض الفاتورة والدفع'],
  stS: ['Order {0}: {1}', 'Commande {0} : {1}', 'الطلب {0}: {1}'],
  stH: ['Your order: {0}', 'Votre commande : {0}', 'طلبك: {0}'],
  stT: ['Your order “{0}” has moved to a new step: {1}.', 'Votre commande « {0} » est passée à une nouvelle étape : {1}.', 'انتقل طلبك «{0}» إلى مرحلة جديدة: {1}.'],
  edH: ['Your order was updated', 'Votre commande a été modifiée', 'تم تحديث طلبك'], edS: ['Order {0} was updated', 'Votre commande {0} a été modifiée', 'تم تحديث الطلب {0}'],
  edT: ['We’ve updated the details of your order “{0}”.', 'Nous avons mis à jour les informations de votre commande « {0} ».', 'حدّثنا تفاصيل طلبك «{0}».'],
  stB: ['Follow your order', 'Suivre ma commande', 'تابع طلبك'],
  due: ['Payment due', 'Échéance', 'تاريخ الاستحقاق'], order: ['Order', 'Commande', 'الطلب'], qty: ['Quantity', 'Quantité', 'الكمية'], mode: ['Transport', 'Transport', 'وسيلة النقل'], where: ['Location', 'Lieu', 'الموقع'],
  carrier: ['Carrier', 'Transporteur', 'شركة النقل'], track: ['Tracking number', 'Numéro de suivi', 'رقم التتبع'], eta: ['Estimated arrival', 'Arrivée estimée', 'الوصول المتوقع'], note: ['Note from R2Y', 'Note de R2Y', 'ملاحظة من R2Y'],
  help: ['Questions? Reply to this email, or message us on WhatsApp.', 'Une question ? Répondez à cet e-mail ou écrivez-nous sur WhatsApp.', 'لديك سؤال؟ ردّ على هذه الرسالة أو راسلنا على واتساب.'],
  wa: ['Message us on WhatsApp', 'Écrire sur WhatsApp', 'راسلنا على واتساب'],
  reg: ['Hong Kong Business Registration No. {0}', 'N° d’enregistrement commercial (Hong Kong) : {0}', 'رقم التسجيل التجاري في هونغ كونغ: {0}'],
  office: ['Office', 'Bureau', 'المكتب'], phone: ['Phone and WhatsApp', 'Téléphone et WhatsApp', 'الهاتف وواتساب'], email: ['Email', 'E-mail', 'البريد الإلكتروني'], web: ['Website', 'Site web', 'الموقع'], hours: ['Hours', 'Horaires', 'ساعات العمل'],
  open: ['Mon–Sat, 9:00–18:00 China time', 'Lun–sam, 9h00–18h00, heure de Chine', 'من الاثنين إلى السبت، 9:00–18:00 بتوقيت الصين'],
  tryS: ['Test: {0}', 'Test : {0}', 'تجربة: {0}'],
  tryT: ['This is a test email from R2Y Global. The order below is only an example.', 'Ceci est un e-mail de test de R2Y Global. La commande ci-dessous n’est qu’un exemple.', 'هذه رسالة تجريبية من R2Y Global، والطلب أدناه مجرد مثال.'],
  tryO: ['Sample product', 'Produit d’exemple', 'منتج تجريبي'],
  why: ['You received this email because you have an account with R2Y Global.', 'Vous recevez cet e-mail car vous avez un compte chez R2Y Global.', 'وصلتك هذه الرسالة لأن لديك حسابًا لدى R2Y Global.'],
  inv: ['Invoice', 'Facture', 'الفاتورة'], total: ['Total to pay', 'Total à payer', 'المبلغ المطلوب'],  requested: ['Under review', 'En cours d’étude', 'قيد المراجعة'], processing: ['Processing', 'En traitement', 'قيد المعالجة'], production: ['In production', 'En production', 'قيد التصنيع'], quality: ['Quality check', 'Contrôle qualité', 'فحص الجودة'], shipped: ['Shipped', 'Expédiée', 'تم الشحن'], customs: ['Customs', 'Douane', 'الجمارك'], delivery: ['Out for delivery', 'En livraison', 'خارج للتسليم'], delivered: ['Delivered', 'Livrée', 'تم التسليم'], cancelled: ['Cancelled', 'Annulée', 'ملغى'],
  sea: ['Sea freight', 'Fret maritime', 'شحن بحري'], air: ['Air freight', 'Fret aérien', 'شحن جوي'], rail: ['Rail freight', 'Fret ferroviaire', 'شحن بالقطار'], express: ['Express courier', 'Express', 'شحن سريع'], road: ['Road freight', 'Fret routier', 'شحن بري'],
};
const speak = (lang) => { const i = Math.max(0, ['en', 'fr', 'ar'].indexOf(lang)); return (k, ...v) => v.reduce((s, x, n) => s.replace(`{${n}}`, () => x), L[k][i]); };
const locale = (l) => (l === 'ar' ? 'ar-u-nu-latn' : l === 'fr' ? 'fr-FR' : 'en-GB');
const money = (c, cur, l) => new Intl.NumberFormat(locale(l), { style: 'currency', currency: cur, currencyDisplay: 'code' }).format(c / 100);
const day = (d, l) => (d ? new Intl.DateTimeFormat(locale(l), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(d)) : '');


/* ---------------- The design ----------------
   Tables and inline styles, because that is what email apps understand. Colours follow the website. */
const C = { ink: '#1e1209', text: '#3a2a20', muted: '#75655a', line: '#e9e0d8', page: '#f1ebe5', accent: '#b8481f', soft: '#f08a56' };
const FONT = "font-family:'Instrument Sans','Segoe UI',Helvetica,Arial,sans-serif";
const box = (inner, attrs = '', style = '') => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" ${attrs} style="border-collapse:collapse;${style}">${inner}</table>`;
const ltr = (s) => `<span dir="ltr">${esc(s)}</span>`;

// Seven bars, filled up to where the order is, like the route in the client's account
function route(status, t, side) {
  const at = S.STAGES.indexOf(status);
  if (at < 0) return '';
  return `${box(`<tr>${S.STAGES.map((_, i) => `<td width="14%" style="padding:0 2px"><div style="height:6px;line-height:6px;font-size:0;border-radius:3px;background:${i <= at ? C.accent : C.line}">&nbsp;</div></td>`).join('')}</tr>`, '', 'margin:0 0 8px')}
${box(`<tr><td style="font-size:13px;color:${C.muted};text-align:${side}">${esc(t(S.STAGES[0]))}</td><td style="font-size:13px;color:${C.muted};text-align:${side === 'left' ? 'right' : 'left'}">${esc(t(S.STAGES.at(-1)))}</td></tr>`, '', 'margin:0 0 26px')}`;
}

/* One email. title: the headline; big: [label, amount]; stage: draws the route; lines: paragraphs; note: a message from R2Y; facts: [label, value] */
function letter(lang, company, { name, title, big, stage, lines = [], note, facts = [], button, url, preview, team }) {
  const t = speak(lang), rtl = lang === 'ar', dir = rtl ? 'rtl' : 'ltr', side = rtl ? 'right' : 'left', other = rtl ? 'left' : 'right';
  const rows = facts.filter(([, v]) => v), wa = `https://wa.me/${company.phone.replace(/\D/g, '')}`;
  const p = (x) => `<p style="margin:0 0 18px;white-space:pre-line">${esc(x)}</p>`;
  const about = [[t('office'), esc(lang === 'en' || company.address !== S.COMPANY.address ? company.address : { fr: 'Shenzhen, Guangdong, Chine', ar: 'شنتشن، قوانغدونغ، الصين' }[lang])], [t('phone'), `<a href="${wa}" style="color:#ffffff;text-decoration:none">${ltr(company.phone)}</a>`], [t('email'), `<a href="mailto:${esc(company.email)}" style="color:#ffffff;text-decoration:none">${ltr(company.email)}</a>`], [t('web'), `<a href="${SITE}" style="color:#ffffff;text-decoration:none">${ltr(company.website)}</a>`], [t('hours'), esc(t('open'))]];
  const html = `<!doctype html>
<html lang="${lang}" dir="${dir}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${esc(title)}</title>
<style>@media (max-width:480px){.pad{padding-left:22px !important;padding-right:22px !important}.h{font-size:24px !important}.big{font-size:28px !important}}</style></head>
<body style="margin:0;padding:0;background:${C.page}"><div style="display:none;max-height:0;overflow:hidden;font-size:1px;color:${C.page}">${esc(preview || lines[0] || '')}${'&#8199;&#847; '.repeat(40)}</div>
${box(`<tr><td align="center" style="padding:28px 12px">
${box(`<tr><td bgcolor="${C.ink}" style="background:${C.ink};border-radius:18px 18px 0 0;overflow:hidden;color:#ffffff;font-size:26px;font-weight:bold"><a href="${SITE}" style="color:#ffffff;text-decoration:none"><img src="${SITE}/assets/mail-header.jpg" width="600" alt="R2Y GLOBAL" style="display:block;width:100%;height:auto;border:0;border-radius:18px 18px 0 0;${FONT};color:#ffffff"></a></td></tr>
<tr><td class="pad" dir="${dir}" bgcolor="#ffffff" style="background:#ffffff;padding:38px 40px 34px;text-align:${side}">
<h1 class="h" style="margin:0 0 22px;font-size:28px;line-height:1.25;font-weight:bold;color:${C.ink}">${esc(title)}</h1>
${stage ? route(stage, t, side) : ''}${name ? p(t('hello', name)) : ''}${lines.map(p).join('')}
${note ? box(`<tr><td style="background:${C.page};border-radius:12px;padding:16px 20px;text-align:${side}"><b style="color:${C.ink}">${esc(team ? 'Message' : t('note'))}</b><br><span dir="auto" style="white-space:pre-line">${esc(note)}</span></td></tr>`, '', 'margin:0 0 22px;border-collapse:separate') : ''}
${big ? box(`<tr><td style="background:${C.page};border-radius:14px;padding:20px 24px;text-align:${side}"><span style="font-size:14px;color:${C.muted}">${esc(big[0])}</span><br><b class="big" style="font-size:32px;line-height:1.3;color:${C.ink}">${ltr(big[1])}</b></td></tr>`, '', 'margin:0 0 22px;border-collapse:separate') : ''}
${rows.length ? box(rows.map(([k, v]) => `<tr><td valign="top" style="padding:12px 0;border-bottom:1px solid ${C.line};color:${C.muted};text-align:${side}">${esc(k)}</td><td valign="top" style="padding:12px 0;border-bottom:1px solid ${C.line};color:${C.ink};font-weight:bold;text-align:${other}"><span dir="auto">${esc(v)}</span></td></tr>`).join(''), '', 'margin:0 0 30px') : ''}
${button ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="${C.accent}" style="background:${C.accent};border-radius:999px"><a href="${esc(url)}" style="display:inline-block;padding:15px 30px;color:#ffffff;font-size:16px;font-weight:bold;text-decoration:none">${esc(button)}</a></td></tr></table>` : ''}
${team ? '' : `<p style="margin:30px 0 0;padding-top:22px;border-top:1px solid ${C.line};font-size:15px;color:${C.muted}">${esc(t('help'))}<br><a href="${wa}" style="color:${C.accent};font-weight:bold">${esc(t('wa'))}</a></p>`}
</td></tr>
<tr><td class="pad" dir="${dir}" bgcolor="${C.ink}" style="background:${C.ink};border-radius:0 0 18px 18px;padding:30px 40px;text-align:${side};color:#cdbfb3;font-size:14px;line-height:1.6">
<b style="color:#ffffff;font-size:16px">${ltr(company.name)}</b><br>${esc(t('reg', '\u2066' + company.registration + '\u2069'))}
${box(about.map(([k, v]) => `<tr><td valign="top" width="38%" style="padding:5px 0;color:#a8978a;font-size:14px;text-align:${side}">${esc(k)}</td><td valign="top" style="padding:5px 0;color:#ffffff;font-size:14px;text-align:${side}">${v}</td></tr>`).join(''), '', 'margin:16px 0 0')}
</td></tr>`, 'class="card"', `max-width:600px;margin:0 auto;border-collapse:separate;${FONT};font-size:16px;line-height:1.6;color:${C.text}`)}
${team ? '' : `<p dir="${dir}" style="max-width:560px;margin:18px auto 0;${FONT};font-size:12px;line-height:1.5;color:${C.muted};text-align:center">${esc(t('why'))}</p>`}
</td></tr>`, `bgcolor="${C.page}"`, `background:${C.page}`)}</body></html>`;
  const text = [title, name && t('hello', name), ...lines, note && `${team ? 'Message' : t('note')}: ${note}`, big && big.join(': '), rows.map(([k, v]) => `${k}: ${v}`).join('\n'), button && `${button}: ${url}`,
    !team && t('help'), [company.name, t('reg', company.registration), company.address, company.phone, company.email, company.website].join('\n')].filter(Boolean).join('\n\n');
  return { html, text };
}
const account = (lang, hash) => `${SITE}${lang === 'en' ? '' : `/${lang}`}/account#${hash}`;
async function mail(c, lang, subject, body) {
  if (!mailOn() || !c || !c.email) return 'off';
  const { company } = await S.settings();
  return (await send({ to: c.email, replyTo: TEAM(), subject, ...letter(lang, company, { name: c.name, ...body }) })).state;
}

const invoiceReady = (c, inv) => {
  const t = speak(inv.lang), total = money(inv.total, inv.currency, inv.lang);
  return mail(c, inv.lang, t('invS', inv.no), { title: t('invH'), preview: `${t('total')}: ${total}`, lines: [t('invT')], big: [t('total'), total], facts: [[t('inv'), inv.no], [t('order'), inv.orderNo], [t('due'), day(inv.due, inv.lang)]], button: t('invB'), url: account(inv.lang, 'invoices') });
};
const facts = (t, o, lang) => [[t('order'), o.no], [t('mode'), L[o.mode] && t(o.mode)], [t('carrier'), o.carrier], [t('track'), o.trackingNumber], [t('eta'), ['delivered', 'cancelled'].includes(o.status) ? '' : day(o.eta, lang)]];
const orderMoved = (c, o) => {
  const t = speak(c.lang), h = o.history.at(-1), stage = t(o.status);
  return mail(c, c.lang, t('stS', o.no, stage), { title: t('stH', stage), stage: o.status, lines: [t('stT', o.title, stage)], note: h.note, facts: [[t('where'), h.location], ...facts(t, o, c.lang)], button: t('stB'), url: account(c.lang, `order/${o.id}`) });
};
const orderEdited = (c, o) => {
  const t = speak(c.lang);
  return mail(c, c.lang, t('edS', o.no), { title: t('edH'), stage: o.status, lines: [t('edT', o.title)], note: o.note, facts: [[t('qty'), o.quantity], ...facts(t, o, c.lang)], button: t('stB'), url: account(c.lang, `order/${o.id}`) });
};

/* ---------------- Emails to the R2Y team, in English ---------------- */
async function tell(subject, replyTo, body) {
  if (!mailOn()) return { state: 'off' };
  let company = S.COMPANY;
  try { ({ company } = await S.settings()); } catch (_) { /* no storage: use the usual details */ }
  return send({ to: TEAM(), replyTo, subject, ...letter('en', company, { team: true, ...body }) });
}
const newMessage = (m) => tell(`New website message from ${m.name}`, m.email, {
  title: 'New website message', lines: [`${m.name} wrote to you through the contact form. Reply to this email to answer them.`], note: m.message,
  facts: [['Name', m.name], ['Email', m.email], ['Phone', m.phone], ['Company', m.company], ['Country', m.country], ['Service', m.service], ['Language', m.lang]], button: 'Open messages', url: `${SITE}/admin#messages`,
});
const newOrder = (c, o) => tell(`New order ${o.no} from ${c.name}`, c.email, {
  title: 'New order from a client', lines: [`${c.name} sent an order from their account. Reply to this email to answer them.`], note: o.description,
  facts: [['Order', o.no], ['Product', o.title], ['Quantity', o.quantity], ['Freight', speak('en')(o.mode)], ['Deliver to', o.destination], ['Pictures', String(o.pictures.length)], ['Client', c.name], ['Phone', c.phone], ['Email', c.email]], button: 'Open the order', url: `${SITE}/admin#order/${o.id}`,
});
const test = () => tell('R2Y Global: test email', '', { title: 'Your emails work', lines: ['This is how emails from r2yglobal.com look. Clients now hear about invoices and order updates by email.'], button: 'Open the admin', url: `${SITE}/admin` });

// The same email a client gets when an order ships, with example details, to any address
async function sample(to, lang) {
  if (!mailOn()) return { state: 'off' };
  const t = speak(lang), stage = t('shipped'), { company } = await S.settings();
  const o = { no: 'R2Y-0000', mode: 'sea', carrier: 'COSCO', trackingNumber: 'TEST123456', eta: Date.now() + 30 * 864e5, status: 'shipped' };
  return send({ to, replyTo: TEAM(), subject: t('tryS', t('stS', o.no, stage)), ...letter(lang, company, { title: t('stH', stage), stage: o.status, lines: [t('tryT'), t('stT', t('tryO'), stage)], facts: facts(t, o, lang), button: t('stB'), url: account(lang, 'home') }) });
}

module.exports = { mailOn, TEAM, invoiceReady, orderMoved, orderEdited, newMessage, newOrder, test, sample };
