/* R2Y Global — shared site script: layout, language, motion. */
(function () {
  'use strict';

  /* ---------------- Company details (edit here) ---------------- */
  const SITE = {
    email: 'contact@r2yglobal.com',
    phone: '+86 195 0527 5774',
    phoneRaw: '+8619505275774',
    whatsapp: 'https://wa.me/8619505275774',
    mapEmbed: 'https://www.google.com/maps?q=Shenzhen,+Guangdong,+China&z=11&output=embed',
  };

  const LANGS = { en: 'EN', fr: 'FR', ar: 'ع' };
  const DICT = window.R2Y_I18N || {};

  /* ---------------- Icons ---------------- */
  const sv = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
  const ICONS = {
    arrow: sv('<path d="M5 12h14M13 6l6 6-6 6"/>'),
    back: sv('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
    check: sv('<circle cx="12" cy="12" r="9"/><path d="m8 12.5 2.6 2.5L16 9.5"/>'),
    mail: sv('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 6.5 8.5 7 8.5-7"/>'),
    phone: sv('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>'),
    pin: sv('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
    clock: sv('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    ship: sv('<path d="M3 17l1.5 3h15L21 17M5 17V11h14v6M8 11V6h8v5M12 3v3"/><path d="M2 21c2 0 2-1 4-1s2 1 4 1 2-1 4-1 2 1 4 1 2-1 4-1"/>'),
    plane: sv('<path d="M10.5 13 4 11l1-2 7 .5L16.5 5a2 2 0 0 1 3 3L15 12.5l.5 7-2 1-2-6.5L8 17v3l-1.5 1L5 18l-3-1.5L3 15h3z"/>'),
    train: sv('<rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M9 21l1.5-4M15 21l-1.5-4"/><circle cx="9" cy="14" r=".6" fill="currentColor"/><circle cx="15" cy="14" r=".6" fill="currentColor"/>'),
    parcel: sv('<path d="M3 7.5 12 3l9 4.5v9L12 21l-9-4.5z"/><path d="M3 7.5 12 12l9-4.5M12 12v9M7.5 5.2l9 4.6"/>'),
    search: sv('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>'),
    shield: sv('<path d="M12 3 4.5 6v6c0 4.4 3.2 8 7.5 9 4.3-1 7.5-4.6 7.5-9V6z"/><path d="m9 12 2 2 4-4"/>'),
    doc: sv('<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>'),
    truck: sv('<path d="M3 6h11v10H3zM14 9h4l3 3v4h-7"/><circle cx="7" cy="17.5" r="1.8"/><circle cx="17" cy="17.5" r="1.8"/>'),
    warehouse: sv('<path d="M3 20V8l9-5 9 5v12"/><path d="M7 20v-8h10v8M7 15h10"/>'),
    tag: sv('<path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/>'),
    map: sv('<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><path d="M9 9.5h6"/>'),
    chat: sv('<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>'),
    route: sv('<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6"/>'),
    receipt: sv('<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>'),
    whatsapp: '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.9S23.2 3 16 3zm0 23.4c-2.1 0-4.1-.6-5.9-1.7l-.4-.3-3.8 1.2 1.2-3.7-.3-.4a10.5 10.5 0 0 1-1.7-5.7C5.1 10 10 5.2 16 5.2S26.9 10 26.9 15.8 22 26.4 16 26.4zm6-7.8c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.7 8.7 0 0 1-4.4-3.8c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4s-1.2 1.1-1.2 2.8 1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.8 5 2.2.9 3 1 4.1.8.7-.1 1.9-.8 2.2-1.5s.3-1.4.2-1.5-.3-.2-.6-.3z"/></svg>',
  };
  const SERVICE_ICON = { sourcing: 'search', quality: 'shield', customs: 'doc', shipping: 'truck', warehousing: 'warehouse', samples: 'tag' };

  /* ---------------- Language ---------------- */
  function detectLang() {
    const q = new URLSearchParams(location.search).get('lang');
    if (q && DICT[q]) return q;
    try { const s = localStorage.getItem('r2y-lang'); if (s && DICT[s]) return s; } catch (_) {}
    const nav = (navigator.language || 'en').slice(0, 2);
    return DICT[nav] ? nav : 'en';
  }
  let lang = detectLang();
  const t = (key) => {
    const v = (DICT[lang] && DICT[lang][key]) ?? (DICT.en && DICT.en[key]);
    return v == null ? key : v;
  };

  function setDocLang() {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }

  function applyI18n(root = document) {
    root.querySelectorAll('[data-i18n]').forEach((el) => {
      const v = t(el.dataset.i18n);
      if (el.dataset.splitDone) splitWords(el, v); else el.textContent = v;
    });
    root.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    root.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
    root.querySelectorAll('[data-i18n-list]').forEach((el) => {
      const items = t(el.dataset.i18nList);
      el.innerHTML = (Array.isArray(items) ? items : []).map((x) => `<li>${ICONS.check}<span>${esc(x)}</span></li>`).join('');
    });
    const md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute('content', t('meta.desc'));
    document.querySelectorAll('.lang button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
  }

  function setLang(next) {
    if (!DICT[next] || next === lang) return;
    lang = next;
    try { localStorage.setItem('r2y-lang', lang); } catch (_) {}
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) { url.searchParams.set('lang', lang); history.replaceState(null, '', url); }
    setDocLang();
    applyI18n();
    renderTicker();
    document.dispatchEvent(new CustomEvent('r2y:lang', { detail: { lang } }));
    if (window.ScrollTrigger) requestAnimationFrame(() => window.ScrollTrigger.refresh());
  }

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const img = (id, w = 1200) => (id.startsWith('http') || id.startsWith('/') ? id : `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`);

  /* ---------------- Layout: header, menu, footer ---------------- */
  const PAGES = [
    ['home', '/', 'nav.home'], ['services', '/services', 'nav.services'], ['about', '/about', 'nav.about'],
    ['blog', '/blog', 'nav.blog'], ['contact', '/contact', 'nav.contact'],
  ];
  const page = document.body.dataset.page || '';
  const logoHTML = `<span class="logo-mark" aria-hidden="true"><b>R2Y<sup>®</sup></b><small>GLOBAL</small></span><span class="sr-only">R2Y Global</span>`;
  const langHTML = `<div class="lang" role="group" data-i18n-aria="nav.lang">${Object.entries(LANGS).map(([k, l]) => `<button type="button" data-lang="${k}" lang="${k}" aria-pressed="false">${l}</button>`).join('')}</div>`;
  const navLinks = PAGES.map(([id, href, key]) => `<a href="${href}" data-i18n="${key}"${id === page ? ' aria-current="page"' : ''}></a>`).join('');

  function renderLayout() {
    const header = document.getElementById('site-header');
    if (header) {
      header.className = 'site-header';
      header.innerHTML = `
        <div class="wrap">
          <a class="logo" href="/">${logoHTML}</a>
          <nav class="nav" aria-label="Main">${navLinks}</nav>
          <div class="header-tools">
            ${langHTML}
            <a class="btn" href="/contact" data-i18n="nav.quote"></a>
            <button class="burger" type="button" aria-expanded="false" aria-controls="mobile-menu" data-i18n-aria="nav.menu"><span></span></button>
          </div>
        </div>`;
      const menu = document.createElement('div');
      menu.className = 'mobile-menu';
      menu.id = 'mobile-menu';
      menu.setAttribute('aria-hidden', 'true');
      menu.innerHTML = `
        <div class="mobile-menu__top"><a class="logo" href="/">${logoHTML}</a><button class="close" type="button" data-i18n="nav.close"></button></div>
        <nav aria-label="Mobile">${navLinks}</nav>
        <div class="mobile-menu__foot">${langHTML}
          <div class="btn-row"><a class="btn" href="/contact" data-i18n="nav.quote"></a><a class="btn btn--ghost" href="${SITE.whatsapp}" target="_blank" rel="noopener">${ICONS.whatsapp}<span data-i18n="hero.wa"></span></a></div>
        </div>`;
      document.body.appendChild(menu);
      const burger = header.querySelector('.burger');
      const toggle = (open) => {
        menu.classList.toggle('is-open', open);
        menu.setAttribute('aria-hidden', String(!open));
        burger.setAttribute('aria-expanded', String(open));
        document.documentElement.style.overflow = open ? 'hidden' : '';
        if (open) menu.querySelector('.close').focus();
      };
      burger.addEventListener('click', () => toggle(true));
      menu.querySelector('.close').addEventListener('click', () => { toggle(false); burger.focus(); });
      menu.addEventListener('keydown', (e) => { if (e.key === 'Escape') { toggle(false); burger.focus(); } });
    }

    const footer = document.getElementById('site-footer');
    if (footer) {
      footer.className = 'site-footer';
      const svcLinks = ['sourcing', 'quality', 'customs', 'shipping', 'warehousing', 'samples']
        .map((k) => `<li><a href="/services#${k}" data-i18n="svc.${k}.t"></a></li>`).join('');
      footer.innerHTML = `
        <div class="wrap">
          <div class="footer-grid">
            <div class="footer-brand"><a class="logo" href="/">${logoHTML}</a><p data-i18n="footer.tagline"></p></div>
            <div><h4 data-i18n="footer.company"></h4><ul>${PAGES.map(([, h, k]) => `<li><a href="${h}" data-i18n="${k}"></a></li>`).join('')}</ul></div>
            <div><h4 data-i18n="footer.services"></h4><ul>${svcLinks}</ul></div>
            <div><h4 data-i18n="footer.reach"></h4><ul>
              <li data-i18n="contact.address"></li>
              <li><a href="mailto:${SITE.email}">${SITE.email}</a></li>
              <li><a href="tel:${SITE.phoneRaw}" dir="ltr">${SITE.phone}</a></li>
              <li><a href="${SITE.whatsapp}" target="_blank" rel="noopener" data-i18n="common.whatsapp"></a></li>
              <li data-i18n="footer.hours"></li>
            </ul></div>
          </div>
          <div class="footer-word" aria-hidden="true">R2Y GLOBAL</div>
          <div class="footer-bottom"><span>© ${new Date().getFullYear()} R2Y Global. <span data-i18n="footer.rights"></span></span><span data-i18n="footer.legal"></span></div>
        </div>`;
    }

    const wa = document.createElement('a');
    wa.className = 'wa-float';
    wa.href = SITE.whatsapp;
    wa.target = '_blank';
    wa.rel = 'noopener';
    wa.setAttribute('data-i18n-aria', 'common.whatsapp');
    wa.innerHTML = ICONS.whatsapp;
    document.body.appendChild(wa);

    document.addEventListener('click', (e) => {
      const b = e.target.closest('.lang button');
      if (b) setLang(b.dataset.lang);
    });

    // Fill shared contact placeholders used in pages
    document.querySelectorAll('[data-site]').forEach((el) => {
      const k = el.dataset.site;
      const empty = !el.children.length && !el.textContent.trim();
      if (k === 'email') { el.href = `mailto:${SITE.email}`; if (empty) el.textContent = SITE.email; }
      if (k === 'phone') { el.href = `tel:${SITE.phoneRaw}`; if (empty) el.textContent = SITE.phone; }
      if (k === 'whatsapp') { el.href = SITE.whatsapp; el.target = '_blank'; el.rel = 'noopener'; }
      if (k === 'whatsapp-num') { el.href = SITE.whatsapp; el.target = '_blank'; el.rel = 'noopener'; if (empty) el.textContent = SITE.phone; }
      if (k === 'map') el.src = SITE.mapEmbed;
    });
    document.querySelectorAll('[data-icon]').forEach((el) => { el.innerHTML = ICONS[el.dataset.icon] || ''; });
    document.querySelectorAll('img[data-img]').forEach((el) => { el.src = img(el.dataset.img, +el.dataset.w || 1400); });
  }

  /* ---------------- Lanes ticker ---------------- */
  function renderTicker() {
    const el = document.querySelector('.ticker__track');
    if (!el) return;
    const from = t('lanes.from');
    const arrow = '<svg viewBox="0 0 34 10" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M0 5h32M28 1l4 4-4 4"/></svg>';
    const items = (t('lanes.list') || []).map((c) => `<span class="lane">${esc(from)} ${arrow} <b>${esc(c)}</b></span>`).join('');
    el.innerHTML = items + items.replace(/class="lane"/g, 'class="lane" aria-hidden="true"');
  }

  /* ---------------- Header scroll state ---------------- */
  function headerScroll() {
    const h = document.querySelector('.site-header');
    if (!h) return;
    let last = 0;
    const on = () => {
      const y = window.scrollY;
      h.classList.toggle('is-scrolled', y > 20);
      h.classList.toggle('is-hidden', y > 400 && y > last + 2 && !document.querySelector('.mobile-menu.is-open'));
      if (y < last - 2) h.classList.remove('is-hidden');
      last = y;
    };
    window.addEventListener('scroll', on, { passive: true });
    on();
  }

  /* ---------------- Service hover preview (home) ---------------- */
  function servicePreview() {
    const rows = document.querySelectorAll('.svc-row[data-img]');
    if (!rows.length || !matchMedia('(hover: hover) and (min-width: 861px)').matches) return;
    const box = document.createElement('div');
    box.className = 'svc-preview';
    rows.forEach((r) => { const i = new Image(); i.alt = ''; i.src = img(r.dataset.img, 700); i.dataset.for = r.dataset.img; box.appendChild(i); });
    document.body.appendChild(box);
    let x = 0, y = 0, cx = 0, cy = 0, raf = 0;
    const loop = () => {
      cx += (x - cx) * 0.16; cy += (y - cy) * 0.16;
      box.style.transform = `translate(${cx - 160}px, ${cy - 120}px) ${box.classList.contains('is-on') ? 'scale(1)' : 'scale(.85)'}`;
      raf = requestAnimationFrame(loop);
    };
    rows.forEach((r) => {
      r.addEventListener('mouseenter', (e) => {
        x = cx = e.clientX; y = cy = e.clientY;
        box.classList.add('is-on');
        box.querySelectorAll('img').forEach((i) => i.classList.toggle('is-on', i.dataset.for === r.dataset.img));
        if (!raf) loop();
      });
      r.addEventListener('mousemove', (e) => { x = e.clientX; y = e.clientY; });
      r.addEventListener('mouseleave', () => { box.classList.remove('is-on'); cancelAnimationFrame(raf); raf = 0; });
    });
  }

  /* ---------------- Motion ---------------- */
  function splitWords(el, text) {
    el.innerHTML = String(text).split(/\s+/).filter(Boolean)
      .map((w) => `<span class="w"><span class="wi">${esc(w)}</span></span>`).join(' ');
    el.classList.add('split');
    el.dataset.splitDone = '1';
  }

  function counters(gsap) {
    document.querySelectorAll('[data-count]').forEach((el) => {
      const end = parseFloat(el.dataset.count);
      const suffix = el.dataset.suffix || '';
      if (!gsap) { el.textContent = end + suffix; return; }
      const o = { v: 0 };
      el.textContent = '0' + suffix;
      gsap.to(o, {
        v: end, duration: 1.8, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 88%', once: true },
        onUpdate: () => { el.textContent = Math.round(o.v) + suffix; },
      });
    });
  }

  function motion() {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const gsap = window.gsap, ST = window.ScrollTrigger;
    if (reduce || !gsap || !ST) { counters(null); return; }
    gsap.registerPlugin(ST);
    document.documentElement.classList.add('anim');

    // Smooth scrolling
    if (window.Lenis) {
      const lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
      window.__lenis = lenis;
      lenis.on('scroll', ST.update);
      gsap.ticker.add((time) => lenis.raf(time * 1000));
      gsap.ticker.lagSmoothing(0);
      document.addEventListener('click', (e) => {
        const a = e.target.closest('a[href^="#"]');
        if (a && a.getAttribute('href').length > 1) { const tg = document.querySelector(a.getAttribute('href')); if (tg) { e.preventDefault(); lenis.scrollTo(tg, { offset: -90 }); } }
      });
    }

    // Hero sequence: the one orchestrated moment
    const heroTitle = document.querySelector('[data-hero-title]');
    if (heroTitle) {
      splitWords(heroTitle, heroTitle.textContent);
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.from(heroTitle.querySelectorAll('.wi'), { yPercent: 115, duration: 1.3, stagger: 0.07 })
        .to('.hero [data-reveal]', { opacity: 1, y: 0, duration: 1, stagger: 0.1, startAt: { y: 24 } }, '-=0.9')
        .from('.globe', { scale: 0.82, opacity: 0, duration: 1.8, ease: 'power3.out' }, 0.1);
    }

    // Headings rise word by word on scroll
    document.querySelectorAll('[data-split]').forEach((el) => {
      splitWords(el, el.textContent);
      gsap.from(el.querySelectorAll('.wi'), {
        yPercent: 115, duration: 1.1, ease: 'expo.out', stagger: 0.05,
        scrollTrigger: { trigger: el, start: 'top 86%', once: true },
      });
    });

    // Soft reveal for supporting content (outside the hero)
    gsap.utils.toArray('[data-reveal]').filter((el) => !el.closest('.hero')).forEach((el) => {
      gsap.fromTo(el, { opacity: 0, y: 28 }, {
        opacity: 1, y: 0, duration: 1, ease: 'power3.out',
        delay: (+el.dataset.reveal || 0) * 0.08,
        scrollTrigger: { trigger: el, start: 'top 90%', once: true },
      });
    });

    // Image curtain reveals + parallax
    gsap.utils.toArray('[data-clip]').forEach((el) => {
      gsap.to(el, { clipPath: 'inset(0 0 0% 0)', duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
      const im = el.querySelector('img');
      if (im) gsap.from(im, { scale: 1.25, duration: 1.8, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 85%', once: true } });
    });
    gsap.utils.toArray('[data-parallax] img').forEach((im) => {
      gsap.fromTo(im, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: im.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // Pinned horizontal journey (desktop)
    const journey = document.querySelector('.journey');
    if (journey) {
      const mm = gsap.matchMedia();
      mm.add('(min-width: 861px)', () => {
        const vp = journey.querySelector('.journey__viewport');
        const track = journey.querySelector('.journey__track');
        const bar = journey.querySelector('.journey__progress i');
        vp.style.overflow = 'hidden';
        const dist = () => Math.max(0, track.scrollWidth - vp.clientWidth);
        const sign = () => (document.documentElement.dir === 'rtl' ? 1 : -1);
        const tw = gsap.to(track, {
          x: () => sign() * dist(), ease: 'none',
          scrollTrigger: {
            trigger: journey, start: 'top top', end: () => '+=' + dist(), pin: true, scrub: 0.8, invalidateOnRefresh: true,
            onUpdate: (s) => { if (bar) bar.style.transform = `scaleX(${s.progress})`; },
          },
        });
        gsap.utils.toArray('.step__media img', journey).forEach((im) => {
          gsap.fromTo(im, { xPercent: -6 * sign() }, { xPercent: 6 * sign(), ease: 'none', scrollTrigger: { containerAnimation: tw, trigger: im, start: 'left right', end: 'right left', scrub: true } });
        });
        return () => { vp.style.overflow = ''; gsap.set(track, { clearProps: 'x' }); };
      });
    }

    counters(gsap);
    window.addEventListener('load', () => ST.refresh());
    document.addEventListener('r2y:lang', () => setTimeout(() => ST.refresh(), 50));
  }

  /* ---------------- Boot ---------------- */
  window.R2Y = { t, img, esc, ICONS, SERVICE_ICON, SITE, get lang() { return lang; }, applyI18n, splitWords };
  setDocLang();
  renderLayout();
  applyI18n();
  renderTicker();
  headerScroll();
  servicePreview();
  document.dispatchEvent(new CustomEvent('r2y:ready', { detail: { lang } }));
  motion();
})();
