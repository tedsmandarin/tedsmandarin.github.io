/* Online Newsroom multi-axis filter & instant search (strict CSP, pure DOM API, W3C Trusted Types compliant). */
'use strict';
(function () {
  var bar = document.getElementById('nr-controls');
  var grid = document.querySelector('.notice-grid.wide');
  if (!bar || !grid) return;

  var cards = [].slice.call(grid.querySelectorAll('article.notice'));
  if (!cards.length) return;

  var btns = [].slice.call(bar.querySelectorAll('button[data-cat]'));
  var input = bar.querySelector('input[type="search"]');
  var status = document.getElementById('nr-status');
  var empty = document.getElementById('nr-empty');

  var rawLang = (document.documentElement.lang || 'zh').toLowerCase();
  var lang = rawLang.indexOf('en') === 0 ? 'en' : rawLang.indexOf('zh-hant') === 0 ? 'hk' : 'zh';
  var T = {
    zh: { count: '显示 {n} / {t} 条消息', none: '没有找到符合筛选条件的消息，请尝试切换分类或清空关键词。' },
    hk: { count: '顯示 {n} / {t} 則訊息', none: '沒有找到符合篩選條件的訊息，請嘗試切換分類或清空關鍵詞。' },
    en: { count: 'Showing {n} of {t} announcements', none: 'No matching announcements found. Try selecting “All” or clearing the search box.' }
  }[lang];

  var activeCat = 'all';

  function apply() {
    var q = input ? String(input.value || '').trim().toLowerCase() : '';
    var shown = 0;
    cards.forEach(function (card) {
      var cat = (card.getAttribute('data-cat') || '').toLowerCase();
      var text = (card.textContent || '').toLowerCase();
      var okCat = activeCat === 'all' || cat === activeCat;
      var okQ = !q || text.indexOf(q) !== -1;
      var vis = okCat && okQ;
      card.hidden = !vis;
      if (vis) shown++;
    });
    btns.forEach(function (b) {
      var on = (b.getAttribute('data-cat') || 'all') === activeCat;
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('is-on', on);
    });
    if (status) {
      status.textContent = T.count.replace('{n}', String(shown)).replace('{t}', String(cards.length));
    }
    if (empty) {
      empty.textContent = shown === 0 ? T.none : '';
      empty.hidden = shown > 0;
    }
  }

  btns.forEach(function (b) {
    b.addEventListener('click', function () {
      activeCat = (b.getAttribute('data-cat') || 'all').toLowerCase();
      apply();
    });
  });

  if (input) {
    input.addEventListener('input', apply);
  }

  apply();
})();
