/* One "page not found" file serves every address, so its language is chosen here. */
(function () {
  const lang = (location.pathname.match(/^\/(fr|ar)(?=\/|$)/) || [])[1], D = window.R2Y_I18N;
  if (!lang || !D) return;
  const t = (k) => D[lang][k] ?? D.en[k];
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = t('meta.nf');
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-aria]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
  document.querySelectorAll('.lang a').forEach((a) => { if (a.dataset.lang === lang) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  document.querySelectorAll('a[href^="/"]:not([data-lang])').forEach((a) => { const h = a.getAttribute('href'); a.setAttribute('href', '/' + lang + (h === '/' ? '' : h)); });
})();
