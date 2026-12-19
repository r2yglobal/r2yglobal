/* Sets language + direction before first paint to avoid a flash of the wrong layout. */
(function () {
  var l = 'en';
  try {
    var q = new URLSearchParams(location.search).get('lang');
    var s = localStorage.getItem('r2y-lang');
    var n = (navigator.language || 'en').slice(0, 2);
    l = [q, s, n].filter(function (x) { return x === 'en' || x === 'fr' || x === 'ar'; })[0] || 'en';
  } catch (e) {}
  document.documentElement.lang = l;
  document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr';
})();
