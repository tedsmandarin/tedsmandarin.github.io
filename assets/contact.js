/* Contact form validation and submission (externalized for strict CSP script-src 'self'). */
(function () {
  'use strict';
  var f = document.getElementById('cform');
  if (!f) return;
  var rawLang = (document.documentElement.lang || 'zh').toLowerCase();
  var lang = rawLang.indexOf('en') === 0 ? 'en' : rawLang.indexOf('zh-hant') === 0 ? 'hk' : 'zh';
  var TEXT = {
    zh: {
      ok: '已发送，谢谢！我们会回复到：{a}。如果这个地址有误，请重新填写并再发送一次。',
      badName: '请先填写您的姓名。',
      badEmail: '请填写有效的 Email 地址（例如 name@example.com）。',
      badMsg: '请填写您想询问的问题。',
      mis: '两次输入的 Email 不一致，请检查。',
      dym: '您是不是想填 {s}？',
      dymUse: '改用 {s}',
      dymKeep: '保留 {a} 并发送',
      err: '暂时无法发送，请直接发邮件到 mandarin.teds@twu.ca。',
      wait: '发送中…'
    },
    hk: {
      ok: '已發送，謝謝！我們會回覆到：{a}。如果這個地址有誤，請重新填寫並再發送一次。',
      badName: '請先填寫您的姓名。',
      badEmail: '請填寫有效的 Email 地址（例如 name@example.com）。',
      badMsg: '請填寫您想詢問的問題。',
      mis: '兩次輸入的 Email 不一致，請檢查。',
      dym: '您是不是想填 {s}？',
      dymUse: '改用 {s}',
      dymKeep: '保留 {a} 並發送',
      err: '暫時無法發送，請直接發郵件到 mandarin.teds@twu.ca。',
      wait: '發送中…'
    },
    en: {
      ok: 'Sent. Thank you! We will reply to: {a}. If this address is wrong, please correct it and send again.',
      badName: 'Please enter your name.',
      badEmail: 'Please enter a valid email address (for example, name@example.com).',
      badMsg: 'Please enter your question.',
      mis: 'The two email addresses do not match. Please check.',
      dym: 'Did you mean {s}?',
      dymUse: 'Use {s}',
      dymKeep: 'Keep {a} & send',
      err: 'Sorry, it could not be sent. Please email mandarin.teds@twu.ca directly.',
      wait: 'Sending…'
    }
  };
  var L = TEXT[lang];
  var api = 'https://chat.tedsmandarin.ca/contact';
  var t0 = Date.now();
  var skipDym = false;
  var FIX = Object.assign(Object.create(null), {
    'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com',
    'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gnail.com': 'gmail.com', 'gmil.com': 'gmail.com',
    'hotmial.com': 'hotmail.com', 'hotmal.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'hotmai.com': 'hotmail.com',
    'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com',
    'yaho.com': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'yahooo.com': 'yahoo.com',
    'qq.con': 'qq.com', 'qq.cn': 'qq.com',
    '163.con': '163.com', '126.con': '126.com',
    'icloud.con': 'icloud.com', 'iclould.com': 'icloud.com', 'sina.con': 'sina.com'
  });

  function fmt(x, o) {
    return x.replace(/\{(\w+)\}/g, function (_, k) {
      return Object.prototype.hasOwnProperty.call(o, k) ? String(o[k]) : '';
    });
  }
  function clr() {
    [f.name, f.email, f.email2, f.message].forEach(function (el) { el.removeAttribute('aria-invalid'); });
  }
  [f.name, f.email, f.email2, f.message].forEach(function (el) {
    el.addEventListener('input', function () {
      el.removeAttribute('aria-invalid');
      skipDym = false;
    });
  });
  function fail(el, msg) {
    var m = f.querySelector('.cf-msg');
    m.className = 'cf-msg bad';
    m.textContent = msg;
    el.setAttribute('aria-invalid', 'true');
    el.focus();
  }
  function send(d, em) {
    var m = f.querySelector('.cf-msg');
    var b = f.querySelector('.cf-go');
    b.disabled = true;
    m.className = 'cf-msg';
    m.textContent = L.wait;
    fetch(api, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(d)
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      m.textContent = fmt(L.ok, { a: em });
      m.className = 'cf-msg good';
      f.reset();
      clr();
      skipDym = false;
      t0 = Date.now();
    }).catch(function () {
      m.textContent = L.err;
      m.className = 'cf-msg bad';
    }).then(function () {
      b.disabled = false;
    });
  }

  f.addEventListener('submit', function (ev) {
    ev.preventDefault();
    clr();
    var m = f.querySelector('.cf-msg');
    var name = String(f.name.value || '').slice(0, 80);
    var em = String(f.email.value || '').trim().replace(/[\u3000\s]+/g, '').slice(0, 120);
    var em2 = String(f.email2.value || '').trim().replace(/[\u3000\s]+/g, '').slice(0, 120);
    var rawMessage = String(f.message.value || '').slice(0, 2900);
    var srcVal = String((f.source && f.source.value) || '').trim().slice(0, 80);
    var srcLabel = lang === 'en' ? 'Source' : lang === 'hk' ? '得知管道' : '得知渠道';
    var message = srcVal ? (rawMessage + '\n\n[' + srcLabel + ': ' + srcVal + ']').slice(0, 3000) : rawMessage;
    var d = {
      name: name,
      email: em,
      message: message,
      website: String((f.website && f.website.value) || '').slice(0, 80),
      t: Date.now() - t0,
      lang: lang
    };
    if (!name.trim()) { fail(f.name, L.badName); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(em)) { fail(f.email, L.badEmail); return; }
    if (em.toLowerCase() !== em2.toLowerCase()) { fail(f.email2, L.mis); return; }
    if (!rawMessage.trim()) { fail(f.message, L.badMsg); return; }
    var at = em.lastIndexOf('@');
    var dom = em.slice(at + 1).toLowerCase();
    if (!skipDym && Object.prototype.hasOwnProperty.call(FIX, dom)) {
      var sg = em.slice(0, at + 1) + FIX[dom];
      m.className = 'cf-msg';
      m.textContent = fmt(L.dym, { s: sg }) + ' ';
      var b1 = document.createElement('button');
      b1.type = 'button';
      b1.className = 'cf-dym-btn';
      b1.textContent = fmt(L.dymUse, { s: sg });
      b1.addEventListener('click', function () {
        f.email.value = sg;
        f.email2.value = sg;
        d.email = sg;
        send(d, sg);
      });
      var b2 = document.createElement('button');
      b2.type = 'button';
      b2.className = 'cf-dym-btn';
      b2.textContent = fmt(L.dymKeep, { a: em });
      b2.addEventListener('click', function () {
        skipDym = true;
        send(d, em);
      });
      m.appendChild(document.createElement('br'));
      m.appendChild(b1);
      m.appendChild(b2);
      b1.focus();
      return;
    }
    send(d, em);
  });
})();
