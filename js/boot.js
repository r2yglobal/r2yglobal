/* Runs before first paint: sends visitors to their language, and hides text that is about to animate in. */
(function () {
  var h = document.documentElement, L = ['en', 'fr', 'ar'];
  try { if (localStorage.getItem('r2y-client')) h.classList.add('is-client'); } catch (e) {} // shows "My account" instead of "Create account"
  try {
    var path = location.pathname, base = path.replace(/^\/(fr|ar)(?=\/|$)/, '') || '/';
    var url = function (l) { return l === 'en' ? base : '/' + l + (base === '/' ? '' : base); };
    var q = new URLSearchParams(location.search).get('lang'), to = '';
    if (L.indexOf(q) > -1) to = q; // old links such as /about?lang=fr
    else if (path === '/' && document.referrer.indexOf(location.origin + '/') !== 0) {
      // Arriving on the home page: use the language picked last time, or the browser's
      to = localStorage.getItem('r2y-lang') || (navigator.language || 'en').slice(0, 2);
    }
    if (L.indexOf(to) > -1 && url(to) !== path) { location.replace(url(to) + location.hash); return; }
  } catch (e) {}
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    h.classList.add('anim', 'pre');
    // If the animation scripts are slow or blocked, show the plain page instead of waiting
    window.__boot = setTimeout(function () { h.classList.remove('anim', 'pre'); }, 4000);
  }
})();
