/* R2Y Global — shared site script: menu, language links, motion.
   The pages arrive complete: header, footer and text are written by tools/build.mjs. */
(function () {
  'use strict';

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  /* ---------------- Menu, language links, year ---------------- */
  function layout() {
    const menu = document.getElementById('mobile-menu'), burger = document.querySelector('.burger');
    if (menu && burger) {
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
      // Coming back with the browser's Back button must not show the menu still open
      window.addEventListener('pageshow', (e) => { if (e.persisted && menu.classList.contains('is-open')) { toggle(false); } });
    }
    // Remember the language someone picks, so the home page opens in it next time (see boot.js)
    document.addEventListener('click', (e) => {
      const a = e.target.closest('.lang a');
      if (a) try { localStorage.setItem('r2y-lang', a.dataset.lang); } catch (_) {}
    });
    document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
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
    const root = document.documentElement;
    clearTimeout(window.__boot);
    if (reduce || !gsap || !ST) { root.classList.remove('anim', 'pre'); counters(null); return; }
    gsap.registerPlugin(ST);
    root.classList.add('anim');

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
    // (skipped if the page has already been showing its text for a while)
    const heroTitle = document.querySelector('[data-hero-title]');
    if (heroTitle && root.classList.contains('pre')) {
      splitWords(heroTitle, heroTitle.textContent);
      const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
      tl.from(heroTitle.querySelectorAll('.wi'), { yPercent: 115, duration: 1.3, stagger: 0.07 })
        .to('.hero [data-reveal]', { opacity: 1, y: 0, duration: 1, stagger: 0.1, startAt: { y: 24 } }, '-=0.9')
        .from('.globe', { scale: 0.82, opacity: 0, duration: 1.8, ease: 'power3.out' }, 0.1);
    }

    root.classList.remove('pre');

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
  }

  /* ---------------- Start ---------------- */
  const strings = window.R2Y_T || {};
  window.R2Y = { t: (k) => strings[k] ?? k, lang: document.documentElement.lang };
  layout();
  headerScroll();
  motion();
})();
