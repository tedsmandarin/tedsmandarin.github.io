/* Product-Led SEO interactive Program Finder & Tuition Estimator (strict CSP, pure DOM API, W3C Trusted Types compliant). */
'use strict';
(function () {
  var mount = document.getElementById('pf-app');
  var UP = (mount && mount.getAttribute('data-up')) || '';
  if (!mount) return;
  var rawLang = (document.documentElement.lang || 'zh').toLowerCase();
  var lang = rawLang.indexOf('en') === 0 ? 'en' : rawLang.indexOf('zh-hant') === 0 ? 'hk' : 'zh';

  var DATA = {
    zh: {
      step1: '1.选择您感兴趣的课程方向',
      step2: '2.选择学生身份',
      step3: '3.试算修读门数（每门通常3学分）',
      resOpts: [
        { id: 'intl', label: '国际学生（含线上修读）' },
        { id: 'ca', label: '加拿大永居／公民' }
      ],
      courseOpts: [1, 2, 3],
      courseUnit: '门课',
      tracks: [
        {
          id: 'mdiv', short: '道学硕士（MDiv）', sub: '全职牧养·宣教·教牧领袖',
          name: '道学硕士（MDiv）', href: 'degree/#mdiv',
          credits: 82, rateCa: 561, rateIntl: 571, tuitCa: 518, tuitIntl: 518, fixed: null,
          badges: ['ATS认证', '全普通话授课·无需雅思/托福', '线上或温哥华面授'],
          pace: '全时间或部分时间·最高年限8年',
          req: '本科学历（GPA≥2.5）；无本科学历但具丰富事奉经验者亦可咨询特别申请。',
          cta: '查看道学硕士课程表 →'
        },
        {
          id: 'macs', short: '文学硕士（MACS）', sub: '平信徒装备·职场事奉·神学基础',
          name: '基督教研究文学硕士（MACS）', href: 'degree/#macs',
          credits: 49, rateCa: 561, rateIntl: 571, tuitCa: 518, tuitIntl: 518, fixed: null,
          badges: ['ATS认证', '全普通话授课·无需雅思/托福', '线上或温哥华面授', '3个专修方向'],
          pace: '全时间或部分时间·最高年限5年',
          req: '本科学历（GPA≥2.5）；无本科学历但具丰富事奉经验者亦可咨询特别申请。',
          cta: '查看文学硕士课程表 →'
        },
        {
          id: 'thm', short: '神学硕士（ThM）', sub: '学术深造·博士预备·神学研究',
          name: '神学硕士（ThM）', href: 'degree/#thm',
          credits: 24, rateCa: 561, rateIntl: 571, tuitCa: 518, tuitIntl: 518, fixed: null,
          badges: ['加拿大首个全中文ThM', 'ATS认证', '全中文撰写论文·无需雅思/托福', '线上或温哥华面授'],
          pace: '全时间或部分时间·最高年限5年',
          req: '道学硕士（MDiv）或神学相关硕士学位（学分未达72学分需补修）及三封推荐信；无需雅思/托福。',
          cta: '查看神学硕士课程表 →'
        },
        {
          id: 'cantonese', short: '粤语圣经证书', sub: '粤语授课·5门课系统读经',
          name: '粤语圣经证书课程', href: 'cantonese/',
          credits: 13, rateCa: 561, rateIntl: 571, tuitCa: 518, tuitIntl: 518,
          badges: ['ATS认可学分', '可全数转入MACS／MDiv', '线上或温哥华面授', '与香港播道神学院合办'],
          pace: '部分时间·预计约一年半完成（5门课共13学分）',
          req: '具研究生修读预备之基督徒；全年接受申请。',
          cta: '查看粤语证书详情 →'
        },
        {
          id: 'credit', short: '单科修读（修学分）', sub: '按需选课·日后可转学位学分',
          name: '非学位：单科修读（修学分）', href: 'non-degree/',
          credits: 3, rateCa: 561, rateIntl: 571, tuitCa: 518, tuitIntl: 518, fixed: null, multi: true,
          badges: ['正式研究生学分', '日后录取可申请转学分', '线上或温哥华面授', '滚动录取'],
          pace: '按学期灵活选课（每门通常3学分）',
          req: '本科学历、成绩单与牧者推荐信；无须提交英文成绩。',
          cta: '查看非学位修读细则 →'
        },
        {
          id: 'audit', short: '随班旁听（不修学分）', sub: '无须交作业·灵命成长进修',
          name: '非学位：随班旁听', href: 'non-degree/',
          credits: 3, rateCa: 322, rateIntl: 345, tuitCa: 279, tuitIntl: 292, fixed: null, multi: true,
          badges: ['无须完成作业', '实时参与课堂讨论', '线上或温哥华面授', '滚动录取'],
          pace: '按学期灵活旁听（每门通常3学分）',
          req: '本科学历、成绩单与牧者推荐信；无须提交英文成绩。',
          cta: '查看旁听申请方式 →'
        }
      ],
      lblCredits: '修读学分',
      lblRate: '每学分参考学杂费',
      lblTotal: '预估总学杂费（加元）',
      lblTuitRate: '每学分学费（不含杂费）',
      lblTuitTotal: '预估总学费（不含杂费，加元）',
      colRate: '每学分', colTotal: '预估总额（加元）', rowTuit: '学费（不含杂费）', rowAll: '学杂费（含杂费）',
      lblPerCourse: '每门3学分课程约',
      lblPace: '修读节奏与年限',
      lblReq: '申请资格摘要',
      creditUnit: '学分',
      fixedNote: '（已扣除课程补助，每学分CA$518）',
      ctaDl: '下载招生简章与课表',
      ctaAsk: '发邮件咨询',
      ctaApply: '查看申请流程',
      note: '试算依据西三一大学现行公布之参考学杂费率（含杂费）；实际费用可能随学年调整，且学位生可申请多项奖助学金以减轻学费负担，请以西三一大学官网最新公告为准。'
    },
    hk: {
      step1: '1.選擇您感興趣的課程方向',
      step2: '2.選擇學生身份',
      step3: '3.試算修讀門數（每門通常3學分）',
      resOpts: [
        { id: 'intl', label: '國際學生（含線上修讀）' },
        { id: 'ca', label: '加拿大永居／公民' }
      ],
      courseOpts: [1, 2, 3],
      courseUnit: '門課',
      tracks: [
        {
          id: 'mdiv', short: '道學碩士（MDiv）', sub: '全職牧養·宣教·教牧領袖',
          name: '道學碩士（MDiv）', href: 'degree/#mdiv',
          credits: 82, rateCa: 561, rateIntl: 571, tuitCa: 518, tuitIntl: 518, fixed: null,
          badges: ['ATS認證', '全普通話授課·無需雅思/托福', '線上或溫哥華面授'],
          pace: '全時間或部分時間·最高年限8年',
          req: '本科學歷（GPA≥2.5）；無本科學歷但具豐富事奉經驗者亦可諮詢特別申請。',
          cta: '查看道學碩士課程表 →'
        },
        {
          id: 'macs', short: '文學碩士（MACS）', sub: '平信徒裝備·職場事奉·神學基礎',
          name: '基督教研究文學碩士（MACS）', href: 'degree/#macs',
          credits: 49, rateCa: 561, rateIntl: 571, tuitCa: 518, tuitIntl: 518, fixed: null,
          badges: ['ATS認證', '全普通話授課·無需雅思/托福', '線上或溫哥華面授', '3個專修方向'],
          pace: '全時間或部分時間·最高年限5年',
          req: '本科學歷（GPA≥2.5）；無本科學歷但具豐富事奉經驗者亦可諮詢特別申請。',
          cta: '查看文學碩士課程表 →'
        },
        {
          id: 'thm', short: '神學碩士（ThM）', sub: '學術深造·博士預備·神學研究',
          name: '神學碩士（ThM）', href: 'degree/#thm',
          credits: 24, rateCa: 561, rateIntl: 571, tuitCa: 518, tuitIntl: 518, fixed: null,
          badges: ['加拿大首個全中文ThM', 'ATS認證', '全中文撰寫論文·無需雅思/托福', '線上或溫哥華面授'],
          pace: '全時間或部分時間·最高年限5年',
          req: '道學碩士（MDiv）或神學相關碩士學位（學分未達72學分需補修）及三封推薦信；無需雅思/托福。',
          cta: '查看神學碩士課程表 →'
        },
        {
          id: 'cantonese', short: '粵語聖經證書', sub: '粵語授課·5門課系統讀經',
          name: '粵語聖經證書課程', href: 'cantonese/',
          credits: 13, rateCa: 561, rateIntl: 571, tuitCa: 518, tuitIntl: 518,
          badges: ['ATS認可學分', '可全數轉入MACS／MDiv', '線上或溫哥華面授', '與香港播道神學院合辦'],
          pace: '部分時間·預計約一年半完成（5門課共13學分）',
          req: '具研究生修讀預備之基督徒；全年接受申請。',
          cta: '查看粵語證書詳情 →'
        },
        {
          id: 'credit', short: '單科修讀（修學分）', sub: '按需選課·日後可轉學位學分',
          name: '非學位：單科修讀（修學分）', href: 'non-degree/',
          credits: 3, rateCa: 561, rateIntl: 571, tuitCa: 518, tuitIntl: 518, fixed: null, multi: true,
          badges: ['正式研究生學分', '日後錄取可申請轉學分', '線上或溫哥華面授', '滾動錄取'],
          pace: '按學期靈活選課（每門通常3學分）',
          req: '本科學歷、成績單與牧者推薦信；無須提交英文成績。',
          cta: '查看非學位修讀細則 →'
        },
        {
          id: 'audit', short: '隨班旁聽（不修學分）', sub: '無須交作業·靈命成長進修',
          name: '非學位：隨班旁聽', href: 'non-degree/',
          credits: 3, rateCa: 322, rateIntl: 345, tuitCa: 279, tuitIntl: 292, fixed: null, multi: true,
          badges: ['無須完成作業', '實時參與課堂討論', '線上或溫哥華面授', '滾動錄取'],
          pace: '按學期靈活旁聽（每門通常3學分）',
          req: '本科學歷、成績單與牧者推薦信；無須提交英文成績。',
          cta: '查看旁聽申請方式 →'
        }
      ],
      lblCredits: '修讀學分',
      lblRate: '每學分參考學雜費',
      lblTotal: '預估總學雜費（加元）',
      lblTuitRate: '每學分學費（不含雜費）',
      lblTuitTotal: '預估總學費（不含雜費，加元）',
      colRate: '每學分', colTotal: '預估總額（加元）', rowTuit: '學費（不含雜費）', rowAll: '學雜費（含雜費）',
      lblPerCourse: '每門3學分課程約',
      lblPace: '修讀節奏與年限',
      lblReq: '申請資格摘要',
      creditUnit: '學分',
      fixedNote: '（已扣除課程補助，每學分CA$518）',
      ctaDl: '下載招生簡章與課表',
      ctaAsk: '發郵件諮詢',
      ctaApply: '查看申請流程',
      note: '試算依據西三一大學現行公布之參考學雜費率（含雜費）；實際費用可能隨學年調整，且學位生可申請多項獎助學金以減輕學費負擔，請以西三一大學官網最新公告為準。'
    },
    en: {
      step1: '1. Choose your calling or study track',
      step2: '2. Select student residency status',
      step3: '3. Number of courses to estimate (typically 3 credits each)',
      resOpts: [
        { id: 'intl', label: 'International (incl. online abroad)' },
        { id: 'ca', label: 'Canadian PR / Citizen' }
      ],
      courseOpts: [1, 2, 3],
      courseUnit: ' course(s)',
      tracks: [
        {
          id: 'mdiv', short: 'MDiv', sub: 'Pastoral ministry & missions',
          name: 'Master of Divinity (MDiv)', href: 'degree/#mdiv',
          credits: 82, rateCa: 561, rateIntl: 571, tuitCa: 518, tuitIntl: 518, fixed: null,
          badges: ['ATS-Accredited', 'Mandarin · No IELTS/TOEFL', 'Fully Online or Vancouver'],
          pace: 'Full-time or part-time · Max 8 years',
          req: 'Bachelor’s degree (GPA ≥ 2.5); mature-student consideration available for experienced ministers.',
          cta: 'Explore MDiv Curriculum →'
        },
        {
          id: 'macs', short: 'MACS', sub: 'Lay leadership & theological foundations',
          name: 'MA in Christian Studies (MACS)', href: 'degree/#macs',
          credits: 49, rateCa: 561, rateIntl: 571, tuitCa: 518, tuitIntl: 518, fixed: null,
          badges: ['ATS-Accredited', 'Mandarin · No IELTS/TOEFL', 'Fully Online or Vancouver', '3 Concentrations'],
          pace: 'Full-time or part-time · Max 5 years',
          req: 'Bachelor’s degree (GPA ≥ 2.5); mature-student consideration available.',
          cta: 'Explore MACS Curriculum →'
        },
        {
          id: 'thm', short: 'ThM', sub: 'Academic research & PhD preparation',
          name: 'Master of Theology (ThM)', href: 'degree/#thm',
          credits: 24, rateCa: 561, rateIntl: 571, tuitCa: 518, tuitIntl: 518, fixed: null,
          badges: ['Canada’s 1st Chinese ThM', 'ATS-Accredited', 'Chinese Thesis · No IELTS/TOEFL', 'Fully Online or Vancouver'],
          pace: 'Full-time or part-time · Max 5 years',
          req: 'MDiv or theology-related master’s degree (72+ credits, or bridging courses) + 3 references; no IELTS/TOEFL required.',
          cta: 'Explore ThM Curriculum →'
        },
        {
          id: 'cantonese', short: 'Cantonese Certificate', sub: '5-course Scripture foundation',
          name: 'Certificate in Scriptures (Cantonese)', href: 'cantonese/',
          credits: 13, rateCa: 561, rateIntl: 571, tuitCa: 518, tuitIntl: 518,
          badges: ['ATS-Recognized Credits', 'Transfers into MACS / MDiv', 'Fully Online or Vancouver', 'With Evangel Seminary HK'],
          pace: 'Part-time · ~1.5 years (5 courses, 13 credits)',
          req: 'Graduate-ready believers seeking systematic Scripture study; rolling admissions.',
          cta: 'View Cantonese Certificate →'
        },
        {
          id: 'credit', short: 'Single Course (Credit)', sub: 'Try a graduate course for credit',
          name: 'Non-Degree: Single Course for Credit', href: 'non-degree/',
          credits: 3, rateCa: 561, rateIntl: 571, tuitCa: 518, tuitIntl: 518, fixed: null, multi: true,
          badges: ['Official Graduate Credit', 'Transferable Upon Admission', 'Fully Online or Vancouver', 'Rolling Admissions'],
          pace: 'Flexible term-by-term enrollment (typically 3 credits/course)',
          req: 'Bachelor’s degree, transcript, and pastoral reference; no English test required.',
          cta: 'View Non-Degree Details →'
        },
        {
          id: 'audit', short: 'Course Auditing', sub: 'Attend live classes, no exams',
          name: 'Non-Degree: Auditing (No Credit)', href: 'non-degree/',
          credits: 3, rateCa: 322, rateIntl: 345, tuitCa: 279, tuitIntl: 292, fixed: null, multi: true,
          badges: ['No Assignments or Exams', 'Spiritual & Biblical Growth', 'Fully Online or Vancouver', 'Rolling Admissions'],
          pace: 'Flexible term-by-term auditing (typically 3 credits/course)',
          req: 'Bachelor’s degree, transcript, and pastoral reference; no English test required.',
          cta: 'View Auditing Details →'
        }
      ],
      lblCredits: 'Credits',
      lblRate: 'Est. Tuition & Fees / Credit',
      lblTotal: 'Estimated Total (CAD)',
      lblTuitRate: 'Tuition per Credit (excl. fees)',
      lblTuitTotal: 'Est. Tuition Total (excl. fees, CAD)',
      colRate: 'Per credit', colTotal: 'Estimated total (CAD)', rowTuit: 'Tuition only (excl. fees)', rowAll: 'Tuition + fees',
      lblPerCourse: 'Est. per 3-credit course',
      lblPace: 'Study Mode & Time Limit',
      lblReq: 'Admission Summary',
      creditUnit: ' credits',
      fixedNote: ' (subsidized rate, CA$518/credit)',
      ctaDl: 'Download Brochure & Schedule',
      ctaAsk: 'Email Us',
      ctaApply: 'How to Apply',
      note: 'Estimates use TWU’s currently published reference tuition & fee rates (CAD). Final fees are set annually by Trinity Western University; scholarships and bursaries are available for degree students.'
    }
  }[lang];

  var state = { track: 'mdiv', res: 'intl', courses: 1 };

  function el(tag, cls, txt) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (txt !== undefined && txt !== null) n.textContent = String(txt);
    return n;
  }
  function fmtCad(n) {
    return 'CA$' + Number(n).toLocaleString('en-CA');
  }
  function getTrack() {
    for (var i = 0; i < DATA.tracks.length; i++) {
      if (DATA.tracks[i].id === state.track) return DATA.tracks[i];
    }
    return DATA.tracks[0];
  }

  var controls = el('div', 'pf-controls');
  var fs1 = el('fieldset', 'pf-group');
  fs1.appendChild(el('legend', '', DATA.step1));
  var trackGrid = el('div', 'pf-tracks');
  var trackBtns = [];
  DATA.tracks.forEach(function (tr) {
    var b = el('button', 'pf-opt');
    b.type = 'button';
    b.setAttribute('data-track', tr.id);
    b.appendChild(el('strong', '', tr.short));
    b.appendChild(el('span', '', tr.sub));
    b.addEventListener('click', function () { state.track = tr.id; render(); });
    trackGrid.appendChild(b);
    trackBtns.push(b);
  });
  fs1.appendChild(trackGrid);
  controls.appendChild(fs1);

  var fs2 = el('fieldset', 'pf-group');
  fs2.appendChild(el('legend', '', DATA.step2));
  var resRow = el('div', 'pf-seg');
  var resBtns = [];
  DATA.resOpts.forEach(function (ro) {
    var b = el('button', 'pf-pill');
    b.type = 'button';
    b.setAttribute('data-res', ro.id);
    var ind = el('span', 'pf-pill-ind'); ind.setAttribute('aria-hidden', 'true'); b.appendChild(ind); b.appendChild(el('span', 'pf-pill-label', ro.label));
    b.addEventListener('click', function () { state.res = ro.id; render(); });
    resRow.appendChild(b);
    resBtns.push(b);
  });
  fs2.appendChild(resRow);
  controls.appendChild(fs2);

  var fs3 = el('fieldset', 'pf-group pf-courses');
  fs3.appendChild(el('legend', '', DATA.step3));
  var cRow = el('div', 'pf-seg');
  var cBtns = [];
  DATA.courseOpts.forEach(function (cnt) {
    var b = el('button', 'pf-pill');
    b.type = 'button';
    b.setAttribute('data-cnt', String(cnt));
    b.textContent = String(cnt) + DATA.courseUnit;
    b.addEventListener('click', function () { state.courses = cnt; render(); });
    cRow.appendChild(b);
    cBtns.push(b);
  });
  fs3.appendChild(cRow);
  controls.appendChild(fs3);

  var result = el('div', 'pf-result');
  result.setAttribute('aria-live', 'polite');

  mount.textContent = '';
  mount.appendChild(controls);
  mount.appendChild(result);

  function render() {
    var tr = getTrack();
    trackBtns.forEach(function (b) {
      var on = b.getAttribute('data-track') === tr.id;
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('is-on', on);
    });
    resBtns.forEach(function (b) {
      var on = b.getAttribute('data-res') === state.res;
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('is-on', on);
    });
    fs2.hidden = Boolean(tr.fixed);
    fs3.hidden = !tr.multi;
    cBtns.forEach(function (b) {
      var on = Number(b.getAttribute('data-cnt')) === state.courses;
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('is-on', on);
    });

    var credits = tr.multi ? tr.credits * state.courses : tr.credits;
    var rate = state.res === 'ca' ? tr.rateCa : tr.rateIntl;
    var total = tr.fixed ? tr.fixed : credits * rate;

    result.textContent = '';
    var top = el('div', 'pf-res-head');
    top.appendChild(el('h3', '', tr.name));
    var bWrap = el('div', 'pf-badges');
    tr.badges.forEach(function (t) { bWrap.appendChild(el('span', 'pf-badge', t)); });
    top.appendChild(bWrap);
    result.appendChild(top);

    var tuit = state.res === 'ca' ? tr.tuitCa : tr.tuitIntl;
    var chip = el('p', 'pf-credits');
    chip.appendChild(el('span', 'pf-credits-k', DATA.lblCredits));
    chip.appendChild(el('b', 'pf-credits-v', String(credits) + DATA.creditUnit));
    result.appendChild(chip);

    var tbl = el('table', 'pf-cost');
    var thead = el('thead'); var hr = el('tr');
    ['', DATA.colRate, DATA.colTotal].forEach(function (t) {
      var th = el('th', '', t); th.setAttribute('scope', 'col'); hr.appendChild(th);
    });
    thead.appendChild(hr); tbl.appendChild(thead);
    var tbody = el('tbody');
    function row(label, per, tot, hi) {
      var tr2 = el('tr', hi ? 'pf-cost-hi' : '');
      var th = el('th', '', label); th.setAttribute('scope', 'row'); tr2.appendChild(th);
      var c1 = el('td', '', fmtCad(per)); c1.setAttribute('data-label', DATA.colRate);
      var c2 = el('td', '', fmtCad(tot)); c2.setAttribute('data-label', DATA.colTotal);
      tr2.appendChild(c1); tr2.appendChild(c2); tbody.appendChild(tr2);
    }
    row(DATA.rowTuit, tuit, credits * tuit, false);
    row(DATA.rowAll, rate, total, true);
    tbl.appendChild(tbody); result.appendChild(tbl);
    if (tr.fixed) {
      result.appendChild(el('p', 'pf-cost-note', DATA.fixedNote));
    } else if (!tr.multi) {
      result.appendChild(el('p', 'pf-cost-note', DATA.lblPerCourse + (lang === 'en' ? ' ' : '') + fmtCad(rate * 3)));
    }

    var meta = el('dl', 'pf-meta');
    meta.appendChild(el('dt', '', DATA.lblPace));
    meta.appendChild(el('dd', '', tr.pace));
    meta.appendChild(el('dt', '', DATA.lblReq));
    meta.appendChild(el('dd', '', tr.req));
    result.appendChild(meta);

    var acts = el('div', 'pf-actions');
    var a1 = el('a', 'btn btn-navy', tr.cta); a1.setAttribute('href', UP + tr.href);
    var a2 = el('a', 'btn btn-line', DATA.ctaDl); a2.setAttribute('href', UP + '../downloads/');
    var q = '?track=' + encodeURIComponent(tr.id);
    if (!tr.fixed) q += '&res=' + encodeURIComponent(state.res);
    if (tr.multi) q += '&courses=' + encodeURIComponent(String(state.courses));
    var a3 = el('a', 'btn btn-line', DATA.ctaAsk); a3.setAttribute('href', UP + '../contact/' + q);
    var applyHash = { mdiv: '#mdiv-online', macs: '#macs-online', thm: '#thm-online', credit: '#nd', audit: '#nd' }[tr.id];
    if (applyHash) {
      var a4 = el('a', 'btn btn-gold', DATA.ctaApply); a4.setAttribute('href', UP + 'apply/' + applyHash);
      acts.appendChild(a4);
    }
    acts.appendChild(a1); acts.appendChild(a2); acts.appendChild(a3);
    result.appendChild(acts);
    result.appendChild(el('p', 'pf-note', DATA.note));
  }

  try {
    var usp = new URLSearchParams(window.location.search);
    var initTrack = usp.get('track');
    var initRes = usp.get('res');
    if (initTrack && DATA.tracks.some(function (t) { return t.id === initTrack; })) state.track = initTrack;
    if (initRes === 'ca' || initRes === 'intl') state.res = initRes;
  } catch (_) {}

  render();
})();
