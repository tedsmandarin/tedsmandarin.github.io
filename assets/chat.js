/* Website assistant widget: answers only from this site (see /chatbot). Loaded only when site.json has "chat_api".
   Nothing is stored: the conversation lives in memory until the page is closed. */
(function () {
  var cfg = window.TEDS_CHAT;
  if (!cfg || !cfg.api) return;
  var L = (document.documentElement.lang || "zh").toLowerCase();
  var lang = L.indexOf("en") === 0 ? "en" : L.indexOf("zh-hant") === 0 ? "hk" : "zh";
  var T = {
    zh: { fab: "问问中文部", title: "中文部问答助手", close: "关闭", ph: "输入问题，例如：学杂费是多少？", send: "发送", think: "正在查找网站内容…", src: "来源：",
          note: "AI 回答，仅供参考，请以官方网站为准。只回答本网站上有的内容。请勿输入个人资料。", hi: "你好！我可以回答本网站上有的内容，比如课程、招生、学杂费、奖助学金和奉献。",
          err: "暂时无法回答，请稍后再试，或发邮件到 mandarin.teds@twu.ca。", ex: ["学杂费是多少？", "怎样申请入学？", "可以全线上修读吗？", "有哪些奖助学金？"] },
    hk: { fab: "問問中文部", title: "中文部問答助手", close: "關閉", ph: "輸入問題，例如：學雜費是多少？", send: "發送", think: "正在查找網站內容…", src: "來源：",
          note: "AI 回答，僅供參考，請以官方網站為準。只回答本網站上有的內容。請勿輸入個人資料。", hi: "你好！我可以回答本網站上有的內容，例如課程、招生、學雜費、獎助學金和奉獻。",
          err: "暫時無法回答，請稍後再試，或電郵到 mandarin.teds@twu.ca。", ex: ["學雜費是多少？", "怎樣申請入學？", "可以全線上修讀嗎？", "有哪些獎助學金？"] },
    en: { fab: "Ask the Program", title: "Program Assistant", close: "Close", ph: "Type a question, e.g. How much is tuition?", send: "Send", think: "Looking through the website…", src: "Sources: ",
          note: "AI answers are for reference only; please confirm on the official website. It only answers from this site. Please do not enter personal information.", hi: "Hello! I can answer questions using what is on this website: courses, admissions, tuition, scholarships and giving.",
          err: "Sorry, I can't answer right now. Please try again later or email mandarin.teds@twu.ca.", ex: ["How much is tuition?", "How do I apply?", "Can I study fully online?", "Which scholarships are there?"] }
  }[lang];

  var hist = [], busy = false, open = false;
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }

  var fab = el("button", "chat-fab"); fab.type = "button"; fab.setAttribute("aria-haspopup", "dialog");
  fab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H10l-4 3v-3H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/></svg>';
  fab.appendChild(el("span", "", T.fab));
  var box = el("div", "chat-box"); box.setAttribute("role", "dialog"); box.setAttribute("aria-label", T.title); box.hidden = true;
  var head = el("div", "chat-head"); head.appendChild(el("b", "", T.title));
  var x = el("button", "chat-x", "×"); x.type = "button"; x.setAttribute("aria-label", T.close); head.appendChild(x);
  var log = el("div", "chat-log"); log.setAttribute("aria-live", "polite");
  var chips = el("div", "chat-chips");
  var form = el("form", "chat-form"); var inp = el("input"); inp.type = "text"; inp.maxLength = 300; inp.placeholder = T.ph; inp.setAttribute("aria-label", T.ph); inp.autocomplete = "off";
  var go = el("button", "", T.send); go.type = "submit"; form.appendChild(inp); form.appendChild(go);
  box.appendChild(head); box.appendChild(log); box.appendChild(chips); box.appendChild(form); box.appendChild(el("p", "chat-note", T.note));
  document.body.appendChild(fab); document.body.appendChild(box);

  function linkify(parent, text) {
    var re = /(https?:\/\/[^\s)），。]+)/g, last = 0, m;
    while ((m = re.exec(text))) {
      parent.appendChild(document.createTextNode(text.slice(last, m.index)));
      var a = el("a", "", m[1].replace(/^https?:\/\//, "").replace(/\/$/, "").slice(0, 48)); a.href = m[1]; a.target = "_blank"; a.rel = "noopener";
      parent.appendChild(a); last = m.index + m[1].length;
    }
    parent.appendChild(document.createTextNode(text.slice(last)));
  }
  function add(role, text, sources) {
    var m = el("div", "chat-m " + role);
    text.split("\n").forEach(function (line, i) { if (i) m.appendChild(document.createElement("br")); linkify(m, line.replace(/\*\*/g, "")); });
    if (sources && sources.length) {
      var s = el("div", "chat-src", T.src);
      sources.forEach(function (o, i) { var a = el("a", "", (o.title || "").split(" · ").pop().slice(0, 28) || "link"); a.href = o.url; if (i) s.appendChild(document.createTextNode(" · ")); s.appendChild(a); });
      m.appendChild(s);
    }
    log.appendChild(m); log.scrollTop = log.scrollHeight; return m;
  }
  function ask(q) {
    q = (q || "").trim(); if (!q || busy) return;
    busy = true; chips.hidden = true; add("user", q); inp.value = "";
    hist.push({ role: "user", content: q }); if (hist.length > 6) hist = hist.slice(-6);
    var wait = add("bot wait", T.think);
    fetch(cfg.api, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang: lang, messages: hist }) })
      .then(function (r) { return r.json().catch(function () { return {}; }); })
      .then(function (j) {
        wait.remove();
        var a = j.answer || T.err; add("bot", a, j.sources);
        hist.push({ role: "assistant", content: a.slice(0, 500) });
      })
      .catch(function () { wait.remove(); add("bot", T.err); })
      .then(function () { busy = false; inp.focus(); });
  }
  add("bot", T.hi);
  T.ex.forEach(function (q) { var c = el("button", "", q); c.type = "button"; c.addEventListener("click", function () { ask(q); }); chips.appendChild(c); });
  function toggle(v) { open = v; box.hidden = !v; fab.hidden = v; document.documentElement.classList.toggle("chat-open", v); if (v) setTimeout(function () { inp.focus(); }, 50); else fab.focus(); }
  fab.addEventListener("click", function () { toggle(true); });
  x.addEventListener("click", function () { toggle(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && open) toggle(false); });
  form.addEventListener("submit", function (e) { e.preventDefault(); ask(inp.value); });
  // allow other buttons on the page to open the assistant: <a href="#ask">
  document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest('a[href="#ask"]'); if (a) { e.preventDefault(); toggle(true); } });
  if (location.hash === "#ask") toggle(true);
})();
