/* R2Y Global — blog list filter. The cards themselves are written by tools/build.mjs. */
(function () {
  'use strict';
  const chips = document.getElementById('blog-chips');
  if (!chips) return;
  const posts = [...document.querySelectorAll('#blog-list .post')];
  chips.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    const cat = chip.dataset.cat;
    chips.querySelectorAll('.chip').forEach((c) => c.setAttribute('aria-pressed', String(c === chip)));
    posts.forEach((p) => {
      // "All" leaves out the featured article, which already stands above the list
      p.hidden = cat === 'all' ? 'featured' in p.dataset : p.dataset.cat !== cat;
      if (window.gsap) window.gsap.killTweensOf(p);
      p.removeAttribute('data-reveal'); p.style.opacity = ''; p.style.transform = '';
    });
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  });
})();
