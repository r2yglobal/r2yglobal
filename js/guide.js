/* A short guide for people who are new here. Shown once per device.
   Visitors: a small "New here?" card, then four steps on the real buttons.
   Clients: four steps the first time their account opens (portal.js sends r2y:client).
   Any element with data-guide starts the visitor guide again. Text: [English, French, Arabic]. */
(function () {
  'use strict';
  const T = {
    ask: ['New here?', 'Première visite ?', 'زيارتك الأولى؟'], askD: ['See how to order from China with us, in four quick steps.', 'Découvrez en quatre étapes comment commander en Chine avec nous.', 'تعرّف في أربع خطوات سريعة على كيفية الطلب من الصين معنا.'],
    show: ['Show me', 'Me montrer', 'أرني'], no: ['No thanks', 'Non merci', 'لا، شكرًا'], next: ['Next', 'Suivant', 'التالي'], back: ['Back', 'Retour', 'السابق'], skip: ['Close guide', 'Fermer le guide', 'إغلاق الدليل'], done: ['Done', 'Terminé', 'تم'],
    of: ['Step {0} of {1}', 'Étape {0} sur {1}', 'الخطوة {0} من {1}'], join: ['Create account', 'Créer un compte', 'إنشاء حساب'], mine: ['Go to my account', 'Ouvrir mon compte', 'الذهاب إلى حسابي'],
    v1: ['How ordering works', 'Comment commander', 'كيف تطلب'], v1L: [['Create your free account', 'Send us the product and a picture', 'Agree the price with us', 'Follow it until it reaches your door'], ['Créez votre compte gratuit', 'Envoyez-nous le produit et une photo', 'Convenez du prix avec nous', 'Suivez-la jusqu’à votre porte'], ['أنشئ حسابك المجاني', 'أرسل لنا المنتج وصورة له', 'اتفق معنا على السعر', 'تابعه حتى يصل إلى بابك']],
    v2: ['Start with your account', 'Commencez par votre compte', 'ابدأ بحسابك'], v2D: ['Your orders, tracking and invoices are all in here. It’s free.', 'Vos commandes, leur suivi et vos factures sont réunis ici. C’est gratuit.', 'طلباتك وتتبعها وفواتيرك كلها هنا، والحساب مجاني.'],
    v3: ['Choose your language', 'Choisissez votre langue', 'اختر لغتك'], v3D: ['The whole website works in English, French and Arabic.', 'Tout le site est disponible en anglais, en français et en arabe.', 'الموقع كله متاح بالإنجليزية والفرنسية والعربية.'],
    v4: ['Ask us anything', 'Posez-nous vos questions', 'اسألنا عن أي شيء'], v4D: ['Not sure about something? Message our team on WhatsApp.', 'Une hésitation ? Écrivez à notre équipe sur WhatsApp.', 'لست متأكدًا من شيء؟ راسل فريقنا على واتساب.'],
    c1: ['Send an order', 'Passez une commande', 'أرسل طلبًا'], c1D: ['Add the product, a description and pictures, then choose sea or air freight.', 'Ajoutez le produit, une description et des photos, puis choisissez le fret maritime ou aérien.', 'أضف المنتج ووصفه وصوره، ثم اختر الشحن البحري أو الجوي.'],
    c2: ['Follow your orders', 'Suivez vos commandes', 'تابع طلباتك'], c2D: ['See each step here, from processing to delivered.', 'Retrouvez ici chaque étape, du traitement à la livraison.', 'شاهد هنا كل مرحلة، من المعالجة حتى التسليم.'],
    c3: ['Pay your invoices', 'Réglez vos factures', 'ادفع فواتيرك'], c3D: ['When we send an invoice, open it here, pay it and tell us you’ve paid.', 'Quand nous envoyons une facture, ouvrez-la ici, réglez-la et prévenez-nous.', 'عندما نرسل لك فاتورة، افتحها هنا وادفعها ثم أخبرنا بذلك.'],
    c4: ['Keep your details up to date', 'Gardez vos informations à jour', 'حدّث بياناتك'], c4D: ['Add your company and delivery address. We use them on your invoices.', 'Ajoutez votre entreprise et votre adresse de livraison : elles figurent sur vos factures.', 'أضف شركتك وعنوان التسليم، فنحن نستخدمهما في فواتيرك.'],
  };
  const root = document.documentElement, n = Math.max(0, ['en', 'fr', 'ar'].indexOf(root.lang)), t = (k) => T[k][n];
  const home = n ? `/${root.lang}` : '', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const seen = (k, set) => { try { if (set) localStorage.setItem(k, '1'); return Boolean(localStorage.getItem(k)); } catch (_) { return true; } }; // no memory: never nag
  const TOURS = {
    visitor: [{ k: 'v1', list: true }, { k: 'v2', at: '.header-tools .acct' }, { k: 'v3', at: '.header-tools .lang' }, { k: 'v4', at: '.wa-float' }],
    client: [{ k: 'c1', at: '#portal a[href="#new"]' }, { k: 'c2', at: '.pt-tabs a[href="#orders"]' }, { k: 'c3', at: '.pt-tabs a[href="#invoices"]' }, { k: 'c4', at: '.pt-tabs a[href="#details"]' }],
  };
  let ask = null, tour = null;

  /* ---------- the small invitation ---------- */
  function invite() {
    if (tour || ask) return;
    ask = document.createElement('aside');
    ask.className = 'guide-ask'; ask.setAttribute('aria-label', t('ask'));
    ask.innerHTML = `<b>${t('ask')}</b><p>${t('askD')}</p><div><button type="button" class="btn" data-guide>${t('show')}</button><button type="button" class="guide-link" data-no>${t('no')}</button></div>`;
    document.body.append(ask);
    ask.querySelector('[data-no]').addEventListener('click', dismiss);
  }
  function dismiss() { seen('r2y-guide', true); if (ask) ask.remove(); ask = null; }

  /* ---------- the steps ---------- */
  function start(kind) {
    if (tour) return;
    dismiss(); seen(`r2y-guide-${kind}`, true);
    const el = document.createElement('div');
    el.className = 'guide';
    el.innerHTML = '<i class="guide__ring" aria-hidden="true"></i><section class="guide__card" role="dialog" aria-modal="true" aria-labelledby="guide-t" tabindex="-1"></section>';
    tour = { kind, el, i: 0, from: document.activeElement };
    if (window.__lenis) window.__lenis.stop();
    document.body.append(el);
    // The page behind stays still while the guide is open
    for (const ev of ['wheel', 'touchmove']) el.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
    el.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey, true);
    addEventListener('resize', place); addEventListener('scroll', place, { passive: true });
    show(0);
  }
  function stop() {
    if (!tour) return;
    const { el, from } = tour;
    tour = null; el.remove();
    document.removeEventListener('keydown', onKey, true); removeEventListener('resize', place); removeEventListener('scroll', place);
    if (window.__lenis) window.__lenis.start();
    if (from && from.isConnected) from.focus({ preventScroll: true });
  }
  function show(i) {
    const steps = TOURS[tour.kind], s = steps[i], last = i === steps.length - 1, card = tour.el.querySelector('.guide__card');
    tour.i = i;
    const finish = tour.kind === 'client' ? `<button type="button" class="btn" data-go="end">${t('done')}</button>`
      : root.classList.contains('is-client') ? `<a class="btn" href="${home}/account">${t('mine')}</a>` : `<a class="btn" href="${home}/account#signup">${t('join')}</a>`;
    card.innerHTML = `<small>${t('of').replace('{0}', i + 1).replace('{1}', steps.length)}</small><button type="button" class="guide__x" data-go="end" aria-label="${t('skip')}">×</button><h2 id="guide-t">${t(s.k)}</h2>
      ${s.list ? `<ol>${t(`${s.k}L`).map((x) => `<li>${x}</li>`).join('')}</ol>` : `<p>${t(`${s.k}D`)}</p>`}
      <div class="guide__do">${i ? `<button type="button" class="guide-link" data-go="${i - 1}">${t('back')}</button>` : ''}${last ? finish : `<button type="button" class="btn" data-go="${i + 1}">${t('next')}</button>`}</div>`;
    const header = document.querySelector('.site-header'); if (header) header.classList.remove('is-hidden');
    const at = s.at && document.querySelector(s.at);
    if (at && !at.closest('.site-header, .wa-float')) at.scrollIntoView({ block: 'center', inline: 'center' });
    place(); card.focus({ preventScroll: true });
    if (!still) setTimeout(place, 420); // the header may still be sliding back in
  }
  function place() {
    if (!tour) return;
    const s = TOURS[tour.kind][tour.i], ring = tour.el.querySelector('.guide__ring'), card = tour.el.querySelector('.guide__card');
    const at = s.at && document.querySelector(s.at), r = at && at.getBoundingClientRect(), W = root.clientWidth, H = innerHeight, gap = 18, edge = 12;
    const on = Boolean(r && r.width);
    tour.el.classList.toggle('has-ring', on);
    if (!on) { card.style.left = `${Math.round((W - card.offsetWidth) / 2)}px`; card.style.top = `${Math.round(Math.max(edge, (H - card.offsetHeight) / 2))}px`; return; }
    Object.assign(ring.style, { left: `${r.left - 6}px`, top: `${r.top - 6}px`, width: `${r.width + 12}px`, height: `${r.height + 12}px` });
    const below = r.bottom + gap + card.offsetHeight < H - edge, top = below ? r.bottom + gap : Math.max(edge, r.top - gap - card.offsetHeight);
    card.style.top = `${Math.round(top)}px`;
    card.style.left = `${Math.round(Math.min(Math.max(edge, r.left + r.width / 2 - card.offsetWidth / 2), W - card.offsetWidth - edge))}px`;
  }
  function onClick(e) {
    const b = e.target.closest('[data-go]');
    if (b) { if (b.dataset.go === 'end') stop(); else show(Number(b.dataset.go)); } else if (e.target.closest('a')) stop();
  }
  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); stop(); return; }
    if (e.key !== 'Tab') return;
    const f = [...tour.el.querySelectorAll('a, button')], here = f.indexOf(document.activeElement); // keep the focus in the card
    e.preventDefault(); f[(here + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
  }

  document.addEventListener('click', (e) => { if (e.target.closest('[data-guide]')) start('visitor'); });
  document.addEventListener('r2y:client', () => { if (!seen('r2y-guide-client')) setTimeout(() => { if (document.querySelector(TOURS.client[0].at)) start('client'); }, 600); });
  const page = document.body.dataset.page;
  if (page && !['account', 'contact'].includes(page) && !root.classList.contains('is-client') && !seen('r2y-guide')) setTimeout(invite, 3500);
})();
