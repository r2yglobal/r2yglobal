/* Writes every page of the site, in every language, with its text already inside.
   Run after changing templates/, js/i18n.js, js/i18n-v2.js, js/blog-data.js, tools/site.mjs, tools/alts.mjs or any css/js file:

     node tools/build.mjs

   Input:  templates/*.html
   Output: index.html, services.html, … blog/<article>.html, fr/…, ar/…, 404.html, sitemap.xml, llms.txt */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { ALTS } from './alts.mjs';
import { ICONS, LANGS, PAGES, SERVICES, SITE, footer, header } from './site.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const write = (p, s) => { mkdirSync(dirname(join(ROOT, p)), { recursive: true }); writeFileSync(join(ROOT, p), s); };

const box = { window: {} };
for (const f of ['js/i18n.js', 'js/i18n-v2.js', 'js/blog-data.js']) vm.runInNewContext(read(f), box);
const DICT = box.window.R2Y_I18N;
const POSTS = [...box.window.R2Y_POSTS].sort((a, b) => b.date.localeCompare(a.date));
const CODES = Object.keys(LANGS);
const LOCALE = { en: 'en_US', fr: 'fr_FR', ar: 'ar_AR' };
const OG = `${SITE.url}/assets/og-home.jpg`;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const img = (id, w = 1200, h = 0) => (/^(http|\/)/.test(id) ? id : `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}${h ? `&h=${h}` : ''}&q=70`);
const local = (path, lang) => (lang === 'en' ? path : `/${lang}${path === '/' ? '' : path}`);
const hash = (p) => createHash('sha256').update(readFileSync(join(ROOT, p))).digest('hex').slice(0, 8);
const versions = new Map();
const versioned = (p) => { if (!versions.has(p)) versions.set(p, hash(p.slice(1))); return `${p}?v=${versions.get(p)}`; };
const translate = (lang) => (key) => {
  const v = DICT[lang][key];
  if (v == null) throw new Error(`Missing ${lang} text for "${key}"`);
  return v;
};

/* ---------------- Template markers -> finished HTML ---------------- */
function fill(html, { lang, t, keepKeys }) {
  const site = { email: [`mailto:${SITE.email}`, SITE.email], phone: [`tel:${SITE.phoneRaw}`, SITE.phone], whatsapp: [SITE.whatsapp, ''], 'whatsapp-num': [SITE.whatsapp, SITE.phone] };
  html = html
    .replace(/<iframe data-site="map"/g, `<iframe src="${esc(SITE.mapEmbed)}"`)
    .replace(/<a([^>]*?) data-site="([\w-]+)"([^>]*?)>(<\/a>)?/g, (m, a, k, b, empty) => {
      const [href, text] = site[k];
      const ext = k.startsWith('whatsapp') ? ' target="_blank" rel="noopener"' : '';
      return `<a${a}${b.replace(/ href="#"/, ` href="${href}"`)}${ext}>${empty ? text + empty : ''}`;
    })
    .replace(/<ul([^>]*?) data-i18n-list="([^"]+)"><\/ul>/g, (m, a, k) => `<ul${a}>${t(k).map((x) => `<li>${ICONS.check}<span>${esc(x)}</span></li>`).join('')}</ul>`)
    .replace(/<(\w+)([^>]*?) data-i18n="([^"]+)"([^>]*)>[^<]*<\/\1>/g, (m, tag, a, k, b) => `<${tag}${a}${keepKeys ? ` data-i18n="${k}"` : ''}${b}>${esc(t(k))}</${tag}>`)
    .replace(/ data-i18n-ph="([^"]+)"/g, (m, k) => ` placeholder="${esc(t(k))}"`)
    .replace(/ data-i18n-aria="([^"]+)"/g, (m, k) => `${keepKeys ? m : ''} aria-label="${esc(t(k))}"`)
    .replace(/(<span[^>]*? data-icon="(\w+)"[^>]*>)<\/span>/g, (m, open, k) => `${open}${ICONS[k]}</span>`)
    .replace(/<img data-img="([^"]+)" data-w="(\d+)"/g, (m, id, w) => `<img src="${esc(img(id, +w))}"`)
    .replace(/<img src="([^"]+)" alt="[^"]*"/g, (m, src) => {
      const id = (src.match(/unsplash\.com\/photo-([\w-]+)/) || [])[1] || src.split('?')[0];
      if (!ALTS[id]) throw new Error(`Describe this picture in tools/alts.mjs: ${id}`);
      return `<img src="${src}" alt="${esc(ALTS[id][CODES.indexOf(lang)])}"`;
    })
    .replace(/(<a\b[^>]*?) href="(\/(?!assets|_vercel)[^"]*)"(?![^>]*hreflang)/g, (m, a, p) => {
      const [, path, rest] = p.match(/^([^#?]*)(.*)$/);
      return `${a} href="${local(path, lang)}${rest}"`;
    })
    .replace(/"(\/(?:js|css)\/[\w-]+\.(?:js|css))"/g, (m, p) => `"${versioned(p)}"`);
  return html;
}

