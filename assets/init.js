/* Early theme, text-size, and language preference bootstrap (externalized for strict CSP script-src 'self'). */
(function () {
  try {
    var root = document.documentElement;
    var t = localStorage.getItem('teds-theme');
    if (t === 'dark' || (!t && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      root.classList.add('dark');
    }
    var f = localStorage.getItem('teds-fs');
    if (f === '1' || f === '2') {
      root.classList.add('fs-' + f);
    }
    var p = location.pathname;
    if ((p === '/' || p === '/index.html') && !/[?&]stay\b/.test(location.search)) {
      var l = localStorage.getItem('teds-lang');
      if (l === 'en' || l === 'hk') {
        location.replace(l + '/');
      }
    }
  } catch (e) {}
})();
