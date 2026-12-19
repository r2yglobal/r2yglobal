/* R2Y Global — blog list and article pages. */
(function () {
  'use strict';
  const POSTS = (window.R2Y_POSTS || []).slice().sort((a, b) => b.date.localeCompare(a.date));
  let filter = 'all';

  const loc = (p, lang) => p[lang] || p.en;
  const fmtDate = (d, lang) => {
    try {
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-u-nu-latn' : lang, { year: 'numeric', month: 'long', day: 'numeric' })
        .format(new Date(d + 'T00:00:00'));
    } catch (_) { return d; }
  };
  const meta = (R, p) => `<span class="tag">${R.esc(R.t('cat.' + p.cat))}</span><span>${fmtDate(p.date, R.lang)}</span><span>${p.read} ${R.esc(R.t('common.min'))}</span>`;
  const link = (p) => `/article?p=${encodeURIComponent(p.slug)}`;

  function card(R, p, reveal, i) {
    const c = loc(p, R.lang);
    return `<a class="post" href="${link(p)}"${reveal ? ` data-reveal="${i % 3}"` : ''}>
      <div class="post__media"><img src="${R.img(p.img, 900)}" alt="" loading="lazy"></div>
      <div class="meta">${meta(R, p)}</div>
      <h3>${R.esc(c.title)}</h3>
      <p>${R.esc(c.excerpt)}</p>
    </a>`;
  }

  function renderList(first) {
    const R = window.R2Y;
    const feat = POSTS.find((p) => p.featured) || POSTS[0];
    const fEl = document.getElementById('blog-featured');
    if (fEl && feat) {
      const c = loc(feat, R.lang);
      fEl.innerHTML = `<a class="featured" href="${link(feat)}">
        <div class="featured__media"${first ? ' data-clip' : ''}><img src="${R.img(feat.img, 1400)}" alt=""></div>
        <div class="featured__text"${first ? ' data-reveal' : ''}>
          <div class="meta"><span class="tag">${R.esc(R.t('blog.featured'))}</span><span>${R.esc(R.t('cat.' + feat.cat))}</span><span>${feat.read} ${R.esc(R.t('common.min'))}</span></div>
          <h2>${R.esc(c.title)}</h2>
          <p>${R.esc(c.excerpt)}</p>
          <div class="meta"><span>${fmtDate(feat.date, R.lang)}</span></div>
          <span class="text-link">${R.esc(R.t('common.read'))} ${R.ICONS.arrow.replace('<svg', '<svg style="width:18px;height:18px"')}</span>
        </div>
      </a>`;
    }
    const chips = document.getElementById('blog-chips');
    const cats = ['all', ...new Set(POSTS.map((p) => p.cat))];
    chips.innerHTML = cats.map((c) => `<button type="button" class="chip" data-cat="${c}" aria-pressed="${c === filter}">${R.esc(c === 'all' ? R.t('blog.all') : R.t('cat.' + c))}</button>`).join('');
    const list = POSTS.filter((p) => (filter === 'all' ? p !== feat : p.cat === filter));
    document.getElementById('blog-list').innerHTML = list.map((p, i) => card(R, p, first, i)).join('');
  }

  function renderArticle() {
    const R = window.R2Y;
    const slug = new URLSearchParams(location.search).get('p');
    const p = POSTS.find((x) => x.slug === slug);
    const title = document.getElementById('a-title');
    if (!p) {
      title.textContent = R.t('blog.notfound');
      document.querySelector('.article-cover').hidden = true;
      document.getElementById('a-body').innerHTML = `<p><a class="text-link" href="/blog">${R.esc(R.t('blog.back'))}</a></p>`;
      return;
    }
    const c = loc(p, R.lang);
    document.title = `${c.title} — R2Y Global`;
    const canon = document.createElement('link');
    canon.rel = 'canonical';
    canon.href = 'https://r2yglobal.com' + link(p);
    document.head.appendChild(canon);
    title.textContent = c.title;
    document.getElementById('a-meta').innerHTML = meta(R, p);
    const cover = document.getElementById('a-cover');
    cover.src = R.img(p.img, 2000);
    document.getElementById('a-body').innerHTML = c.body; // trusted, authored in blog-data.js
    const u = encodeURIComponent(location.origin + link(p));
    const tx = encodeURIComponent(c.title);
    document.getElementById('a-share').innerHTML = `<span>${R.esc(R.t('blog.share'))}</span>
      <a href="https://wa.me/?text=${tx}%20${u}" target="_blank" rel="noopener">WhatsApp</a>
      <a href="https://www.linkedin.com/sharing/share-offsite/?url=${u}" target="_blank" rel="noopener">LinkedIn</a>
      <a href="https://twitter.com/intent/tweet?url=${u}&text=${tx}" target="_blank" rel="noopener">X</a>
      <a href="mailto:?subject=${tx}&body=${u}">Email</a>`;
    const related = POSTS.filter((x) => x !== p).sort((a, b) => (b.cat === p.cat) - (a.cat === p.cat)).slice(0, 3);
    document.getElementById('a-related').innerHTML = related.map((x) => card(R, x, false, 0)).join('');
  }

  function render(first) {
    if (document.getElementById('blog-list')) renderList(first);
    if (document.getElementById('article')) renderArticle();
  }

  document.addEventListener('r2y:ready', () => render(true));
  document.addEventListener('r2y:lang', () => render(false));
  document.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip[data-cat]');
    if (!chip) return;
    filter = chip.dataset.cat;
    render(false);
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  });
})();