/* ---------------- Facts for search engines and AI (schema.org) ---------------- */
const ORG = { '@id': `${SITE.url}/#organization` };
const abs = (path, lang) => SITE.url + local(path, lang);
const organization = (lang) => ({
  '@type': 'Organization', ...ORG, name: SITE.name, legalName: SITE.legalName,
  identifier: { '@type': 'PropertyValue', propertyID: 'Hong Kong Business Registration Number', value: SITE.registration }, url: `${SITE.url}/`,
  logo: { '@type': 'ImageObject', url: `${SITE.url}/assets/r2y-logo.jpg`, width: 1179, height: 1165 },
  image: OG, description: DICT[lang]['meta.about.d'], email: SITE.email, telephone: SITE.phoneRaw,
  address: { '@type': 'PostalAddress', addressLocality: 'Shenzhen', addressRegion: 'Guangdong', addressCountry: 'CN' },
  contactPoint: { '@type': 'ContactPoint', contactType: 'sales', email: SITE.email, telephone: SITE.phoneRaw, availableLanguage: ['en', 'fr', 'ar'] },
  knowsAbout: SERVICES.map((k) => DICT[lang][`svc.${k}.t`]),
});
const crumbs = (lang, trail) => ({ '@type': 'BreadcrumbList', itemListElement: trail.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(path, lang) })) });

function graph({ page, path, lang, t, post }) {
  const url = abs(path, lang), g = [organization(lang)], home = [t('nav.home'), '/'];
  const base = { url, inLanguage: lang, isPartOf: { '@id': `${SITE.url}/#website` } };
  if (page === 'home') g.push({ '@type': 'WebSite', '@id': `${SITE.url}/#website`, name: SITE.name, url: `${SITE.url}/`, inLanguage: CODES, publisher: ORG });
  if (page === 'services') SERVICES.forEach((k) => g.push({ '@type': 'Service', name: t(`svc.${k}.t`), description: t(`svc.${k}.d`), url: `${url}#${k}`, provider: ORG }));
  if (page === 'about') g.push({ '@type': 'AboutPage', name: t('about.title'), about: ORG, ...base });
  if (page === 'contact') g.push({ '@type': 'ContactPage', name: t('contact.title'), about: ORG, ...base });
  if (post) {
    const c = post[lang];
    g.push({ '@type': 'BlogPosting', headline: c.title, description: c.excerpt, image: img(post.img, 1200, 630), datePublished: post.date, author: ORG, publisher: ORG, mainEntityOfPage: url, ...base });
    g.push(crumbs(lang, [home, [t('nav.blog'), '/blog'], [c.title, path]]));
  } else if (page !== 'home') g.push(crumbs(lang, [home, [t(`nav.${page}`), path]]));
  return { '@context': 'https://schema.org', '@graph': g };
}

function seo(o) {
  const { path, lang, title, desc, image = OG, post, noindex } = o, url = abs(path, lang);
  if (title.length >= 70) throw new Error(`Title too long (${title.length}, keep it under 70): ${title}`);
  if (desc.length > 160) throw new Error(`Description too long (${desc.length}, keep it within 160): ${desc}`);
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    `<link rel="canonical" href="${url}">`,
    ...CODES.map((l) => `<link rel="alternate" hreflang="${l}" href="${abs(path, l)}">`),
    `<link rel="alternate" hreflang="x-default" href="${abs(path, 'en')}">`,
    `<meta property="og:type" content="${post ? 'article' : 'website'}">`,
    `<meta property="og:site_name" content="${SITE.name}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${esc(image)}">`,
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:locale" content="${LOCALE[lang]}">`,
    ...(noindex ? ['<meta name="robots" content="noindex">'] : []),
    ...(post ? [`<meta property="article:published_time" content="${post.date}">`] : []),
    '<meta name="twitter:card" content="summary_large_image">',
    `<script type="application/ld+json">${JSON.stringify(graph(o)).replace(/</g, '\\u003c')}</script>`,
  ].join('\n  ');
}

