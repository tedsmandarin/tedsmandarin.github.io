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

  /* Step 2 -> Step 3 Pre-Configuration (David Meerman Scott, Ch. 9 & 18) */
  (function applyPrefill() {
    try {
      var usp = new URLSearchParams(window.location.search);
      var track = usp.get('track') || '';
      var res = usp.get('res') || '';
      var courses = usp.get('courses') || '';
      var topic = usp.get('topic') || '';
      var TRACKS = {
        zh: {
          mdiv: '道学硕士（MDiv，82学分）',
          macs: '基督教研究文学硕士（MACS，49学分）',
          thm: '神学硕士（ThM，24学分）',
          cantonese: '粤语圣经证书课程（13学分）',
          credit: '非学位：单科修读（修学分）',
          audit: '非学位：随班旁听'
        },
        hk: {
          mdiv: '道學碩士（MDiv，82學分）',
          macs: '基督教研究文學碩士（MACS，49學分）',
          thm: '神學碩士（ThM，24學分）',
          cantonese: '粵語聖經證書課程（13學分）',
          credit: '非學位：單科修讀（修學分）',
          audit: '非學位：隨班旁聽'
        },
        en: {
          mdiv: 'Master of Divinity (MDiv, 82 credits)',
          macs: 'MA in Christian Studies (MACS, 49 credits)',
          thm: 'Master of Theology (ThM, 24 credits)',
          cantonese: 'Certificate in Scriptures (Cantonese, 13 credits)',
          credit: 'Non-Degree: Single Course (for Credit)',
          audit: 'Non-Degree: Auditing'
        }
      }[lang];
      var RES = {
        zh: { intl: '国际学生（含全线上海外修读）', ca: '加拿大永居 / 公民' },
        hk: { intl: '國際學生（含全線上海外修讀）', ca: '加拿大永居 / 公民' },
        en: { intl: 'International / Online Abroad', ca: 'Canadian PR / Citizen' }
      }[lang];
      var bannerText = '';
      var starter = '';
      if (track && Object.prototype.hasOwnProperty.call(TRACKS, track)) {
        var parts = [TRACKS[track]];
        if (res && Object.prototype.hasOwnProperty.call(RES, res)) parts.push(RES[res]);
        if (courses && /^[1-3]$/.test(courses)) {
          parts.push(lang === 'en' ? (courses + ' course(s)') : lang === 'hk' ? (courses + ' 門課') : (courses + ' 门课'));
        }
        var summary = parts.join(' · ');
        bannerText = lang === 'en'
          ? 'Pre-filled from Program Estimator: ' + summary
          : lang === 'hk'
            ? '已帶入課程試算選項：' + summary
            : '已带入课程试算选项：' + summary;
        starter = lang === 'en'
          ? 'Hello, I just explored [' + summary + '] in the Program Estimator and would like to ask about admissions, scholarships, or upcoming courses:\n\n'
          : lang === 'hk'
            ? '您好，我剛在網站試算了【' + summary + '】，想進一步了解申請資格、獎助學金或修課安排：\n\n'
            : '您好，我刚在网站试算了【' + summary + '】，想进一步了解申请资格、奖助学金或修课安排：\n\n';
      } else if (topic === 'media' || topic === 'speaking') {
        bannerText = lang === 'en'
          ? (topic === 'media' ? 'Media, Podcast & Church Publication Inquiry' : 'Faculty Speaking, Lecture & Interview Inquiry')
          : lang === 'hk'
            ? (topic === 'media' ? '媒體、播客與教會刊物採訪聯絡' : '教授專題演講、教會講台與媒體採訪邀約')
            : (topic === 'media' ? '媒体、播客与教会刊物采访联络' : '教授专题演讲、教会讲台与媒体采访邀约');
        starter = lang === 'en'
          ? 'Hello, I am reaching out regarding a media interview, podcast conversation, or speaking invitation with TEDS Mandarin faculty:\n\n'
          : lang === 'hk'
            ? '您好，我想聯繫三一神學院中文部洽詢專題演講、公開講座或媒體採訪邀約：\n\n'
            : '您好，我想联系三一神学院中文部洽询专题演讲、公开讲座或媒体采访邀约：\n\n';
      }
      if (bannerText) {
        var box = document.createElement('div');
        box.className = 'cf-prefill';
        box.setAttribute('role', 'status');
        var sp = document.createElement('span');
        sp.textContent = bannerText;
        box.appendChild(sp);
        var intro = f.querySelector('.cf-intro');
        if (intro && intro.nextSibling) f.insertBefore(box, intro.nextSibling);
        else f.insertBefore(box, f.firstChild);
        if (f.message && !f.message.value.trim()) f.message.value = starter;
      }
    } catch (_) {}
  })();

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
