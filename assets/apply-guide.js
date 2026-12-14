'use strict';
(function () {
  var root = document.getElementById('ag-root');
  if (!root) return;
  var guides = root.querySelectorAll('.ag-guide');
  var hint = document.getElementById('ag-hint');
  var chsi = document.querySelector('.ag-chsi');
  var degs = root.querySelectorAll('input[name="ag-deg"]');
  var modes = root.querySelectorAll('input[name="ag-mode"]');
  function val(list) {
    for (var i = 0; i < list.length; i++) if (list[i].checked) return list[i].value;
    return '';
  }
  function setVal(list, v) {
    for (var i = 0; i < list.length; i++) list[i].checked = (list[i].value === v);
  }
  function ready() {
    var d = val(degs);
    return !!d && (d === 'nd' || !!val(modes));
  }
  function show(scroll) {
    var d = val(degs), m = val(modes), found = null;
    for (var i = 0; i < guides.length; i++) {
      var g = guides[i];
      var gm = g.getAttribute('data-mode');
      var on = g.getAttribute('data-deg') === d && (gm === 'any' || gm === m);
      g.hidden = !on;
      if (on) found = g;
    }
    if (hint) hint.hidden = !!found;
    if (chsi) chsi.hidden = (d === 'nd');
    if (found) {
      try { history.replaceState(null, '', '#' + (d === 'nd' ? 'nd' : d + '-' + m)); } catch (e) { /* ignore */ }
      if (scroll && found.scrollIntoView) found.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
  function fromHash(scroll) {
    var p = (location.hash || '').replace('#', '').split('-');
    if (p.length === 1 && p[0] === 'nd') { setVal(degs, 'nd'); show(scroll); }
    else if (p.length === 2) { setVal(degs, p[0]); setVal(modes, p[1]); show(scroll); }
  }
  root.classList.add('on');
  var nj = document.querySelector('.ag-nojs');
  if (nj) nj.hidden = true;
  fromHash(false);
  show(false);
  window.addEventListener('hashchange', function () { fromHash(true); });
  root.addEventListener('change', function () { show(ready()); });
})();
