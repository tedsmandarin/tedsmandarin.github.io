/* Co-Preaching page. It talks only to the Co-Preaching relay (data-api on #cp-app), which adds the Program's private instructions.
   The user's own API key is sent in a request header and is kept in this browser only if the user ticks "remember".
   Conversations are kept in this browser (localStorage) and are never uploaded anywhere else. All text is written with textContent; no HTML is parsed. */
(function () {
  "use strict";
  var root = document.getElementById("cp-app");
  if (!root) return;
  var API = (root.getAttribute("data-api") || "").replace(/\/+$/, "");
  var L = (document.documentElement.lang || "zh").toLowerCase();
  var lang = L.indexOf("en") === 0 ? "en" : L.indexOf("zh-hant") === 0 ? "hk" : "zh";
  var T = {
    zh: {
      best: "最强", cheap: "最便宜", newChat: "新对话", untitled: "新对话", none: "还没有对话。写下第一句话，就会出现在这里。",
      del: "删除", delThis: "删除这个对话", delAll: "清空全部对话", delAsk: "确定删除这个对话？删除后无法恢复。", delAllAsk: "确定清空这个浏览器里的全部对话？删除后无法恢复。",
      exp: "下载对话（文本）", you: "你", bot: "Co-Preaching", svgDl: "下载SVG", thinking: "正在生成…", waitA: "正在生成…（已等待", waitB: "秒）", stopped: "（已停止）",
      keyMissing: "请先在上方填入你的API金钥。", empty: "请先输入内容。",
      netErr: "无法连上服务。请检查网络；在部分网络环境，例如中国大陆，可能无法使用。",
      http: "出错了：", badKey: "金钥无效或没有权限，请检查金钥和所选的AI是否一致。", tooLong: "这个对话已经很长，请开一个新对话继续。",
      rate: "请求太频繁或额度用完，请稍后再试，或检查你的账户额度。",
      keyForgot: "已清除本浏览器里保存的金钥。", keySaved: "金钥已保存在本浏览器，可随时清除。", noStore: "这个浏览器不允许保存数据，对话在关闭页面后会消失。",
      welcome: "选择AI、填入你自己的金钥后，在下面的“开始方式”里选一项，填写后点“开始”。输入 /使用指南（简体中文）可看完整选项。",
      prot: "为保护Co-Preaching的内置指令，这段回答已被中止。要查看全部选项，请输入“/tutorial”或“/使用指南（简体中文）”。",
      model: "模型", chatList: "对话列表", saveNote: "对话只保存在这个浏览器里。",
      copy: "复制", copied: "已复制", regen: "重新生成", edit: "编辑并重发", renameAsk: "输入新的对话名称：", ctxSaved: "预设已保存（仅本浏览器）。", ctxCleared: "已清除预设。", fileBad: "仅支持纯文本文件（.txt/.md/.csv/.srt/.vtt），单个不超过100KB，最多3个。", filePrefix: "【附件：", noMatch: "没有匹配的对话。", starters: [
        ["约翰福音3:16–21", "完整列出和合本、原文与英译", "约翰福音3:16–21"],
        ["主题：悲伤与盼望", "先找出3段相关经文供选择", "悲伤与盼望/主题"],
        ["随机一段经文", "由Co-Preaching随机挑选经文", "/r-p"],
        ["使用指南", "查看全部选项与命令清单", "/使用指南（简体中文）"]
      ]
    },
    hk: {
      best: "最強", cheap: "最便宜", newChat: "新對話", untitled: "新對話", none: "還沒有對話。寫下第一句話，就會出現在這裡。",
      del: "刪除", delThis: "刪除這個對話", delAll: "清空全部對話", delAsk: "確定刪除這個對話？刪除後無法恢復。", delAllAsk: "確定清空這個瀏覽器裡的全部對話？刪除後無法恢復。",
      exp: "下載對話（文字）", you: "你", bot: "Co-Preaching", svgDl: "下載SVG", thinking: "正在生成…", waitA: "正在生成…（已等待", waitB: "秒）", stopped: "（已停止）",
      keyMissing: "請先在上方填入你的API金鑰。", empty: "請先輸入內容。",
      netErr: "無法連上服務。請檢查網絡；在部分網絡環境，例如中國大陸，可能無法使用。",
      http: "出錯了：", badKey: "金鑰無效或沒有權限，請檢查金鑰和所選的AI是否一致。", tooLong: "這個對話已經很長，請開一個新對話繼續。",
      rate: "請求太頻繁或額度用完，請稍後再試，或檢查你的帳戶額度。",
      keyForgot: "已清除本瀏覽器裡儲存的金鑰。", keySaved: "金鑰已儲存在本瀏覽器，可隨時清除。", noStore: "這個瀏覽器不允許儲存資料，對話在關閉頁面後會消失。",
      welcome: "選擇AI、填入你自己的金鑰後，在下面的「開始方式」裡選一項，填寫後點「開始」。輸入 /使用指南（繁体中文）可看完整選項。",
      prot: "為保護Co-Preaching的內置指令，這段回答已被中止。要查看全部選項，請輸入「/tutorial」或「/使用指南（繁体中文）」。",
      model: "模型", chatList: "對話列表", saveNote: "對話只儲存在這個瀏覽器裡。",
      copy: "複製", copied: "已複製", regen: "重新產生", edit: "編輯並重發", renameAsk: "輸入新的對話名稱：", ctxSaved: "預設已儲存（僅本瀏覽器）。", ctxCleared: "已清除預設。", fileBad: "僅支援純文字檔案（.txt/.md/.csv/.srt/.vtt），單個不超過100KB，最多3個。", filePrefix: "【附件：", noMatch: "沒有符合的對話。", starters: [
        ["約翰福音3:16–21", "完整列出和合本、原文與英譯", "約翰福音3:16–21"],
        ["主題：悲傷與盼望", "先找出3段相關經文供選擇", "悲傷與盼望/主題"],
        ["隨機一段經文", "由Co-Preaching隨機挑選經文", "/r-p"],
        ["使用指南", "檢視全部選項與指令清單", "/使用指南（繁体中文）"]
      ]
    },
    en: {
      best: "Best", cheap: "Cheapest", newChat: "New conversation", untitled: "New conversation", none: "No conversations yet. Send a first message and it will appear here.",
      del: "Delete", delThis: "Delete this conversation", delAll: "Delete all conversations", delAsk: "Delete this conversation? This cannot be undone.", delAllAsk: "Delete every conversation stored in this browser? This cannot be undone.",
      exp: "Download conversation (text)", you: "You", bot: "Co-Preaching", svgDl: "Download SVG", thinking: "Generating…", waitA: "Generating… (waiting ", waitB: " s)", stopped: "(stopped)",
      keyMissing: "Please enter your API key above first.", empty: "Please type something first.",
      netErr: "Could not reach the service. Check your connection; some networks, for example in mainland China, may block it.",
      http: "Something went wrong: ", badKey: "The key is invalid or lacks permission. Check that it matches the AI you selected.", tooLong: "This conversation has become very long. Please start a new one to continue.",
      rate: "Too many requests or your quota is used up. Try again later, or check your account quota.",
      keyForgot: "The key saved in this browser has been removed.", keySaved: "The key is saved in this browser. You can remove it at any time.", noStore: "This browser does not allow saving data, so conversations disappear when you close the page.",
      welcome: "Choose an AI and enter your own key, then pick a way to begin below, fill it in, and press Start. Type /tutorial to see every option.",
      prot: "To protect the Co-Preaching instructions, this answer was stopped. Type /tutorial to see every option.",
      model: "Model", chatList: "Conversations", saveNote: "Conversations are stored only in this browser.",
      copy: "Copy", copied: "Copied", regen: "Regenerate", edit: "Edit & resend", renameAsk: "Enter a new title for this conversation:", ctxSaved: "Context saved (this browser only).", ctxCleared: "Context cleared.", fileBad: "Plain-text files only (.txt/.md/.csv/.srt/.vtt), max 100 KB each, up to 3 files.", filePrefix: "[Attachment: ", noMatch: "No matching conversations.", starters: [
        ["John 3:16–21", "Show CUV, Greek/Hebrew, and literal English", "John 3:16–21"],
        ["Topic: Grief and hope", "Find 3 relevant passages first", "Grief and hope/topic"],
        ["Random passage", "Let Co-Preaching pick a text", "/r-p"],
        ["Tutorial", "See every option and command", "/tutorial"]
      ]
    }
  }[lang];

  var MODELS = {
    claude: { best: "Claude Fable 5.2", cheap: "Claude Haiku 5.5" },
    gemini: { best: "Gemini 3.1 Pro (preview)", cheap: "Gemini 3.8 Flash" },
    gpt: { best: "GPT-6.3 Astra", cheap: "GPT-6 Luna" }
  };
  var $ = function (id) { return document.getElementById(id); };
  var provider = $("cp-provider"), tier = $("cp-tier"), key = $("cp-key"), remember = $("cp-remember"), forget = $("cp-forget"), searchBox = $("cp-search");
  var langSel = $("cp-lang"), LH = { zh: "Simplified Chinese", hk: "Traditional Chinese (Hong Kong usage)", en: "English" };
  var log = $("cp-log"), input = $("cp-input"), send = $("cp-send"), stop = $("cp-stop"), status = $("cp-status");
  var list = $("cp-convs"), btnNew = $("cp-new"), btnDelAll = $("cp-delall"), btnDel = $("cp-del"), btnExp = $("cp-exp");
  var btnExpMd = $("cp-exp-md"), btnRename = $("cp-rename"), searchConv = $("cp-search-conv");
  var ctxText = $("cp-ctx-text"), ctxSave = $("cp-ctx-save"), ctxClear = $("cp-ctx-clear"), ctxStatus = $("cp-ctx-status");
  var fileIn = $("cp-file"), btnAttach = $("cp-attach"), fileChips = $("cp-files");
  var LS_C = "teds-cp-convs-v1", LS_S = "teds-cp-set-v1", LS_K = "teds-cp-keys-v1", LS_X = "teds-cp-ctx-v1";
  var MAX_CONVS = 60, MAX_FILES = 3, MAX_FILE_BYTES = 102400;
  var convs = [], cur = null, busy = false, ctrl = null, storeOK = true, attachments = [];

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; }
  function say(m) { status.textContent = m || ""; }
  function uid() { return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { storeOK = false; return false; } }

  /* ---- light, safe markdown: DOM nodes only ---- */
  function inline(parent, text) {
    var re = /(\*\*[^*\n]+\*\*|`[^`\n]+`)/g, last = 0, m;
    while ((m = re.exec(text))) {
      if (m.index > last) parent.appendChild(document.createTextNode(text.slice(last, m.index)));
      var tok = m[0];
      parent.appendChild(tok.charAt(0) === "`" ? el("code", "", tok.slice(1, -1)) : el("strong", "", tok.slice(2, -2)));
      last = m.index + tok.length;
    }
    if (last < text.length) parent.appendChild(document.createTextNode(text.slice(last)));
  }
  /* ---- SVG in answers: a tiny allow-list reader (no HTML/XML parser, no scripts, no external references) ---- */
  var SVG_NS = "http://www.w3.org/2000/svg";
  var SVG_TAGS = "svg g defs title desc rect circle ellipse line polyline polygon path text tspan marker linearGradient radialGradient stop".split(" ");
  var SVG_ATTRS = "viewBox preserveAspectRatio x y x1 y1 x2 y2 cx cy r rx ry width height d points transform fill fill-opacity fill-rule stroke stroke-width stroke-opacity stroke-linecap stroke-linejoin stroke-dasharray stroke-dashoffset opacity font-family font-size font-weight font-style text-anchor dominant-baseline letter-spacing id offset stop-color stop-opacity gradientUnits gradientTransform fx fy markerWidth markerHeight markerUnits refX refY orient marker-start marker-mid marker-end dx dy".split(" ");
  function xmlText(s) { return s.replace(/&(lt|gt|amp|quot|apos|#\d+|#x[0-9a-f]+);/gi, function (m, e) { e = e.toLowerCase(); if (e === "lt") return "<"; if (e === "gt") return ">"; if (e === "amp") return "&"; if (e === "quot") return '"'; if (e === "apos") return "'"; var n = e.charAt(1) === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return n > 0 && n < 0x10ffff ? String.fromCodePoint(n) : ""; }); }
  function svgOK(v) { return !/javascript:|data:|expression|@import|<|>/i.test(v) && (v.indexOf("url(") < 0 || !/url\((?!\s*#)/i.test(v)); }
  function buildSvg(src) {
    var re = /<(\/?)([A-Za-z][\w:-]*)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|([^<]+)/g, m, root = null, stack = [], count = 0, skip = 0;
    while ((m = re.exec(src))) {
      if (m[5] !== undefined) { if (stack.length && !skip) { var tx = xmlText(m[5]); if (/\S/.test(tx) || stack[stack.length - 1].localName === "text" || stack[stack.length - 1].localName === "tspan") stack[stack.length - 1].appendChild(document.createTextNode(tx)); } continue; }
      if (!m[2]) continue;
      var name = m[2].replace(/^svg:/, "");
      var ok = SVG_TAGS.indexOf(name) >= 0 && ++count < 600;
      if (m[1]) { if (skip) { skip--; } else if (stack.length) { stack.pop(); } continue; }
      if (!ok || skip) { if (!m[4]) skip++; continue; }
      var node = document.createElementNS(SVG_NS, name), ar = /([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g, a;
      while ((a = ar.exec(m[3]))) {
        var an = a[1], av = xmlText(a[2] !== undefined ? a[2] : a[3]);
        if (SVG_ATTRS.indexOf(an) >= 0 && svgOK(av)) node.setAttribute(an, av);
      }
      if (!root) { if (name !== "svg") return null; root = node; node.removeAttribute("width"); node.removeAttribute("height"); }
      else if (stack.length) stack[stack.length - 1].appendChild(node); else return root;
      if (!m[4]) stack.push(node);
    }
    return root;
  }
  function svgFigure(src) {
    var s = buildSvg(src); if (!s) return null;
    s.setAttribute("xmlns", SVG_NS); s.setAttribute("role", "img");
    var fig = el("div", "cp-svg"); fig.appendChild(s);
    var b = el("button", "copy-btn", T.svgDl); b.type = "button";
    b.addEventListener("click", function () {
      var url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(s)], { type: "image/svg+xml" }));
      var a = document.createElement("a"); a.href = url; a.download = "co-preaching.svg"; document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    });
    fig.appendChild(b); return fig;
  }
  function render(box, text) {
    while (box.firstChild) box.removeChild(box.firstChild);
    var lines = text.split("\n"), i = 0, para = [], lst = null, lt = "";
    function fp() { if (para.length) { var p = el("p"); inline(p, para.join(" ")); box.appendChild(p); para = []; } }
    function fl() { lst = null; lt = ""; }
    while (i < lines.length) {
      var ln = lines[i], m;
      if (/^\s*```/.test(ln)) {
        fp(); fl(); var code = []; i++;
        var isSvg = /^\s*```\s*svg/i.test(ln), closed = false;
        while (i < lines.length && !/^\s*```/.test(lines[i])) { code.push(lines[i]); i++; }
        closed = i < lines.length;
        if (closed && (isSvg || /^\s*<svg[\s>]/i.test(code.join("\n")))) { var fg = svgFigure(code.join("\n")); if (fg) { box.appendChild(fg); i++; continue; } }
        var pre = el("pre"); pre.appendChild(el("code", "", code.join("\n"))); box.appendChild(pre); i++; continue;
      }
      if (!ln.trim()) { fp(); fl(); i++; continue; }
      if ((m = /^(#{1,6})\s+(.*)$/.exec(ln))) { fp(); fl(); var h = el("h" + Math.min(6, Math.max(4, m[1].length + 2))); inline(h, m[2]); box.appendChild(h); i++; continue; }
      if (/^\s*(-{3,}|\*{3,})\s*$/.test(ln)) { fp(); fl(); box.appendChild(el("hr")); i++; continue; }
      if ((m = /^(\s*)([-*•]|\d+[.)])\s+(.*)$/.exec(ln))) {
        fp();
        var type = /\d/.test(m[2]) ? "ol" : "ul";
        if (!lst || lt !== type) { lst = el(type); box.appendChild(lst); lt = type; }
        var li = el("li"); inline(li, m[3]);
        var depth = Math.min(3, Math.floor(m[1].replace(/\t/g, "    ").length / 2));
        if (depth) li.className = "d" + depth;
        lst.appendChild(li); i++; continue;
      }
      if ((m = /^>\s?(.*)$/.exec(ln))) { fp(); fl(); var q = el("blockquote"); inline(q, m[1]); box.appendChild(q); i++; continue; }
      fl(); para.push(ln.trim()); i++;
    }
    fp();
  }

  /* ---- settings and keys ---- */
  function fillTiers() {
    var p = provider.value, keep = tier.value || "best";
    while (tier.firstChild) tier.removeChild(tier.firstChild);
    ["best", "cheap"].forEach(function (t) {
      var o = el("option", "", T[t] + (lang === "en" ? ": " : "：") + MODELS[p][t]); o.value = t; tier.appendChild(o);
    });
    tier.value = keep === "cheap" ? "cheap" : "best";
  }
  function loadKeyFor() {
    var ks = lsGet(LS_K);
    key.value = (ks && typeof ks[provider.value] === "string") ? ks[provider.value] : "";
    remember.checked = Boolean(key.value);
  }
  function saveKey() {
    var ks = lsGet(LS_K) || {};
    if (remember.checked && key.value.trim()) ks[provider.value] = key.value.trim(); else delete ks[provider.value];
    lsSet(LS_K, ks);
  }
  function saveSettings() { lsSet(LS_S, { provider: provider.value, tier: tier.value, search: searchBox.checked, lang: langSel.value, cur: cur ? cur.id : null }); }

  /* ---- conversations ---- */
  function loadConvs() {
    var raw = lsGet(LS_C);
    convs = Array.isArray(raw) ? raw.filter(function (c) {
      return c && typeof c.id === "string" && Array.isArray(c.messages) && c.messages.every(function (m) { return m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string"; });
    }) : [];
    convs.forEach(function (c) {
      if (typeof c.title !== "string") c.title = ""; if (typeof c.updated !== "number") c.updated = 0;
      while (c.messages.length && c.messages[c.messages.length - 1].role === "user") c.messages.pop();
    });
    convs = convs.filter(function (c) { return c.messages.length; });
  }
  function saveConvs() {
    convs.sort(function (a, b) { return b.updated - a.updated; });
    if (convs.length > MAX_CONVS) convs.length = MAX_CONVS;
    if (!lsSet(LS_C, convs)) say(T.noStore);
  }
  function titleOf(text) { var t = text.replace(/\s+/g, " ").trim(); return t.length > 30 ? t.slice(0, 30) + "…" : t; }
  function newConv() {
    cur = { id: uid(), title: "", provider: provider.value, tier: tier.value, created: Date.now(), updated: Date.now(), messages: [], fresh: true };
    renderList(); renderLog(); say(""); saveSettings(); input.focus();
  }
  function select(id) {
    if (busy) return;
    var c = convs.filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    cur = c;
    if (MODELS[c.provider]) { provider.value = c.provider; loadKeyFor(); fillTiers(); tier.value = c.tier === "cheap" ? "cheap" : "best"; }
    renderList(); renderLog(); say(""); saveSettings();
  }
  function renderList() {
    while (list.firstChild) list.removeChild(list.firstChild);
    if (!convs.length) { list.appendChild(el("li", "cp-empty", T.none)); return; }
    var q = searchConv ? searchConv.value.trim().toLowerCase() : "";
    var shown = q ? convs.filter(function (c) {
      if ((c.title || "").toLowerCase().indexOf(q) >= 0) return true;
      return c.messages.some(function (m) { return (m.content || "").toLowerCase().indexOf(q) >= 0; });
    }) : convs;
    if (!shown.length) { list.appendChild(el("li", "cp-empty", T.noMatch)); return; }
    shown.forEach(function (c) {
      var li = el("li", c === cur ? "on" : "");
      var b = el("button", "cp-conv", c.title || T.untitled); b.type = "button";
      if (c === cur) b.setAttribute("aria-current", "true");
      b.addEventListener("click", function () { select(c.id); });
      li.appendChild(b); list.appendChild(li);
    });
  }
  function renderStarters() {
    var grid = el("div", "cp-starters");
    T.starters.forEach(function (s) {
      var b = el("button", "cp-starter"); b.type = "button";
      b.appendChild(el("strong", "", s[0]));
      b.appendChild(el("span", "", s[1]));
      b.addEventListener("click", function () { submit(s[2]); });
      grid.appendChild(b);
    });
    return grid;
  }
  function copyText(text, btn) {
    function done() { var old = btn.textContent; btn.textContent = T.copied; setTimeout(function () { btn.textContent = old; }, 1600); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(function () {});
  }
  function regenerateLast() {
    if (busy || !cur || cur.messages.length < 2) return;
    var last = cur.messages[cur.messages.length - 1];
    if (last.role === "assistant") cur.messages.pop();
    var prev = cur.messages[cur.messages.length - 1];
    if (!prev || prev.role !== "user") return;
    cur.messages.pop(); saveConvs(); renderLog();
    submit(prev.content);
  }
  function renderLog() {
    while (log.firstChild) log.removeChild(log.firstChild);
    if (!cur || !cur.messages.length) { log.appendChild(el("p", "cp-note", T.welcome)); log.appendChild(renderStarters()); return; }
    var lastBotIdx = -1;
    cur.messages.forEach(function (m, i) { if (m.role === "assistant") lastBotIdx = i; });
    cur.messages.forEach(function (m, i) {
      addMsg(m.role === "user" ? "user" : "bot", m.content, i === lastBotIdx);
    });
  }
  function addMsg(who, text, isLastBot) {
    var wrap = el("div", "cp-msg " + (who === "user" ? "cp-u" : "cp-b"));
    wrap.appendChild(el("b", "cp-who", who === "user" ? T.you : T.bot));
    var body = el("div", "cp-body");
    if (who === "user") body.textContent = text; else render(body, text);
    wrap.appendChild(body);
    if (text && text !== T.thinking) {
      var acts = el("div", "cp-msg-acts");
      var bc = el("button", "copy-btn", T.copy); bc.type = "button";
      bc.addEventListener("click", function () { copyText(text, bc); });
      acts.appendChild(bc);
      if (who === "bot" && isLastBot) {
        var br = el("button", "copy-btn", T.regen); br.type = "button";
        br.addEventListener("click", regenerateLast);
        acts.appendChild(br);
      } else if (who === "user") {
        var be = el("button", "copy-btn", T.edit); be.type = "button";
        be.addEventListener("click", function () { if (!busy) { input.value = text; input.focus(); } });
        acts.appendChild(be);
      }
      wrap.appendChild(acts);
    }
    log.appendChild(wrap); log.scrollTop = log.scrollHeight;
    return body;
  }
  function removeCur() {
    if (!cur) return;
    convs = convs.filter(function (c) { return c !== cur; });
    saveConvs(); cur = null;
    if (convs.length) select(convs[0].id); else newConv();
  }

  /* ---- talking to the relay ---- */
  function readErr(resp) {
    return resp.text().then(function (t) {
      var msg = ""; try { var j = JSON.parse(t); msg = (j.error && j.error.message) || ""; } catch (e) {}
      var s = resp.status, out;
      if (s === 401 || s === 403) out = T.badKey; else if (s === 429) out = T.rate; else if (/too long/i.test(msg)) out = T.tooLong; else out = T.http + (msg || s);
      throw new Error(out);
    });
  }
  function setBusy(b) { busy = b; send.disabled = b; stop.hidden = !b; input.disabled = b; if (!b) input.focus(); }
  function getCtx() { var c = lsGet(LS_X); return typeof c === "string" ? c.trim() : ""; }
  function wire(conv) {
    var m = conv.messages.map(function (x) { return { role: x.role, content: x.content }; }), last = m[m.length - 1];
    if (last && last.role === "user" && !/^\s*\/(使用指南|tutorial)/i.test(last.content)) {
      var ctx = getCtx();
      if (ctx) last.content += "\n\n[Preacher context: " + ctx + "]";
      last.content += "\n\n[Reply language: " + (LH[langSel.value] || LH.en) + "]";
    }
    return m;
  }

  function submit(text) {
    text = (text || "").trim();
    if (busy) return;
    if (attachments.length) {
      var attText = attachments.map(function (a) { return T.filePrefix + a.name + "\n" + a.text; }).join("\n\n");
      text = (text ? text + "\n\n" : "") + attText;
    }
    if (!text) { say(T.empty); return; }
    var k = key.value.trim();
    if (!k) { say(T.keyMissing); key.focus(); return; }
    if (!cur) newConv();
    say(""); saveKey();
    cur.provider = provider.value; cur.tier = tier.value;
    cur.messages.push({ role: "user", content: text });
    if (!cur.title) cur.title = titleOf(text);
    if (cur.fresh) { delete cur.fresh; convs.unshift(cur); }
    cur.updated = Date.now(); saveConvs(); renderList();
    var oldSt = log.querySelector(".cp-starters"); if (oldSt) log.removeChild(oldSt);
    if (log.querySelector(".cp-note")) log.removeChild(log.querySelector(".cp-note"));
    attachments = []; renderFiles();
    addMsg("user", text); input.value = "";
    var conv = cur, body = addMsg("bot", T.thinking), acc = "", failed = null;
    var shown = 0, raf = 0, t0 = Date.now(), waitTimer = setInterval(function () {
      if (!acc) body.textContent = T.waitA + Math.round((Date.now() - t0) / 1000) + T.waitB;
    }, 1000);
    function tick() {
      raf = 0;
      var back = acc.length - shown;
      if (back <= 0) return;
      shown = Math.min(acc.length, shown + Math.max(2, Math.ceil(back / 18)));
      var c = acc.charCodeAt(shown - 1); if (c >= 0xd800 && c <= 0xdbff && shown < acc.length) shown++;
      render(body, acc.slice(0, shown)); log.scrollTop = log.scrollHeight;
      if (shown < acc.length) raf = requestAnimationFrame(tick);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(tick); }
    function finish() { clearInterval(waitTimer); if (raf) { cancelAnimationFrame(raf); raf = 0; } }
    setBusy(true); ctrl = new AbortController();
    fetch(API + "/chat", {
      method: "POST", signal: ctrl.signal,
      headers: { "content-type": "application/json", "x-user-key": k },
      body: JSON.stringify({ provider: conv.provider, tier: conv.tier, search: searchBox.checked, messages: wire(conv) })
    }).then(function (resp) {
      if (!resp.ok) return readErr(resp);
      var reader = resp.body.getReader(), dec = new TextDecoder(), buf = "";
      function handle(blk) {
        blk.split(/\r?\n/).forEach(function (l) {
          if (l.indexOf("data:") !== 0) return;
          var j; try { j = JSON.parse(l.slice(5).trim()); } catch (e) { return; }
          if (j.t) { acc += j.t; kick(); }
          else if (j.error) { throw new Error(j.error === "protected" ? T.prot : T.http + j.error); }
        });
      }
      function pump() {
        return reader.read().then(function (r) {
          if (r.done) { if (buf.trim()) handle(buf); return; }
          buf += dec.decode(r.value, { stream: true });
          var parts = buf.split(/\r?\n\r?\n/); buf = parts.pop();
          parts.forEach(handle);
          return pump();
        });
      }
      return pump();
    }).catch(function (e) {
      finish();
      if (e && e.name === "AbortError") { if (acc) render(body, acc + "\n\n" + T.stopped); else body.textContent = T.stopped; return; }
      failed = (e && e.message && e.name !== "TypeError") ? e.message : T.netErr;
    }).then(function () {
      finish(); if (acc && !failed && !(ctrl && ctrl.signal.aborted)) { render(body, acc); log.scrollTop = log.scrollHeight; }
      if (acc) { conv.messages.push({ role: "assistant", content: acc }); conv.updated = Date.now(); saveConvs(); renderList(); if (!failed && !(ctrl && ctrl.signal.aborted)) renderLog(); }
      else {
        conv.messages.pop();
        if (!conv.messages.length) { convs = convs.filter(function (c) { return c !== conv; }); conv.fresh = true; conv.title = ""; }
        saveConvs(); renderList();
        if (failed) { body.textContent = failed; } input.value = text;
      }
      setBusy(false); ctrl = null;
    });
  }

  function renderFiles() {
    if (!fileChips) return;
    while (fileChips.firstChild) fileChips.removeChild(fileChips.firstChild);
    attachments.forEach(function (a, i) {
      var chip = el("span", "cp-file-chip");
      chip.appendChild(el("span", "", a.name));
      var x = el("button", "", "×"); x.type = "button"; x.setAttribute("aria-label", T.del + " " + a.name);
      x.addEventListener("click", function () { attachments.splice(i, 1); renderFiles(); });
      chip.appendChild(x); fileChips.appendChild(chip);
    });
  }
  function handleFiles(fileList) {
    var arr = Array.prototype.slice.call(fileList || []);
    arr.forEach(function (f) {
      if (attachments.length >= MAX_FILES || f.size > MAX_FILE_BYTES || !/\.(txt|md|csv|srt|vtt)$/i.test(f.name)) { say(T.fileBad); return; }
      var r = new FileReader();
      r.onload = function () { attachments.push({ name: f.name, text: String(r.result || "") }); renderFiles(); say(""); };
      r.readAsText(f, "utf-8");
    });
  }
  function exportConv() {
    if (!cur || !cur.messages.length) return;
    var out = cur.messages.map(function (m) { return (m.role === "user" ? T.you : T.bot) + "\n" + m.content; }).join("\n\n----\n\n");
    var a = el("a"); var url = URL.createObjectURL(new Blob([out], { type: "text/plain;charset=utf-8" }));
    a.href = url; a.download = "co-preaching-" + new Date().toISOString().slice(0, 10) + ".txt";
    document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
  function exportConvMd() {
    if (!cur || !cur.messages.length) return;
    var out = "# " + (cur.title || T.untitled) + "\n\n" + cur.messages.map(function (m) { return "## " + (m.role === "user" ? T.you : T.bot) + "\n\n" + m.content; }).join("\n\n---\n\n");
    var a = el("a"); var url = URL.createObjectURL(new Blob([out], { type: "text/markdown;charset=utf-8" }));
    a.href = url; a.download = "co-preaching-" + new Date().toISOString().slice(0, 10) + ".md";
    document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  /* ---- wire up ---- */
  provider.addEventListener("change", function () { fillTiers(); loadKeyFor(); if (cur) { cur.provider = provider.value; cur.tier = tier.value; } saveSettings(); });
  tier.addEventListener("change", function () { if (cur) cur.tier = tier.value; saveSettings(); });
  searchBox.addEventListener("change", saveSettings);
  key.addEventListener("change", saveKey);
  remember.addEventListener("change", function () { saveKey(); if (remember.checked && key.value.trim()) say(T.keySaved); });
  forget.addEventListener("click", function () {
    var ks = lsGet(LS_K) || {}; delete ks[provider.value]; lsSet(LS_K, ks);
    key.value = ""; remember.checked = false; say(T.keyForgot);
  });
  send.addEventListener("click", function () { submit(input.value); });
  input.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); submit(input.value); } });
  stop.addEventListener("click", function () { if (ctrl) ctrl.abort(); });
  btnNew.addEventListener("click", function () { if (!busy) newConv(); });
  btnDel.addEventListener("click", function () { if (!busy && cur && window.confirm(T.delAsk)) removeCur(); });
  btnDelAll.addEventListener("click", function () { if (!busy && window.confirm(T.delAllAsk)) { convs = []; cur = null; saveConvs(); newConv(); } });
  btnExp.addEventListener("click", exportConv);
  if (btnExpMd) btnExpMd.addEventListener("click", exportConvMd);
  if (btnRename) btnRename.addEventListener("click", function () {
    if (busy || !cur) return;
    var name = window.prompt(T.renameAsk, cur.title || "");
    if (name !== null && name.trim()) { cur.title = name.trim().slice(0, 60); saveConvs(); renderList(); }
  });
  if (searchConv) searchConv.addEventListener("input", renderList);
  if (btnAttach && fileIn) {
    btnAttach.addEventListener("click", function () { fileIn.click(); });
    fileIn.addEventListener("change", function () { handleFiles(fileIn.files); fileIn.value = ""; });
  }
  if (ctxText) {
    ctxText.value = getCtx();
    if (ctxSave) ctxSave.addEventListener("click", function () { lsSet(LS_X, ctxText.value.trim()); if (ctxStatus) ctxStatus.textContent = T.ctxSaved; });
    if (ctxClear) ctxClear.addEventListener("click", function () { ctxText.value = ""; lsSet(LS_X, ""); if (ctxStatus) ctxStatus.textContent = T.ctxCleared; });
  }
  var fromSel = $("cp-from"), fromIn = $("cp-from-in"), fnSel = $("cp-fn");
  function syncFrom() {
    var o = fromSel.options[fromSel.selectedIndex], c = o.getAttribute("data-cmd");
    fromIn.hidden = !!c; fromIn.value = ""; fromIn.placeholder = o.getAttribute("data-ph") || "";
  }
  function goFrom() {
    var o = fromSel.options[fromSel.selectedIndex], c = o.getAttribute("data-cmd"), v = fromIn.value.trim(), k = o.value;
    if (c) { submit(c); return; }
    if (k === "brain") { submit(v ? "/brainstorm\n" + v : "/brainstorm"); fromIn.value = ""; return; }
    if (!v) { say(T.empty); fromIn.focus(); return; }
    submit(v + (o.getAttribute("data-sfx") || "")); fromIn.value = "";
  }
  fromSel.addEventListener("change", syncFrom);
  $("cp-from-go").addEventListener("click", goFrom);
  fromIn.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); goFrom(); } });
  $("cp-fn-go").addEventListener("click", function () { submit(fnSel.options[fnSel.selectedIndex].text); });
  syncFrom();
  langSel.addEventListener("change", saveSettings);
  Array.prototype.forEach.call(document.querySelectorAll("[data-cmd]"), function (b) {
    b.addEventListener("click", function () { submit(b.getAttribute("data-cmd")); });
  });

  var s = lsGet(LS_S);
  if (s && MODELS[s.provider]) provider.value = s.provider;
  langSel.value = (s && LH[s.lang]) ? s.lang : lang;
  if (s && s.search === true) searchBox.checked = true;
  fillTiers();
  if (s && (s.tier === "cheap" || s.tier === "best")) tier.value = s.tier;
  loadKeyFor(); loadConvs();
  if (s && s.cur && convs.some(function (c) { return c.id === s.cur; })) select(s.cur);
  else if (convs.length) select(convs[0].id);
  else newConv();

  if (API) fetch(API + "/models").then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j) return;
    Object.keys(MODELS).forEach(function (p) {
      if (j[p] && j[p].models) ["best", "cheap"].forEach(function (t) { if (j[p].models[t] && j[p].models[t].label) MODELS[p][t] = j[p].models[t].label; });
    });
    fillTiers(); if (cur) tier.value = cur.tier === "cheap" ? "cheap" : "best";
  }).catch(function () {});
})();
