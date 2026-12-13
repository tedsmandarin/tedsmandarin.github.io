'use strict';
(function () {
  var root = document.getElementById('ag-root');
  if (!root) return;
  var guides = root.querySelectorAll('.ag-guide');
  var hint = document.getElementById('ag-hint');
  var degs = root.querySelectorAll('input[name="ag-deg"]');
  var modes = root.querySelectorAll('input[name="ag-mode"]');
  function val(list) {
    for (var i = 0; i < list.length; i++) if (list[i].checked) return list[i].value;
    return '';
  }
  function setVal(list, v) {
    for (var i = 0; i < list.length; i++) list[i].checked = (list[i].value === v);
  }
  function show(scroll) {
    var d = val(degs), m = val(modes), found = null;
    for (var i = 0; i < guides.length; i++) {
      var g = guides[i];
      var on = g.getAttribute('data-deg') === d && g.getAttribute('data-mode') === m;
      g.hidden = !on;
      if (on) found = g;
    }
    if (hint) hint.hidden = !!found;
    if (found) {
      try { history.replaceState(null, '', '#' + d + '-' + m); } catch (e) { /* ignore */ }
      if (scroll && found.scrollIntoView) found.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
  root.classList.add('on');
  var nj = document.querySelector('.ag-nojs');
  if (nj) nj.hidden = true;
  var h = (location.hash || '').replace('#', '').split('-');
  if (h.length === 2) { setVal(degs, h[0]); setVal(modes, h[1]); }
  show(false);
  function fromHash() {
    var p = (location.hash || '').replace('#', '').split('-');
    if (p.length === 2) { setVal(degs, p[0]); setVal(modes, p[1]); show(true); }
  }
  window.addEventListener('hashchange', fromHash);
  root.addEventListener('change', function () { show(val(degs) && val(modes)); });
})();
