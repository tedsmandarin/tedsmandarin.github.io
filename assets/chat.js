/* Website assistant widget: answers only from this site (see /chatbot). Loaded only when site.json has "chat_api".
   Nothing is sent to be stored: the conversation is kept only in this browser tab (sessionStorage) so it survives page changes, and is gone when the tab is closed. */
(function () {
  "use strict";
  var cfg = window.TEDS_CHAT || { api: "https://chat.tedsmandarin.ca/chat" };
  function safeUrl(u) {
    if (typeof u !== "string") return "";
    var s = u.trim();
    if (!s || /^\/\//.test(s)) return "";
    try {
      var parsed = new URL(s, location.origin);
      if (parsed.protocol === "https:" || (parsed.protocol === "http:" && parsed.origin === location.origin)) {
        return parsed.href;
      }
    } catch (e) {}
    return "";
  }
  var apiUrl = cfg && safeUrl(cfg.api);
  if (!apiUrl) return;
  var L = (document.documentElement.lang || "zh").toLowerCase();
  var lang = L.indexOf("en") === 0 ? "en" : L.indexOf("zh-hant") === 0 ? "hk" : "zh";
  var T = {
    zh: { fab: "三一小助手", title: "三一小助手", close: "关闭", clr: "清空", ph: "输入问题，例如：学杂费是多少？", send: "发送", think: "正在查找网站内容…", src: "来源：",
          note: "AI 回答，仅供参考，请以官方网站为准。只回答本网站及西三一大学官网上与中文部、三一神学院有关的内容。请勿输入个人资料。", hi: "你好，我是三一小助手。我可以回答本网站和西三一大学官网上与中文部有关的内容，比如课程、招生、学杂费、宿舍、奖助学金、休学和毕业。",
          pv: "隐私", pvt: "本助手不保存对话，也不收集个人资料。您输入的问题会发送到 Cloudflare 的 AI 服务生成回答，请勿输入个人资料。对话只暂存在您自己浏览器的这个标签页里，关闭标签页即清除。", pvl: "完整隐私说明", copy: "© 2026 三一神学院中文部。版权所有。",
          err: "暂时无法回答，请稍后再试，或发邮件到 mandarin.teds@twu.ca。", neterr: "暂时连不上小助手服务（在部分网络环境，例如中国大陆，可能无法使用）。您可以先看常见问答，或发邮件到 mandarin.teds@twu.ca。", faq: "常见问答", ex: ["学杂费是多少？", "怎样申请入学？", "可以全线上修读吗？", "怎么申请学生宿舍？"] },
    hk: { fab: "三一小助手", title: "三一小助手", close: "關閉", clr: "清空", ph: "輸入問題，例如：學雜費是多少？", send: "發送", think: "正在查找網站內容…", src: "來源：",
          note: "AI 回答，僅供參考，請以官方網站為準。只回答本網站及西三一大學官網上與中文部、三一神學院有關的內容。請勿輸入個人資料。", hi: "你好，我是三一小助手。我可以回答本網站和西三一大學官網上與中文部有關的內容，比如課程、招生、學雜費、宿舍、獎助學金、休學和畢業。",
          pv: "隱私", pvt: "本助手不儲存對話，也不收集個人資料。您輸入的問題會傳送到 Cloudflare 的 AI 服務生成回答，請勿輸入個人資料。對話只暫存在您自己瀏覽器的這個分頁裡，關閉分頁即清除。", pvl: "完整隱私說明", copy: "© 2026 三一神學院中文部。版權所有。",
          err: "暫時無法回答，請稍後再試，或電郵到 mandarin.teds@twu.ca。", neterr: "暫時連不上小助手服務（在部分網絡環境，例如中國大陸，可能無法使用）。您可以先看常見問答，或電郵到 mandarin.teds@twu.ca。", faq: "常見問答", ex: ["學雜費是多少？", "怎樣申請入學？", "可以全線上修讀嗎？", "怎麼申請學生宿舍？"] },
    en: { fab: "TEDS AI Assistant", title: "TEDS AI Assistant", close: "Close", clr: "Clear", ph: "Type a question, e.g. How much is tuition?", send: "Send", think: "Looking through the website…", src: "Sources: ",
          note: "AI answers are for reference only; please confirm on the official website. It only answers from this site and TWU pages about TEDS. Please do not enter personal information.", hi: "Hello, I am the TEDS AI Assistant. I can answer using this website and TWU pages about TEDS: courses, admissions, tuition, housing, scholarships, leave of absence and graduation.",
          pv: "Privacy", pvt: "This assistant does not store conversations or collect personal data. Your question is sent to Cloudflare's AI service to generate the answer. Please do not enter personal information. The conversation is kept only in this browser tab and is cleared when you close it.", pvl: "Full privacy notice", copy: "© 2026 TEDS Mandarin Theology Program. All rights reserved.",
          err: "Sorry, I can't answer right now. Please try again later or email mandarin.teds@twu.ca.", neterr: "Can't reach the assistant service right now (it may be unavailable on some networks, for example in mainland China). Please read the FAQ or email mandarin.teds@twu.ca.", faq: "FAQ", ex: ["How much is tuition?", "How do I apply?", "Can I study fully online?", "How do I apply for housing?"] }
  }[lang];

  var KEY = "teds-chat-v1", saved = { log: [], hist: [], open: false };
  try {
    var _s = JSON.parse(sessionStorage.getItem(KEY) || "null");
    if (_s && Array.isArray(_s.log)) {
      saved = {
        log: _s.log.filter(function (o) { return o && (o.r === "user" || o.r === "bot") && typeof o.t === "string"; }),
        hist: Array.isArray(_s.hist) ? _s.hist.filter(function (m) { return m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string"; }) : [],
        open: Boolean(_s.open)
      };
    }
  } catch (e) {}
  function persist() { try { sessionStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} }
  var hist = saved.hist || [], busy = false, open = false;
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }

  var ico = ((document.currentScript && document.currentScript.src) || "").replace(/chat\.js.*$/, "icon-192.png");
  function avatar(cls) { var i = el("img", cls); i.src = ico; i.alt = ""; i.width = 36; i.height = 36; return i; }
  var fab = el("button", "chat-fab"); fab.type = "button"; fab.setAttribute("aria-haspopup", "dialog"); fab.setAttribute("aria-label", T.fab);
  fab.appendChild(avatar("chat-av")); fab.appendChild(el("span", "", T.fab));
  var box = el("div", "chat-box"); box.setAttribute("role", "dialog"); box.setAttribute("aria-label", T.title); box.hidden = true;
  var head = el("div", "chat-head"); var ttl = el("b", "", T.title); head.appendChild(avatar("chat-av")); head.appendChild(ttl); ttl.style.flex = "1";
  var clr = el("button", "chat-clr", T.clr); clr.type = "button"; clr.setAttribute("aria-label", T.clr); head.appendChild(clr);
  var x = el("button", "chat-x", "×"); x.type = "button"; x.setAttribute("aria-label", T.close); head.appendChild(x);
  var log = el("div", "chat-log"); log.setAttribute("aria-live", "polite");
  var chips = el("div", "chat-chips");
  var form = el("form", "chat-form"); var inp = el("input"); inp.type = "text"; inp.maxLength = 300; inp.placeholder = T.ph; inp.setAttribute("aria-label", T.ph); inp.autocomplete = "off";
  var go = el("button", "", T.send); go.type = "submit"; form.appendChild(inp); form.appendChild(go);
  box.appendChild(head); box.appendChild(log); box.appendChild(chips); box.appendChild(form); var pvb = el("button", "chat-pv", T.pv); pvb.type = "button"; pvb.setAttribute("aria-expanded", "false");
  var pvp = el("div", "chat-pvp"); pvp.hidden = true; pvp.appendChild(document.createTextNode(T.pvt + " "));
  var pvlink = el("a", "", T.pvl); pvlink.href = "#privacy"; pvp.appendChild(pvlink);
  pvb.addEventListener("click", function () { pvp.hidden = !pvp.hidden; pvb.setAttribute("aria-expanded", String(!pvp.hidden)); });
  pvlink.addEventListener("click", function () { toggle(false); });
  var foot = el("div", "chat-foot"); foot.appendChild(el("span", "", T.copy)); foot.appendChild(pvb);
  box.appendChild(el("p", "chat-note", T.note)); box.appendChild(pvp); box.appendChild(foot);
  document.body.appendChild(fab); document.body.appendChild(box);

  function linkify(parent, text) {
    var re = /(https?:\/\/[^\s)），。]+)/g, last = 0, m;
    while ((m = re.exec(text))) {
      parent.appendChild(document.createTextNode(text.slice(last, m.index)));
      var clean = safeUrl(m[1]);
      if (clean) {
        var a = el("a", "", m[1].replace(/^https?:\/\//, "").replace(/\/$/, "").slice(0, 48));
        a.href = clean; a.target = "_blank"; a.rel = "noopener noreferrer";
        parent.appendChild(a);
      } else {
        parent.appendChild(document.createTextNode(m[1]));
      }
      last = m.index + m[1].length;
    }
    parent.appendChild(document.createTextNode(text.slice(last)));
  }
  function add(role, text, sources, nosave) {
    var safeRole = (role === "user" || role === "bot" || role === "bot wait") ? role : "bot";
    var m = el("div", "chat-m " + safeRole);
    String(text || "").split("\n").forEach(function (line, i) { if (i) m.appendChild(document.createElement("br")); linkify(m, line.replace(/\*\*/g, "")); });
    var validSources = Array.isArray(sources) ? sources.filter(function (o) { return o && safeUrl(o.url); }) : [];
    if (validSources.length) {
      var s = el("div", "chat-src", T.src);
      validSources.forEach(function (o, i) {
        var clean = safeUrl(o.url);
        var a = el("a", "", (String(o.title || "")).split(" · ").pop().replace(/\s*\((policy|TWU faculty profile)\)\s*$/, "").slice(0, 44) || "link");
        a.href = clean;
        if (clean.indexOf(location.origin) !== 0) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
        if (i) s.appendChild(document.createTextNode(" · "));
        s.appendChild(a);
      });
      m.appendChild(s);
    }
    if (!nosave && safeRole.indexOf("wait") < 0) {
      saved.log.push({ r: safeRole, t: String(text || ""), s: validSources.map(function (o) { return { title: String(o.title || ""), url: safeUrl(o.url) }; }) });
      if (saved.log.length > 40) saved.log = saved.log.slice(-40); persist();
    }
    log.appendChild(m); log.scrollTop = log.scrollHeight; return m;
  }
  function ask(q) {
    q = (q || "").trim().slice(0, 300); if (!q || busy) return;
    busy = true; chips.hidden = true; add("user", q); inp.value = "";
    hist.push({ role: "user", content: q }); if (hist.length > 6) hist = hist.slice(-6); saved.hist = hist; persist();
    var wait = add("bot wait", T.think);
    var ctl = window.AbortController ? new AbortController() : null, tm = setTimeout(function () { if (ctl) ctl.abort(); }, 25000);
    fetch(apiUrl, { method: "POST", headers: { "Content-Type": "application/json" }, signal: ctl ? ctl.signal : undefined, body: JSON.stringify({ lang: lang, messages: hist }) })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json().catch(function () { return {}; }); })
      .then(function (j) {
        wait.remove();
        var a = (j && typeof j.answer === "string" && j.answer.trim()) ? j.answer : T.err;
        add("bot", a, j && j.sources);
        hist.push({ role: "assistant", content: a.slice(0, 500) }); saved.hist = hist; persist();
      })
      .catch(function () { wait.remove(); var m = add("bot", T.neterr); var f = el("a", "", T.faq); f.href = faqUrl; f.style.display = "block"; m.appendChild(f); })
      .then(function () { clearTimeout(tm); busy = false; if (!isTouch) inp.focus(); });
  }
  var isTouch = window.matchMedia && window.matchMedia("(pointer:coarse)").matches;
  var faqUrl = (document.currentScript && document.currentScript.src || "").replace(/assets\/chat\.js.*$/, "") + (lang === "en" ? "en/" : lang === "hk" ? "hk/" : "") + "about/#cat1";
  add("bot", T.hi, null, true);
  saved.log.forEach(function (o) { add(o.r, o.t, o.s, true); });
  if (saved.log.length) chips.hidden = true;
  T.ex.forEach(function (q) { var c = el("button", "", q); c.type = "button"; c.addEventListener("click", function () { ask(q); }); chips.appendChild(c); });
  clr.addEventListener("click", function () {
    if (busy) return;
    saved.log = []; saved.hist = []; hist = []; persist();
    while (log.firstChild) log.removeChild(log.firstChild);
    add("bot", T.hi, null, true); chips.hidden = false; inp.value = ""; if (!isTouch) inp.focus();
  });
  function toggle(v, quiet) { open = v; saved.open = v; persist(); box.hidden = !v; fab.hidden = v; document.documentElement.classList.toggle("chat-open", v); if (v) { if (!quiet && !isTouch) setTimeout(function () { inp.focus(); }, 50); } else if (!quiet) fab.focus(); }
  fab.addEventListener("click", function () { toggle(true); });
  x.addEventListener("click", function () { toggle(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && open) toggle(false); });
  form.addEventListener("submit", function (e) { e.preventDefault(); ask(inp.value); });
  // allow other buttons on the page to open the assistant: <a href="#ask">
  document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest('a[href="#ask"]'); if (a) { e.preventDefault(); toggle(true); } });
  if (location.hash === "#ask") toggle(true); else if (saved.open) toggle(true, true);
})();
