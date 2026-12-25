/* Company details, icons, header and footer shared by every page. Used by build.mjs. */

/* ---------------- Company details (edit here) ---------------- */
export const SITE = {
  url: 'https://r2yglobal.com',
  name: 'R2Y Global',
  legalName: 'R2Y GLOBAL LIMITED', // as printed on the Hong Kong business registration certificate
  registration: '81973701', // also written in js/i18n.js: contact.legal and footer.legal
  email: 'contact@r2yglobal.com',
  phone: '+86 195 0527 5774',
  phoneRaw: '+8619505275774',
  whatsapp: 'https://wa.me/8619505275774',
  mapEmbed: 'https://www.google.com/maps?q=Shenzhen,+Guangdong,+China&z=11&output=embed',
};

export const LANGS = { en: 'EN', fr: 'FR', ar: 'ع' };
export const PAGES = [
  ['home', '/', 'nav.home'], ['services', '/services', 'nav.services'], ['about', '/about', 'nav.about'],
  ['blog', '/blog', 'nav.blog'], ['contact', '/contact', 'nav.contact'],
];
export const SERVICES = ['sourcing', 'quality', 'customs', 'shipping', 'warehousing', 'samples'];

/* ---------------- Icons ---------------- */
const sv = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
export const ICONS = {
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
  bank: sv('<path d="M3 9.5 12 4l9 5.5zM5.5 10v7M10 10v7M14 10v7M18.5 10v7M3 20h18"/>'),
  card: sv('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M3 9.5h18M6.5 15h4"/>'),
  user: sv('<circle cx="12" cy="8" r="4"/><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0"/>'),
  whatsapp: '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16 3C8.8 3 3 8.7 3 15.8c0 2.5.7 4.9 2 7L3 29l6.4-2c2 1.1 4.3 1.7 6.6 1.7 7.2 0 13-5.7 13-12.9S23.2 3 16 3zm0 23.4c-2.1 0-4.1-.6-5.9-1.7l-.4-.3-3.8 1.2 1.2-3.7-.3-.4a10.5 10.5 0 0 1-1.7-5.7C5.1 10 10 5.2 16 5.2S26.9 10 26.9 15.8 22 26.4 16 26.4zm6-7.8c-.3-.2-1.9-.9-2.2-1s-.5-.2-.7.2-.8 1-1 1.2-.4.2-.7.1a8.7 8.7 0 0 1-4.4-3.8c-.3-.6.3-.5.9-1.7.1-.2 0-.4 0-.6l-1-2.4c-.3-.6-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4s-1.2 1.1-1.2 2.8 1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.8 5 2.2.9 3 1 4.1.8.7-.1 1.9-.8 2.2-1.5s.3-1.4.2-1.5-.3-.2-.6-.3z"/></svg>',
};

/* ---------------- Header, phone menu, footer ----------------
   Text keys and links are filled in by build.mjs, like in the templates. */
const logo = `<span class="logo-mark" aria-hidden="true"><b>R2Y<sup>®</sup></b><small>GLOBAL</small></span><span class="sr-only">R2Y Global</span>`;
const langs = (lang, urls) => `<div class="lang" role="group" data-i18n-aria="nav.lang">${Object.entries(LANGS)
  .map(([k, l]) => `<a href="${urls[k]}" data-lang="${k}" hreflang="${k}" lang="${k}"${k === lang ? ' aria-current="true"' : ''}>${l}</a>`).join('')}</div>`;
const nav = (page) => PAGES.map(([id, href, key]) => `<a href="${href}" data-i18n="${key}"${id === page ? ' aria-current="page"' : ''}></a>`).join('');

export const header = ({ page, lang, urls }) => `<header id="site-header" class="site-header">
    <div class="wrap">
      <a class="logo" href="/">${logo}</a>
      <nav class="nav" aria-label="Main">${nav(page)}</nav>
      <div class="header-tools">
        ${langs(lang, urls)}
        <a class="acct" href="/account#signup"${page === 'account' ? ' aria-current="page"' : ''}>${ICONS.user}<span class="for-new long" data-i18n="nav.signup"></span><span class="for-new short" data-i18n="nav.join"></span><span class="for-client" data-i18n="nav.account"></span></a>
        <a class="btn" href="/contact" data-i18n="nav.quote"></a>
        <button class="burger" type="button" aria-expanded="false" aria-controls="mobile-menu" data-i18n-aria="nav.menu"><span></span></button>
      </div>
    </div>
  </header>`;

export const footer = ({ page, lang, urls }) => `<footer id="site-footer" class="site-footer">
    <div class="wrap">
      ${page === 'account' ? '' : `<div class="join for-new"><div><h2 data-i18n="acc.t"></h2><p data-i18n="acc.d"></p></div><div class="btn-row"><a class="btn" href="/account#signup" data-i18n="nav.signup"></a><a class="btn btn--ghost" href="/account" data-i18n="nav.signin"></a></div></div>`}
      <div class="footer-grid">
        <div class="footer-brand"><a class="logo" href="/">${logo}</a><p data-i18n="footer.tagline"></p></div>
        <div><h4 data-i18n="footer.company"></h4><ul>${PAGES.map(([, h, k]) => `<li><a href="${h}" data-i18n="${k}"></a></li>`).join('')}<li><a href="/#how" data-i18n="how.nav"></a></li><li><a href="/account" data-i18n="nav.account"></a></li></ul></div>
        <div><h4 data-i18n="footer.services"></h4><ul>${SERVICES.map((k) => `<li><a href="/services#${k}" data-i18n="svc.${k}.t"></a></li>`).join('')}</ul></div>
        <div><h4 data-i18n="footer.reach"></h4><ul>
          <li data-i18n="contact.address"></li>
          <li><a href="mailto:${SITE.email}">${SITE.email}</a></li>
          <li><a href="tel:${SITE.phoneRaw}" dir="ltr">${SITE.phone}</a></li>
          <li><a href="${SITE.whatsapp}" target="_blank" rel="noopener" data-i18n="common.whatsapp"></a></li>
          <li data-i18n="footer.hours"></li>
        </ul></div>
      </div>
      <div class="footer-word" aria-hidden="true">R2Y GLOBAL</div>
      <div class="footer-pay"><span data-i18n="pay.title"></span><ul>${['bank', 'card'].map((k) => `<li>${ICONS[k]}<span data-i18n="pay.${k}"></span></li>`).join('')}</ul></div>
      <div class="footer-bottom"><span>© <span data-year>${new Date().getFullYear()}</span> R2Y Global. <span data-i18n="footer.rights"></span></span><span data-i18n="footer.legal"></span></div>
    </div>
  </footer>
  <div class="mobile-menu" id="mobile-menu" aria-hidden="true">
    <div class="mobile-menu__top"><a class="logo" href="/">${logo}</a><button class="close" type="button" data-i18n="nav.close"></button></div>
    <nav aria-label="Mobile">${nav(page)}</nav>
    <div class="mobile-menu__foot">${langs(lang, urls)}
      <a class="btn btn--ghost" href="/account#signup">${ICONS.user}<span class="for-new" data-i18n="nav.signup"></span><span class="for-client" data-i18n="nav.account"></span></a>
      <div class="btn-row"><a class="btn" href="/contact" data-i18n="nav.quote"></a><a class="btn btn--ghost" href="${SITE.whatsapp}" target="_blank" rel="noopener">${ICONS.whatsapp}<span data-i18n="hero.wa"></span></a></div>
    </div>
  </div>
  <a class="wa-float" href="${SITE.whatsapp}" target="_blank" rel="noopener" data-i18n-aria="common.whatsapp">${ICONS.whatsapp}</a>`;