/* ---------------- Blog pieces ---------------- */
const withName = (s) => (`${s} — ${SITE.name}`.length <= 65 ? `${s} — ${SITE.name}` : s); // search engines cut long titles
const postPath = (p) => `/blog/${p.slug}`;
const day = (d, lang) => `<time datetime="${d}">${new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : lang, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`))}</time>`;
const meta = (p, lang, t) => `<span class="tag">${esc(t(`cat.${p.cat}`))}</span>${day(p.date, lang)}<span>${p.read} ${esc(t('common.min'))}</span>`;
const card = (p, lang, t, attrs = '') => `<a class="post" href="${postPath(p)}"${attrs}>
            <div class="post__media"><img src="${esc(img(p.img, 900))}" alt="" loading="lazy"></div>
            <div class="meta">${meta(p, lang, t)}</div>
            <h3>${esc(p[lang].title)}</h3>
            <p>${esc(p[lang].excerpt)}</p>
          </a>`;

function blogParts(lang, t) {
  const f = POSTS.find((p) => p.featured) || POSTS[0], c = f[lang];
  const cats = [...new Set(POSTS.map((p) => p.cat))];
  let i = 0;
  return {
    featured: `<div id="blog-featured"><a class="featured" href="${postPath(f)}">
          <div class="featured__media" data-clip><img src="${esc(img(f.img, 1400))}" alt=""></div>
          <div class="featured__text" data-reveal>
            <div class="meta"><span class="tag">${esc(t('blog.featured'))}</span><span>${esc(t(`cat.${f.cat}`))}</span><span>${f.read} ${esc(t('common.min'))}</span></div>
            <h2>${esc(c.title)}</h2>
            <p>${esc(c.excerpt)}</p>
            <div class="meta">${day(f.date, lang)}</div>
            <span class="text-link">${esc(t('common.read'))} ${ICONS.arrow.replace('<svg', '<svg style="width:18px;height:18px"')}</span>
          </div>
        </a></div>`,
    chips: ['all', ...cats].map((k) => `<button type="button" class="chip" data-cat="${k}" aria-pressed="${k === 'all'}">${esc(t(k === 'all' ? 'blog.all' : `cat.${k}`))}</button>`).join(''),
    posts: POSTS.map((p) => card(p, lang, t, ` data-cat="${p.cat}"${p === f ? ' data-featured hidden' : ` data-reveal="${i++ % 3}"`}`)).join('\n          '),
  };
}

function articleParts(p, lang, t) {
  const c = p[lang], u = encodeURIComponent(abs(postPath(p), lang)), tx = encodeURIComponent(c.title);
  const related = POSTS.filter((x) => x !== p).sort((a, b) => (b.cat === p.cat) - (a.cat === p.cat)).slice(0, 3);
  return {
    'a-title': esc(c.title), 'a-meta': meta(p, lang, t), 'a-body': c.body,
    'a-cover': `<img src="${esc(img(p.img, 2000))}" alt="" fetchpriority="high">`,
    'a-share': `<span>${esc(t('blog.share'))}</span>
            <a href="https://wa.me/?text=${tx}%20${u}" target="_blank" rel="noopener">WhatsApp</a>
            <a href="https://www.linkedin.com/sharing/share-offsite/?url=${u}" target="_blank" rel="noopener">LinkedIn</a>
            <a href="https://twitter.com/intent/tweet?url=${u}&amp;text=${tx}" target="_blank" rel="noopener">X</a>
            <a href="mailto:?subject=${tx}&amp;body=${u}">Email</a>`,
    'a-related': related.map((x) => card(x, lang, t)).join('\n          '),
  };
}

/* ---------------- Write the pages ---------------- */
const templates = Object.fromEntries(readdirSync(join(ROOT, 'templates')).map((f) => [f.replace('.html', ''), read(`templates/${f}`)]));
const NOTE = '<!-- Written by tools/build.mjs. Edit templates/ and js/i18n.js, not this file. -->';

function render(tpl, o, parts = {}) {
  const { lang, t, path, page } = o;
  const urls = Object.fromEntries(CODES.map((l) => [l, local(path, l)]));
  parts = { seo: o.notFound ? `<title>${esc(o.title)}</title>\n  <meta name="robots" content="noindex">` : seo(o), header: header({ page, lang, urls }), footer: footer({ page, lang, urls }), ...parts };
  let html = templates[tpl].replace('<!doctype html>', `<!doctype html>\n${NOTE}`).replace('{{lang}}', lang).replace('{{dir}}', lang === 'ar' ? 'rtl' : 'ltr');
  html = html.replace(/<!--([\w-]+)-->/g, (m, k) => { if (!(k in parts)) throw new Error(`${tpl}: no content for ${m}`); return parts[k]; });
  if (tpl === 'contact') { // messages the form script shows
    const strings = Object.fromEntries(Object.keys(DICT.en).filter((k) => /^form\.(err\.|sending|submit)/.test(k)).map((k) => [k, t(k)]));
    html = html.replace('  <script defer src="/js/contact.js">', `  <script>window.R2Y_T = ${JSON.stringify(strings).replace(/</g, '\\u003c')};</script>\n  <script defer src="/js/contact.js">`);
  }
  html = fill(html, { lang, t, keepKeys: o.notFound });
  const left = html.match(/\{\{|<!--[\w-]+-->|data-site=|data-img=|undefined|href="#"|<img(?![^>]* alt="[^"])/) || (!o.notFound && html.match(/data-i18n/));
  if (left) throw new Error(`${tpl} (${lang}): unfinished marker ${left[0]}`);
  return html;
}

for (const d of ['fr', 'ar', 'blog']) rmSync(join(ROOT, d), { recursive: true, force: true });
const map = [];
for (const lang of CODES) {
  const t = translate(lang), dir = lang === 'en' ? '' : `${lang}/`;
  for (const [page, path] of PAGES) {
    const tpl = page === 'home' ? 'index' : page;
    write(`${dir}${tpl}.html`, render(tpl, { page, path, lang, t, title: t(`meta.${page}`), desc: t(`meta.${page}.d`) }, page === 'blog' ? blogParts(lang, t) : {}));
    map.push({ path, lang });
  }
  // The client account: a private page, so it stays out of the sitemap and search results
  write(`${dir}account.html`, render('account', { page: 'account', path: '/account', lang, t, title: t('meta.account'), desc: t('meta.account.d'), noindex: true }, { whatsapp: SITE.whatsapp }));
  for (const post of POSTS) {
    const c = post[lang], path = postPath(post);
    write(`${dir}blog/${post.slug}.html`, render('article', { page: 'blog', path, lang, t, post, title: withName(c.title), desc: c.excerpt, image: img(post.img, 1200, 630) }, articleParts(post, lang, t)));
    map.push({ path, lang, date: post.date });
  }
}
{ const t = translate('en'); write('404.html', render('404', { page: '', path: '/', lang: 'en', t, title: t('meta.nf'), notFound: true })); }

// Hand-written pages: only refresh the ?v= of their css and js
for (const f of ['admin.html', 'invoice.html']) write(f, read(f).replace(/"(\/(?:js|css)\/[\w-]+\.(?:js|css))(?:\?v=\w+)?"/g, (m, p) => `"${versioned(p)}"`));

/* ---------------- sitemap.xml and llms.txt ---------------- */
write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${map.map(({ path, lang, date }) => `  <url><loc>${abs(path, lang)}</loc>${date ? `<lastmod>${date}</lastmod>` : ''}${[...CODES, 'x-default'].map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${abs(path, l === 'x-default' ? 'en' : l)}"/>`).join('')}</url>`).join('\n')}
</urlset>
`);
const E = translate('en');
write('llms.txt', `# ${SITE.name}

> ${E('meta.about.d')}

- Office: ${E('contact.address')}
- ${E('contact.companyL')}: ${E('contact.legal')}
- Email: ${SITE.email}
- Phone and WhatsApp: ${SITE.phone}
- Hours: ${E('footer.hours')}
- Languages: English, French, Arabic

## Services

${SERVICES.map((k) => `- [${E(`svc.${k}.t`)}](${SITE.url}/services#${k}): ${E(`svc.${k}.d`)}`).join('\n')}

## How ordering works

${[1, 2, 3, 4, 5, 6].map((i) => `${i}. ${E(`how.${i}.t`)}: ${E(`how.${i}.d`)}`).join('\n')}

## Pages

${PAGES.map(([p, path]) => `- [${E(`nav.${p}`)}](${abs(path, 'en')}): ${E(`meta.${p}.d`)}`).join('\n')}

## Articles

${POSTS.map((p) => `- [${p.en.title}](${abs(postPath(p), 'en')}): ${p.en.excerpt}`).join('\n')}

## Other languages

- [Français](${abs('/', 'fr')})
- [العربية](${abs('/', 'ar')})
`);
console.log(`${map.length} pages + 404, sitemap.xml, llms.txt`);
