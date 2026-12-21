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
      del: "删除", delThis: "删除这个对话", delAll: "清空全部对话", delAsk: "确定删除这个对话？它会先放进回收站，30天后自动永久删除。", delAllAsk: "确定把这个浏览器里的全部对话移入回收站？30天后会自动永久删除。",
      exp: "下载对话（文本）", you: "你", bot: "Co-Preaching", svgDl: "下载SVG", thinking: "正在生成…", waitA: "正在生成…（已等待", waitB: "秒）", stopped: "（已停止）",
      keyMissing: "请先在上方填入你的API金钥。", empty: "请先输入内容。",
      netErr: "无法连上服务。请检查网络；在部分网络环境，例如中国大陆，可能无法使用。",
      http: "出错了：", badKey: "金钥无效或没有权限，请检查金钥和所选的AI是否一致。", tooLong: "这个对话已经很长，请开一个新对话继续。",
      rate: "请求太频繁或额度用完，请稍后再试，或检查你的账户额度。",
      keyForgot: "已清除本浏览器里保存的金钥。", keySaved: "金钥已保存在本浏览器，可随时清除。", noStore: "这个浏览器不允许保存数据，对话在关闭页面后会消失。",
      welcome: "选择AI、填入你自己的金钥后，在下面的“开始方式”里选一项，填写后点“开始”。输入 /使用指南（简体中文）可看完整选项。",
      prot: "为保护Co-Preaching的内置指令，这段回答已被中止。要查看全部选项，请输入“/tutorial”或“/使用指南（简体中文）”。",
      model: "模型", chatList: "对话列表", saveNote: "对话只保存在这个浏览器里。",
      copy: "复制", copied: "已复制", regen: "重新生成", edit: "编辑并重发", renameAsk: "输入新的对话名称：", ctxSaved: "预设已保存（仅本浏览器）。", ctxCleared: "已清除预设。", fileBad: "仅支持纯文本文件（.txt/.md/.csv/.srt/.vtt），单个不超过100KB，最多10个。", filePrefix: "【附件：", noMatch: "没有匹配的对话。", starters: [
        ["约翰福音3:16–21", "完整列出和合本、原文与英译", "约翰福音3:16–21"],
        ["主题：悲伤与盼望", "先找出3段相关经文供选择", "悲伤与盼望/主题"],
        ["随机一段经文", "由Co-Preaching随机挑选经文", "/r-p"],
        ["使用指南", "查看全部选项与命令清单", "/使用指南（简体中文）"]
      ]
    },
    hk: {
      best: "最強", cheap: "最便宜", newChat: "新對話", untitled: "新對話", none: "還沒有對話。寫下第一句話，就會出現在這裡。",
      del: "刪除", delThis: "刪除這個對話", delAll: "清空全部對話", delAsk: "確定刪除這個對話？它會先放進回收桶，30天後自動永久刪除。", delAllAsk: "確定把這個瀏覽器裡的全部對話移入回收桶？30天後會自動永久刪除。",
      exp: "下載對話（文字）", you: "你", bot: "Co-Preaching", svgDl: "下載SVG", thinking: "正在生成…", waitA: "正在生成…（已等待", waitB: "秒）", stopped: "（已停止）",
      keyMissing: "請先在上方填入你的API金鑰。", empty: "請先輸入內容。",
      netErr: "無法連上服務。請檢查網絡；在部分網絡環境，例如中國大陸，可能無法使用。",
      http: "出錯了：", badKey: "金鑰無效或沒有權限，請檢查金鑰和所選的AI是否一致。", tooLong: "這個對話已經很長，請開一個新對話繼續。",
      rate: "請求太頻繁或額度用完，請稍後再試，或檢查你的帳戶額度。",
      keyForgot: "已清除本瀏覽器裡儲存的金鑰。", keySaved: "金鑰已儲存在本瀏覽器，可隨時清除。", noStore: "這個瀏覽器不允許儲存資料，對話在關閉頁面後會消失。",
      welcome: "選擇AI、填入你自己的金鑰後，在下面的「開始方式」裡選一項，填寫後點「開始」。輸入 /使用指南（繁体中文）可看完整選項。",
      prot: "為保護Co-Preaching的內置指令，這段回答已被中止。要查看全部選項，請輸入「/tutorial」或「/使用指南（繁体中文）」。",
      model: "模型", chatList: "對話列表", saveNote: "對話只儲存在這個瀏覽器裡。",
      copy: "複製", copied: "已複製", regen: "重新產生", edit: "編輯並重發", renameAsk: "輸入新的對話名稱：", ctxSaved: "預設已儲存（僅本瀏覽器）。", ctxCleared: "已清除預設。", fileBad: "僅支援純文字檔案（.txt/.md/.csv/.srt/.vtt），單個不超過100KB，最多10個。", filePrefix: "【附件：", noMatch: "沒有符合的對話。", starters: [
        ["約翰福音3:16–21", "完整列出和合本、原文與英譯", "約翰福音3:16–21"],
        ["主題：悲傷與盼望", "先找出3段相關經文供選擇", "悲傷與盼望/主題"],
        ["隨機一段經文", "由Co-Preaching隨機挑選經文", "/r-p"],
        ["使用指南", "檢視全部選項與指令清單", "/使用指南（繁体中文）"]
      ]
    },
    en: {
      best: "Best", cheap: "Cheapest", newChat: "New conversation", untitled: "New conversation", none: "No conversations yet. Send a first message and it will appear here.",
      del: "Delete", delThis: "Delete this conversation", delAll: "Delete all conversations", delAsk: "Delete this conversation? It goes to the trash first and is deleted for good after 30 days.", delAllAsk: "Move every conversation in this browser to the trash? They are deleted for good after 30 days.",
      exp: "Download conversation (text)", you: "You", bot: "Co-Preaching", svgDl: "Download SVG", thinking: "Generating…", waitA: "Generating… (waiting ", waitB: " s)", stopped: "(stopped)",
      keyMissing: "Please enter your API key above first.", empty: "Please type something first.",
      netErr: "Could not reach the service. Check your connection; some networks, for example in mainland China, may block it.",
      http: "Something went wrong: ", badKey: "The key is invalid or lacks permission. Check that it matches the AI you selected.", tooLong: "This conversation has become very long. Please start a new one to continue.",
      rate: "Too many requests or your quota is used up. Try again later, or check your account quota.",
      keyForgot: "The key saved in this browser has been removed.", keySaved: "The key is saved in this browser. You can remove it at any time.", noStore: "This browser does not allow saving data, so conversations disappear when you close the page.",
      welcome: "Choose an AI and enter your own key, then pick a way to begin below, fill it in, and press Start. Type /tutorial to see every option.",
      prot: "To protect the Co-Preaching instructions, this answer was stopped. Type /tutorial to see every option.",
      model: "Model", chatList: "Conversations", saveNote: "Conversations are stored only in this browser.",
      copy: "Copy", copied: "Copied", regen: "Regenerate", edit: "Edit & resend", renameAsk: "Enter a new title for this conversation:", ctxSaved: "Context saved (this browser only).", ctxCleared: "Context cleared.", fileBad: "Plain-text files only (.txt/.md/.csv/.srt/.vtt), max 100 KB each, up to 10 files.", filePrefix: "[Attachment: ", noMatch: "No matching conversations.", starters: [
        ["John 3:16–21", "Show CUV, Greek/Hebrew, and literal English", "John 3:16–21"],
        ["Topic: Grief and hope", "Find 3 relevant passages first", "Grief and hope/topic"],
        ["Random passage", "Let Co-Preaching pick a text", "/r-p"],
        ["Tutorial", "See every option and command", "/tutorial"]
      ]
    }
  }[lang];
  var X = {
    zh: { mic: "语音输入", micStop: "停止录音", micErr: "无法使用麦克风。请在浏览器里允许麦克风，或改用键盘输入。", speak: "朗读", speakStop: "停止朗读", share: "分享", word: "下载Word", up: "有帮助", down: "没帮助", upDone: "已标记：有帮助", downDone: "已标记：没帮助", fileBad2: "文件不符合要求：支持.txt/.md/.csv/.srt/.vtt/.docx（文字，单个不超过100KB，docx不超过3MB）和PDF／图片（单个不超过15MB，合计不超过30MB）；最多10个。", fileNoRelay: "PDF和图片需要中转服务更新后才能使用，请稍后再试，或先用.txt／.docx。", fileBig: "这个文件的文字太多，请拆成几份再上传。", fileOnly: "请阅读所附文件。", docBad: "无法读取这个.docx文件。", searching: "正在联网搜索", binBtn: "回收站", binTitle: "回收站", binEmpty: "回收站是空的。删除的对话会在这里保留30天。", binRestore: "恢复", binPurge: "永久删除", binEmptyAll: "清空回收站", binLeft: "天后自动删除", binAsk: "永久删除后无法恢复，确定吗？", binRestored: "已恢复对话。", imgBtn: "搜索图片", imgTitle: "搜索图片（Wikimedia Commons）", imgPh: "英文关键词效果最好，例如Sea of Galilee", imgGo: "搜索", imgBusy: "搜索中…", imgNone: "没有找到合适的图片。", imgErr: "图片库现在比较忙，请过一会儿再试。", imgNote: "图片来自Wikimedia Commons，授权各不相同。使用前请看授权和作者，并按要求署名。", imgCopy: "复制署名", imgOpen: "查看来源页", imgBy: "作者：", imgLic: "授权：", imgUnk: "未注明", libOpen: "我的资料库", libEmpty: "资料库还是空的。先上传一份讲章或笔记，点文件旁边的“存入资料库”。", libAdd: "存入资料库", libUse: "带上", libDel: "删除", libSaved: "已存入资料库。", libFull: "资料库已满（最多20份，合计不超过40万字），请先删除一些。", libNote: "资料只保存在这个浏览器里，只收文字类文件。带上的内容会随提问发给你选的AI，按字数消耗额度。", libChars: "字", libClose: "关闭", canvasOpen: "在编辑区打开", canvasTitle: "编辑区", canvasSave: "保存到对话", canvasClose: "关闭", canvasMd: "下载（.md）", canvasSaved: "已保存到对话，之后的提问会以修改后的版本为准。", canvasChars: "字", searchFail: "联网搜索没有成功，这段回答可能不是最新的。", sources: "来源", addFiles: "添加文件或图片", addDir: "添加文件夹", attachLbl: "附件", claLimit: "用Claude时，PDF和图片合计不能超过22MB，单张图片不能超过7MB。请减少文件，或换用Gemini或GPT（合计30MB）。" },
    hk: { mic: "語音輸入", micStop: "停止錄音", micErr: "無法使用麥克風。請在瀏覽器裡允許麥克風，或改用鍵盤輸入。", speak: "朗讀", speakStop: "停止朗讀", share: "分享", word: "下載Word", up: "有幫助", down: "沒幫助", upDone: "已標記：有幫助", downDone: "已標記：沒幫助", fileBad2: "檔案不符合要求：支援.txt/.md/.csv/.srt/.vtt/.docx（文字，單個不超過100KB，docx不超過3MB）和PDF／圖片（單個不超過15MB，合計不超過30MB）；最多10個。", fileNoRelay: "PDF和圖片需要中轉服務更新後才能使用，請稍後再試，或先用.txt／.docx。", fileBig: "這個檔案的文字太多，請拆成幾份再上傳。", fileOnly: "請閱讀所附檔案。", docBad: "無法讀取這個.docx檔案。", searching: "正在聯網搜尋", binBtn: "回收桶", binTitle: "回收桶", binEmpty: "回收桶是空的。刪除的對話會在這裡保留30天。", binRestore: "恢復", binPurge: "永久刪除", binEmptyAll: "清空回收桶", binLeft: "天後自動刪除", binAsk: "永久刪除後無法恢復，確定嗎？", binRestored: "已恢復對話。", imgBtn: "搜尋圖片", imgTitle: "搜尋圖片（Wikimedia Commons）", imgPh: "英文關鍵詞效果最好，例如Sea of Galilee", imgGo: "搜尋", imgBusy: "搜尋中…", imgNone: "沒有找到合適的圖片。", imgErr: "圖片庫現在比較忙，請過一會兒再試。", imgNote: "圖片來自Wikimedia Commons，授權各不相同。使用前請看授權和作者，並按要求署名。", imgCopy: "複製署名", imgOpen: "檢視來源頁", imgBy: "作者：", imgLic: "授權：", imgUnk: "未註明", libOpen: "我的資料庫", libEmpty: "資料庫還是空的。先上傳一份講章或筆記，點檔案旁邊的「存入資料庫」。", libAdd: "存入資料庫", libUse: "帶上", libDel: "刪除", libSaved: "已存入資料庫。", libFull: "資料庫已滿（最多20份，合計不超過40萬字），請先刪除一些。", libNote: "資料只儲存在這個瀏覽器裡，只收文字類檔案。帶上的內容會隨提問發給你選的AI，按字數消耗額度。", libChars: "字", libClose: "關閉", canvasOpen: "在編輯區開啟", canvasTitle: "編輯區", canvasSave: "儲存到對話", canvasClose: "關閉", canvasMd: "下載（.md）", canvasSaved: "已儲存到對話，之後的提問會以修改後的版本為準。", canvasChars: "字", searchFail: "聯網搜尋沒有成功，這段回答可能不是最新的。", sources: "來源", addFiles: "新增檔案或圖片", addDir: "新增資料夾", attachLbl: "附件", claLimit: "用Claude時，PDF和圖片合計不能超過22MB，單張圖片不能超過7MB。請減少檔案，或換用Gemini或GPT（合計30MB）。" },
    en: { mic: "Dictate", micStop: "Stop recording", micErr: "The microphone is not available. Allow it in your browser, or type instead.", speak: "Read aloud", speakStop: "Stop reading", share: "Share", word: "Download Word", up: "Helpful", down: "Not helpful", upDone: "Marked helpful", downDone: "Marked not helpful", fileBad2: "That file cannot be used. Supported: .txt/.md/.csv/.srt/.vtt/.docx (text, up to 100 KB; docx up to 3 MB) and PDF or images (up to 15 MB each, 30 MB in total); up to 10 files.", fileNoRelay: "PDF and images need the relay service to be updated first. Try again later, or use .txt or .docx for now.", fileBig: "This file has too much text. Please split it into smaller parts.", fileOnly: "Please read the attached file(s).", docBad: "This .docx file could not be read.", searching: "Searching the web", binBtn: "Trash", binTitle: "Trash", binEmpty: "The trash is empty. Deleted conversations stay here for 30 days.", binRestore: "Restore", binPurge: "Delete forever", binEmptyAll: "Empty trash", binLeft: "days until deleted", binAsk: "This cannot be undone. Delete forever?", binRestored: "Conversation restored.", imgBtn: "Search images", imgTitle: "Search images (Wikimedia Commons)", imgPh: "For example: Sea of Galilee", imgGo: "Search", imgBusy: "Searching…", imgNone: "No suitable images found.", imgErr: "The image library is busy right now. Please try again in a moment.", imgNote: "Images come from Wikimedia Commons, and licenses differ. Check the license and author before use, and give credit as required.", imgCopy: "Copy credit", imgOpen: "View source page", imgBy: "By: ", imgLic: "License: ", imgUnk: "not stated", libOpen: "My library", libEmpty: "Your library is empty. Upload a draft or notes first, then press “Save to library” beside the file.", libAdd: "Save to library", libUse: "Attach", libDel: "Delete", libSaved: "Saved to your library.", libFull: "The library is full (up to 20 items and 400,000 characters in all). Please delete some first.", libNote: "Items stay in this browser only, and only text files are kept. What you attach is sent to the AI you chose with your question and counts toward your usage by length.", libChars: "characters", libClose: "Close", canvasOpen: "Open in editor", canvasTitle: "Editor", canvasSave: "Save to conversation", canvasClose: "Close", canvasMd: "Download (.md)", canvasSaved: "Saved to the conversation. Later questions will use your edited version.", canvasChars: "characters", searchFail: "The web search did not work, so this answer may not be up to date.", sources: "Sources", addFiles: "Add files or photos", addDir: "Add folder", attachLbl: "Attach", claLimit: "With Claude, PDFs and images may total at most 22 MB, and a single image at most 7 MB. Remove some files, or switch to Gemini or GPT (30 MB in total)." }
  }[lang];
  Object.keys(X).forEach(function (k) { T[k] = X[k]; });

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
  var LS_C = "teds-cp-convs-v1", LS_S = "teds-cp-set-v1", LS_K = "teds-cp-keys-v1", LS_X = "teds-cp-ctx-v1", LS_L = "teds-cp-lib-v1", LS_B = "teds-cp-bin-v1", BIN_DAYS = 30, BIN_MAX = 40;
  var MAX_CONVS = 60, MAX_FILES = 10, MAX_BIN_TOTAL = 31457280, MAX_BIN_CLAUDE = 23068672, MAX_IMG_CLAUDE = 7340032, MAX_FILE_BYTES = 102400, MAX_BIN_BYTES = 15728640, MAX_DOCX_BYTES = 3145728, MAX_DOC_CHARS = 150000, relayFiles = false;
  var follow = true, convs = [], cur = null, busy = false, ctrl = null, storeOK = true, attachments = [];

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
    var slim = convs.map(function (c) { return Object.assign({}, c, { messages: c.messages.map(function (m) { if (!m.files) return m; var o = Object.assign({}, m); delete o.files; return o; }) }); });
    if (!lsSet(LS_C, slim)) say(T.noStore);
  }
  function titleOf(text) { var t = text.replace(/\s+/g, " ").trim(); return t.length > 30 ? t.slice(0, 30) + "…" : t; }
  function newConv() {
    cur = { id: uid(), title: "", provider: provider.value, tier: tier.value, created: Date.now(), updated: Date.now(), messages: [], fresh: true };
    follow = true; renderList(); renderLog(); say(""); saveSettings(); input.focus();
  }
  function select(id) {
    if (busy) return;
    var c = convs.filter(function (x) { return x.id === id; })[0];
    if (!c) return;
    cur = c;
    if (MODELS[c.provider]) { provider.value = c.provider; loadKeyFor(); fillTiers(); tier.value = c.tier === "cheap" ? "cheap" : "best"; }
    follow = true; renderList(); renderLog(); say(""); saveSettings();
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
    submit(prev.content, prev.files);
  }
  function renderLog() {
    stopSpeak();
    if (canvas && (!cur || canvas.getAttribute("data-c") !== cur.id)) closeCanvas();
    while (log.firstChild) log.removeChild(log.firstChild);
    if (!cur || !cur.messages.length) { log.appendChild(el("p", "cp-note", T.welcome)); log.appendChild(renderStarters()); return; }
    var lastBotIdx = -1;
    cur.messages.forEach(function (m, i) { if (m.role === "assistant") lastBotIdx = i; });
    cur.messages.forEach(function (m, i) {
      addMsg(m.role === "user" ? "user" : "bot", m.content, i === lastBotIdx, i, m.sources);
    });
  }
  /* ---- per-answer actions: read aloud, Word, share, feedback ---- */
  var speaking = null;
  function plain(t) {
    return t.replace(/```[\s\S]*?```/g, " ").replace(/<svg[\s\S]*?<\/svg>/gi, " ").replace(/^#{1,6}\s*/gm, "").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/`([^`]+)`/g, "$1").replace(/^\s*[-*]\s+/gm, "").trim();
  }
  function stopSpeak() { if (window.speechSynthesis) window.speechSynthesis.cancel(); if (speaking) { speaking.textContent = T.speak; speaking = null; } }
  function speak(text, btn) {
    var again = speaking === btn; stopSpeak(); if (again) return;
    var parts = plain(text).match(/[^。！？.!?\n]+[。！？.!?]?\s*/g) || [], q = [], cur2 = "";
    parts.forEach(function (x) { if ((cur2 + x).length > 180) { if (cur2) q.push(cur2); cur2 = x; } else cur2 += x; }); if (cur2) q.push(cur2);
    speaking = btn; btn.textContent = T.speakStop;
    q.forEach(function (c, i) {
      var u = new SpeechSynthesisUtterance(c); u.lang = langSel.value === "en" ? "en-US" : langSel.value === "hk" ? "zh-HK" : "zh-CN";
      if (i === q.length - 1) u.onend = function () { if (speaking === btn) { btn.textContent = T.speak; speaking = null; } };
      window.speechSynthesis.speak(u);
    });
  }
  function esc(t) { return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function downloadWord(text) {
    var body = text.split(/\n/).map(function (l) {
      var h = l.match(/^(#{1,4})\s*(.*)$/); if (h) return "<h" + h[1].length + ">" + esc(h[2]) + "</h" + h[1].length + ">";
      return l.trim() ? "<p>" + esc(l).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>") + "</p>" : "";
    }).join("");
    var html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>Co-Preaching</title></head><body style="font-family:serif;line-height:1.7">' + body + "</body></html>";
    var a = el("a"), url = URL.createObjectURL(new Blob(["\ufeff", html], { type: "application/msword" }));
    a.href = url; a.download = "co-preaching-" + new Date().toISOString().slice(0, 10) + ".doc";
    document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }
  var canvas = null;
  function closeCanvas() { if (canvas && canvas.parentNode) canvas.parentNode.removeChild(canvas); canvas = null; }
  function openCanvas(idx) {
    if (busy || !cur || !cur.messages[idx]) return;
    closeCanvas();
    var m = cur.messages[idx], box = el("section", "cp-canvas"); box.setAttribute("aria-label", T.canvasTitle);
    var head = el("div", "cp-canvas-head"); head.appendChild(el("b", "", T.canvasTitle));
    var count = el("span", "cp-canvas-count"); head.appendChild(count); box.appendChild(head);
    var ta = el("textarea"); ta.rows = 18; ta.value = m.content; ta.setAttribute("aria-label", T.canvasTitle);
    function recount() { count.textContent = ta.value.replace(/\s/g, "").length + T.canvasChars; } recount();
    ta.addEventListener("input", recount); box.appendChild(ta);
    var bar = el("div", "cp-msg-acts");
    function mk(label, fn) { var b = el("button", "copy-btn", label); b.type = "button"; b.addEventListener("click", function () { fn(b); }); bar.appendChild(b); }
    mk(T.copy, function (b) { copyText(ta.value, b); });
    mk(T.word, function () { downloadWord(ta.value); });
    mk(T.canvasMd, function () {
      var a = el("a"), url = URL.createObjectURL(new Blob([ta.value], { type: "text/markdown;charset=utf-8" }));
      a.href = url; a.download = "co-preaching-" + new Date().toISOString().slice(0, 10) + ".md";
      document.body.appendChild(a); a.click(); document.body.removeChild(a); setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
    });
    mk(T.canvasSave, function () {
      if (busy || !cur || cur.messages[idx] !== m || !ta.value.trim()) return;
      m.content = ta.value; cur.updated = Date.now(); saveConvs(); renderLog(); say(T.canvasSaved);
    });
    mk(T.canvasClose, closeCanvas);
    box.appendChild(bar);
    box.setAttribute("data-c", cur.id); log.parentNode.insertBefore(box, log.nextSibling); canvas = box; ta.focus();
    box.scrollIntoView({ block: "nearest" });
  }
  function botActs(acts, text, idx) {
    function mk(label, fn) { var b = el("button", "copy-btn", label); b.type = "button"; b.addEventListener("click", function () { fn(b); }); acts.appendChild(b); return b; }
    if (window.speechSynthesis && window.SpeechSynthesisUtterance) mk(T.speak, function (b) { speak(text, b); });
    mk(T.word, function () { downloadWord(text); });
    if (typeof idx === "number") mk(T.canvasOpen, function () { openCanvas(idx); });
    if (navigator.share) mk(T.share, function () { navigator.share({ title: "Co-Preaching", text: text }).catch(function () {}); });
    if (typeof idx === "number" && cur && cur.messages[idx]) {
      var m = cur.messages[idx], bu, bd;
      function paint() { bu.setAttribute("aria-pressed", m.fb === "up"); bd.setAttribute("aria-pressed", m.fb === "down"); bu.classList.toggle("on", m.fb === "up"); bd.classList.toggle("on", m.fb === "down"); }
      bu = mk("👍 " + T.up, function () { m.fb = m.fb === "up" ? "" : "up"; saveConvs(); paint(); say(m.fb ? T.upDone : ""); });
      bd = mk("👎 " + T.down, function () { m.fb = m.fb === "down" ? "" : "down"; saveConvs(); paint(); say(m.fb ? T.downDone : ""); });
      paint();
    }
  }
  function srcBlock(list) {
    var box = el("div", "cp-src"); box.appendChild(el("b", "", T.sources));
    var ul = el("ul");
    list.forEach(function (x) {
      if (!x || typeof x.url !== "string" || !/^https?:\/\//i.test(x.url)) return;
      var host = ""; try { host = new URL(x.url).hostname; } catch (e) { return; }
      var li = el("li"), a = el("a", "", (x.title || host)); a.href = x.url; a.target = "_blank"; a.rel = "noopener noreferrer";
      li.appendChild(a); if (x.title && x.title !== host) li.appendChild(el("span", "", " · " + host)); ul.appendChild(li);
    });
    if (!ul.firstChild) return null;
    box.appendChild(ul); return box;
  }
  function addMsg(who, text, isLastBot, idx, srcs) {
    var wrap = el("div", "cp-msg " + (who === "user" ? "cp-u" : "cp-b"));
    wrap.appendChild(el("b", "cp-who", who === "user" ? T.you : T.bot));
    var body = el("div", "cp-body");
    if (who === "user") body.textContent = text; else render(body, text);
    wrap.appendChild(body);
    if (who === "bot" && srcs && srcs.length) { var sb = srcBlock(srcs); if (sb) wrap.appendChild(sb); }
    if (text && text !== T.thinking) {
      var acts = el("div", "cp-msg-acts");
      var bc = el("button", "copy-btn", T.copy); bc.type = "button";
      bc.addEventListener("click", function () { copyText(text, bc); });
      acts.appendChild(bc);
      if (who === "bot") botActs(acts, text, idx);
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
    log.appendChild(wrap); if (follow || who === "user") log.scrollTop = log.scrollHeight;
    return body;
  }
  /* ---- trash: deleted conversations stay 30 days, then are removed for good ---- */
  var DAY = 86400000, binPanel = null, btnBin = null;
  function binLoad() {
    var r = lsGet(LS_B), now = Date.now();
    return (Array.isArray(r) ? r : []).filter(function (x) { return x && typeof x.at === "number" && x.conv && Array.isArray(x.conv.messages) && now - x.at < BIN_DAYS * DAY; });
  }
  function binSave(l) { l = l.slice(0, BIN_MAX); if (!lsSet(LS_B, l)) say(T.noStore); binLabel(); }
  function binLabel() { if (btnBin) btnBin.textContent = T.binBtn + "（" + binLoad().length + "）"; }
  function binAdd(list) {
    var l = binLoad(), now = Date.now();
    list.forEach(function (c) { if (c && c.messages && c.messages.length) l.unshift({ at: now, conv: c }); });
    binSave(l);
  }
  function binRender() {
    if (!binPanel) return;
    while (binPanel.firstChild) binPanel.removeChild(binPanel.firstChild);
    var head = el("div", "cp-canvas-head"); head.appendChild(el("b", "", T.binTitle));
    var cl = el("button", "copy-btn", T.libClose); cl.type = "button"; cl.addEventListener("click", binClose); head.appendChild(cl); binPanel.appendChild(head);
    var l = binLoad();
    if (!l.length) { binPanel.appendChild(el("p", "cp-note", T.binEmpty)); return; }
    var ul = el("ul", "cp-lib-list");
    l.forEach(function (x) {
      var li = el("li"), left = Math.max(1, Math.ceil((BIN_DAYS * DAY - (Date.now() - x.at)) / DAY));
      li.appendChild(el("span", "cp-lib-name", x.conv.title || T.untitled)); li.appendChild(el("span", "cp-lib-n", left + T.binLeft));
      var rs = el("button", "copy-btn", T.binRestore); rs.type = "button";
      rs.addEventListener("click", function () {
        if (busy) return;
        var c = x.conv; if (convs.some(function (y) { return y.id === c.id; })) c.id = uid();
        c.updated = Date.now(); convs.unshift(c); saveConvs();
        binSave(binLoad().filter(function (y) { return y.at !== x.at || y.conv.id !== x.conv.id; }));
        renderList(); select(c.id); binRender(); say(T.binRestored);
      });
      var pg = el("button", "copy-btn", T.binPurge); pg.type = "button";
      pg.addEventListener("click", function () { if (window.confirm(T.binAsk)) { binSave(binLoad().filter(function (y) { return y.at !== x.at || y.conv.id !== x.conv.id; })); binRender(); } });
      li.appendChild(rs); li.appendChild(pg); ul.appendChild(li);
    });
    binPanel.appendChild(ul);
    var ea = el("button", "copy-btn", T.binEmptyAll); ea.type = "button";
    ea.addEventListener("click", function () { if (window.confirm(T.binAsk)) { binSave([]); binRender(); } });
    binPanel.appendChild(ea);
  }
  function binClose() { if (binPanel && binPanel.parentNode) binPanel.parentNode.removeChild(binPanel); binPanel = null; }
  function binToggle() {
    if (binPanel) { binClose(); return; }
    binPanel = el("section", "cp-canvas cp-lib"); binPanel.setAttribute("aria-label", T.binTitle);
    log.parentNode.insertBefore(binPanel, log); binRender();
  }
  function removeCur() {
    if (!cur) return;
    binAdd([cur]);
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
    var lastF = -1; conv.messages.forEach(function (x, i) { if (x.files && x.files.length) lastF = i; });
    var m = conv.messages.map(function (x, i) { var o = { role: x.role, content: x.content }; if (i === lastF) o.files = x.files; return o; }), last = m[m.length - 1];
    if (last && last.role === "user" && !/^\s*\/(使用指南|tutorial)/i.test(last.content)) {
      var ctx = getCtx();
      if (ctx) last.content += "\n\n[Preacher context: " + ctx + "]";
      last.content += "\n\n[Reply language: " + (LH[langSel.value] || LH.en) + "]";
    }
    return m;
  }

  function submit(text, again) {
    text = (text || "").trim();
    if (busy) return;
    var files = again && again.length ? again : attachments.filter(function (a) { return a.data; }).map(function (a) { return { name: a.name, mime: a.mime, data: a.data }; });
    if (attachments.length) {
      var attText = attachments.map(function (a) { return T.filePrefix + a.name + (a.data ? "" : "\n" + a.text); }).join("\n\n");
      text = (text ? text + "\n\n" : "") + attText;
    }
    if (binTotal() > binCap()) { say(T.claLimit); return; }
    if (!text && files.length) text = T.fileOnly;
    if (!text) { say(T.empty); return; }
    var k = key.value.trim();
    if (!k) { say(T.keyMissing); key.focus(); return; }
    if (!cur) newConv();
    say(""); saveKey();
    cur.provider = provider.value; cur.tier = tier.value;
    var um = { role: "user", content: text }; if (files.length) um.files = files;
    cur.messages.push(um);
    if (!cur.title) cur.title = titleOf(text);
    if (cur.fresh) { delete cur.fresh; convs.unshift(cur); }
    cur.updated = Date.now(); saveConvs(); renderList();
    var oldSt = log.querySelector(".cp-starters"); if (oldSt) log.removeChild(oldSt);
    if (log.querySelector(".cp-note")) log.removeChild(log.querySelector(".cp-note"));
    attachments = []; renderFiles();
    follow = true; addMsg("user", text); input.value = "";
    var conv = cur, body = addMsg("bot", T.thinking), acc = "", failed = null, srcs = [], seen = {}, searched = false;
    var statEl = el("div", "cp-stat"); statEl.setAttribute("role", "status"); body.parentNode.insertBefore(statEl, body.nextSibling);
    var shown = 0, raf = 0, t0 = Date.now(), waitTimer = setInterval(function () {
      if (!acc && !searched) body.textContent = T.waitA + Math.round((Date.now() - t0) / 1000) + T.waitB;
    }, 1000);
    function tick() {
      raf = 0;
      var back = acc.length - shown;
      if (back <= 0) return;
      shown = Math.min(acc.length, shown + Math.max(2, Math.ceil(back / 18)));
      var c = acc.charCodeAt(shown - 1); if (c >= 0xd800 && c <= 0xdbff && shown < acc.length) shown++;
      render(body, acc.slice(0, shown)); if (follow) log.scrollTop = log.scrollHeight;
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
          if (j.st) { if (j.st === "search") { searched = true; statEl.textContent = T.searching + (j.q && j.q.length ? "：" + j.q.join("、") : "…"); if (!acc) body.textContent = statEl.textContent; } else statEl.textContent = T.searchFail; }
          else if (j.src) { j.src.forEach(function (x) { if (x && typeof x.url === "string" && !seen[x.url] && srcs.length < 20) { seen[x.url] = 1; srcs.push({ url: x.url, title: String(x.title || "") }); } }); statEl.textContent = ""; }
          else if (j.t) { if (statEl.textContent && statEl.textContent !== T.searchFail) statEl.textContent = ""; acc += j.t; kick(); }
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
      finish(); if (acc && !failed && !(ctrl && ctrl.signal.aborted)) { render(body, acc); if (follow) log.scrollTop = log.scrollHeight; }
      if (statEl.textContent !== T.searchFail || !acc) statEl.textContent = "";
      if (acc) { var am = { role: "assistant", content: acc }; if (srcs.length) am.sources = srcs; conv.messages.push(am); conv.updated = Date.now(); saveConvs(); renderList(); if (!failed && !(ctrl && ctrl.signal.aborted)) { var keepTop = log.scrollTop; renderLog(); if (!follow) log.scrollTop = keepTop; } }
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
      if (a.text !== undefined && !a.lib) {
        var sv = el("button", "cp-save", T.libAdd); sv.type = "button";
        sv.addEventListener("click", function () { libSave(a); });
        chip.insertBefore(sv, chip.firstChild.nextSibling);
      }
      chip.appendChild(x); fileChips.appendChild(chip);
    });
  }
  function b64(buf) {
    var b = new Uint8Array(buf), parts = [], step = 0x8000;
    for (var i = 0; i < b.length; i += step) parts.push(String.fromCharCode.apply(null, b.subarray(i, i + step)));
    return btoa(parts.join(""));
  }
  function u16(v, o) { return v.getUint16(o, true); } function u32(v, o) { return v.getUint32(o, true); }
  function docxText(buf) {
    var v = new DataView(buf), e = -1, i;
    for (i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 70000); i--) if (u32(v, i) === 0x06054b50) { e = i; break; }
    if (e < 0) return Promise.reject(new Error("zip"));
    var n = u16(v, e + 10), p = u32(v, e + 16), bytes = new Uint8Array(buf);
    for (i = 0; i < n; i++) {
      if (u32(v, p) !== 0x02014b50) break;
      var method = u16(v, p + 10), csize = u32(v, p + 20), nl = u16(v, p + 28), xl = u16(v, p + 30), cl = u16(v, p + 32), lo = u32(v, p + 42);
      var name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nl));
      if (name === "word/document.xml") {
        var ds = lo + 30 + u16(v, lo + 26) + u16(v, lo + 28), data = bytes.subarray(ds, ds + csize);
        var raw = method === 0 ? Promise.resolve(data) : method === 8 && window.DecompressionStream ? new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer().then(function (a) { return new Uint8Array(a); }) : Promise.reject(new Error("zip"));
        return raw.then(function (u) {
          var x = new TextDecoder().decode(u).replace(/<w:tab\/>/g, "\t").replace(/<w:br\/>/g, "\n").replace(/<\/w:p>/g, "\n").replace(/<[^>]+>/g, "");
          return xmlText(x).replace(/\n{3,}/g, "\n\n").trim();
        });
      }
      p += 46 + nl + xl + cl;
    }
    return Promise.reject(new Error("zip"));
  }
  /* ---- my library: text files kept in this browser only ---- */
  var lib = null, libPanel = null, LIB_MAX = 20, LIB_CHARS = 400000;
  function libLoad() { var r = lsGet(LS_L); return Array.isArray(r) ? r.filter(function (x) { return x && typeof x.id === "string" && typeof x.name === "string" && typeof x.text === "string"; }) : []; }
  function libTotal(l) { return l.reduce(function (n, x) { return n + x.text.length; }, 0); }
  function libSave(a) {
    var l = libLoad();
    if (l.length >= LIB_MAX || libTotal(l) + a.text.length > LIB_CHARS) { say(T.libFull); return; }
    l.unshift({ id: uid(), name: a.name, text: a.text, added: Date.now() });
    if (lsSet(LS_L, l)) say(T.libSaved); else say(T.noStore);
    if (libPanel) libRender();
  }
  function libRender() {
    if (!libPanel) return;
    while (libPanel.firstChild) libPanel.removeChild(libPanel.firstChild);
    var head = el("div", "cp-canvas-head"); head.appendChild(el("b", "", T.libOpen));
    var cb = el("button", "copy-btn", T.libClose); cb.type = "button"; cb.addEventListener("click", libClose); head.appendChild(cb); libPanel.appendChild(head);
    var l = libLoad();
    if (!l.length) libPanel.appendChild(el("p", "cp-note", T.libEmpty));
    else {
      var ul = el("ul", "cp-lib-list");
      l.forEach(function (x) {
        var li = el("li"); li.appendChild(el("span", "cp-lib-name", x.name)); li.appendChild(el("span", "cp-lib-n", x.text.length + T.libChars));
        var use = el("button", "copy-btn", T.libUse); use.type = "button";
        use.addEventListener("click", function () {
          if (attachments.length >= MAX_FILES) { say(T.fileBad2); return; }
          if (attachments.some(function (a) { return a.libId === x.id; })) return;
          attachments.push({ name: x.name, text: x.text, lib: true, libId: x.id }); renderFiles(); say("");
        });
        var del = el("button", "copy-btn", T.libDel); del.type = "button";
        del.addEventListener("click", function () { if (window.confirm(T.libDel + "：" + x.name + "？")) { lsSet(LS_L, libLoad().filter(function (y) { return y.id !== x.id; })); libRender(); } });
        li.appendChild(use); li.appendChild(del); ul.appendChild(li);
      });
      libPanel.appendChild(ul);
    }
    libPanel.appendChild(el("p", "cp-note", T.libNote));
  }
  function libClose() { if (libPanel && libPanel.parentNode) libPanel.parentNode.removeChild(libPanel); libPanel = null; }
  function libOpen() {
    if (libPanel) { libClose(); return; }
    libPanel = el("section", "cp-canvas cp-lib"); libPanel.setAttribute("aria-label", T.libOpen);
    fileChips.parentNode.insertBefore(libPanel, fileChips.nextSibling); libRender();
  }
  function binCap() { return provider.value === "claude" ? MAX_BIN_CLAUDE : MAX_BIN_TOTAL; }
  function binTotal() { return attachments.reduce(function (n, x) { return n + (x.size || 0); }, 0); }
  var OKEXT = /\.(txt|md|csv|srt|vtt|docx|pdf|png|jpe?g|webp|gif)$/i;
  function handleFiles(fileList, fromFolder) {
    var arr = Array.prototype.slice.call(fileList || []);
    if (fromFolder) { arr = arr.filter(function (f) { return OKEXT.test(f.name) && f.name.charAt(0) !== "."; }); if (!arr.length) { say(T.fileBad2); return; } }
    arr.forEach(function (f) {
      var ext = (f.name.match(/\.([A-Za-z0-9]+)$/) || [, ""])[1].toLowerCase();
      var isText = /^(txt|md|csv|srt|vtt)$/.test(ext), isDocx = ext === "docx";
      var mime = ext === "pdf" ? "application/pdf" : ext === "png" ? "image/png" : /^jpe?g$/.test(ext) ? "image/jpeg" : ext === "webp" ? "image/webp" : ext === "gif" ? "image/gif" : "";
      if (attachments.length >= MAX_FILES || !(isText || isDocx || mime) || (isText && f.size > MAX_FILE_BYTES) || (isDocx && f.size > MAX_DOCX_BYTES) || (mime && f.size > MAX_BIN_BYTES)) { say(T.fileBad2); return; }
      if (mime && attachments.reduce(function (n, x) { return n + (x.size || 0); }, 0) + f.size > MAX_BIN_TOTAL) { say(T.fileBad2); return; }
      if (mime && provider.value === "claude" && (binTotal() + f.size > MAX_BIN_CLAUDE || (/^image\//.test(mime) && f.size > MAX_IMG_CLAUDE))) { say(T.claLimit); return; }
      if (mime && !relayFiles) { say(T.fileNoRelay); return; }
      var r = new FileReader();
      r.onerror = function () { say(T.fileBad2); };
      if (isText) {
        r.onload = function () { attachments.push({ name: f.name, text: String(r.result || "") }); renderFiles(); say(""); };
        r.readAsText(f, "utf-8");
      } else {
        r.onload = function () {
          if (mime) { attachments.push({ name: f.name, mime: mime, size: f.size, data: b64(r.result) }); renderFiles(); say(""); return; }
          docxText(r.result).then(function (t) {
            if (!t) throw new Error("empty");
            if (t.length > MAX_DOC_CHARS) { say(T.fileBig); return; }
            attachments.push({ name: f.name, text: t }); renderFiles(); say("");
          }).catch(function () { say(T.docBad); });
        };
        r.readAsArrayBuffer(f);
      }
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
  /* Stop following the answer the moment the reader scrolls up; follow again once they are back at the bottom. */
  log.addEventListener("scroll", function () { if (log.scrollHeight - log.scrollTop - log.clientHeight < 4) follow = true; });
  log.addEventListener("wheel", function (e) { if (e.deltaY < 0) follow = false; }, { passive: true });
  log.addEventListener("touchstart", function () { follow = false; }, { passive: true });
  log.addEventListener("mousedown", function () { follow = false; });
  log.addEventListener("keydown", function (e) { if (/^(ArrowUp|PageUp|Home)$/.test(e.key)) follow = false; });
  stop.addEventListener("click", function () { if (ctrl) ctrl.abort(); });
  btnNew.addEventListener("click", function () { if (!busy) newConv(); });
  btnDel.addEventListener("click", function () { if (!busy && cur && window.confirm(T.delAsk)) removeCur(); });
  btnBin = el("button", "copy-btn", ""); btnBin.type = "button"; btnDelAll.parentNode.insertBefore(btnBin, btnDelAll.nextSibling); btnBin.addEventListener("click", binToggle);
  binSave(binLoad());
  btnDelAll.addEventListener("click", function () { if (!busy && window.confirm(T.delAllAsk)) { binAdd(convs); convs = []; cur = null; saveConvs(); newConv(); if (binPanel) binRender(); } });
  btnExp.addEventListener("click", exportConv);
  if (btnExpMd) btnExpMd.addEventListener("click", exportConvMd);
  if (btnRename) btnRename.addEventListener("click", function () {
    if (busy || !cur) return;
    var name = window.prompt(T.renameAsk, cur.title || "");
    if (name !== null && name.trim()) { cur.title = name.trim().slice(0, 60); saveConvs(); renderList(); }
  });
  if (searchConv) searchConv.addEventListener("input", renderList);
  if (btnAttach && fileIn) {
    var NS = "http://www.w3.org/2000/svg";
    function icon(d) {
      var sv = document.createElementNS(NS, "svg"); sv.setAttribute("viewBox", "0 0 24 24"); sv.setAttribute("width", "18"); sv.setAttribute("height", "18"); sv.setAttribute("aria-hidden", "true");
      var pa = document.createElementNS(NS, "path"); pa.setAttribute("d", d); pa.setAttribute("fill", "none"); pa.setAttribute("stroke", "currentColor"); pa.setAttribute("stroke-width", "1.8"); pa.setAttribute("stroke-linecap", "round"); pa.setAttribute("stroke-linejoin", "round");
      sv.appendChild(pa); return sv;
    }
    var CLIP = "M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l9-9a3.7 3.7 0 0 1 5.2 5.2l-9 9a1.8 1.8 0 0 1-2.6-2.6l8.3-8.3", FOLDER = "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z";
    btnAttach.textContent = ""; btnAttach.appendChild(icon(CLIP)); btnAttach.appendChild(el("span", "", T.attachLbl));
    btnAttach.setAttribute("aria-haspopup", "menu"); btnAttach.setAttribute("aria-expanded", "false");
    var dirIn = el("input"); dirIn.type = "file"; dirIn.multiple = true; dirIn.hidden = true; dirIn.setAttribute("webkitdirectory", ""); dirIn.setAttribute("directory", "");
    btnAttach.parentNode.appendChild(dirIn);
    var menu = el("div", "cp-menu"); menu.setAttribute("role", "menu"); menu.hidden = true;
    function item(path, label, fn) {
      var b = el("button", ""); b.type = "button"; b.setAttribute("role", "menuitem"); b.appendChild(icon(path)); b.appendChild(el("span", "", label));
      b.addEventListener("click", function () { closeMenu(); fn(); }); menu.appendChild(b);
    }
    function closeMenu() { menu.hidden = true; btnAttach.setAttribute("aria-expanded", "false"); }
    item(CLIP, T.addFiles, function () { fileIn.click(); });
    item(FOLDER, T.addDir, function () { dirIn.click(); });
    item("M4 5h12a2 2 0 0 1 2 2v12H6a2 2 0 0 1-2-2zM8 9h6M8 13h6", T.libOpen, libOpen);
    btnAttach.parentNode.appendChild(menu);
    btnAttach.addEventListener("click", function (e) { e.stopPropagation(); var open = menu.hidden; menu.hidden = !open; btnAttach.setAttribute("aria-expanded", String(open)); if (open) menu.firstChild.focus(); });
    document.addEventListener("click", function (e) { if (!menu.hidden && !menu.contains(e.target)) closeMenu(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !menu.hidden) { closeMenu(); btnAttach.focus(); } });
    fileIn.addEventListener("change", function () { handleFiles(fileIn.files); fileIn.value = ""; });
    dirIn.addEventListener("change", function () { handleFiles(dirIn.files, true); dirIn.value = ""; });
  }
  /* ---- image search: Wikimedia Commons (free, no key; every file shows its license and author) ---- */
  var imgPanel = null, WM = "https://commons.wikimedia.org/w/api.php";
  function commons(params, tries) {
    var q = Object.keys(params).map(function (k) { return encodeURIComponent(k) + "=" + encodeURIComponent(params[k]); }).join("&");
    return fetch(WM + "?" + q + "&format=json&formatversion=2&origin=*").then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.error && tries > 0) return new Promise(function (ok) { setTimeout(ok, 1800); }).then(function () { return commons(params, tries - 1); });
      if (!j || j.error || !j.query) throw new Error("busy");
      return j;
    });
  }
  function plainMeta(h) { return xmlText(String(h || "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim().slice(0, 120); }
  function imgSearch(term, out, note) {
    while (out.firstChild) out.removeChild(out.firstChild); note.textContent = T.imgBusy;
    commons({ action: "query", list: "search", srnamespace: 6, srlimit: 16, srsearch: term + " filetype:bitmap" }, 2).then(function (j) {
      var titles = j.query.search.map(function (x) { return x.title; });
      if (!titles.length) return [];
      return commons({ action: "query", titles: titles.join("|"), prop: "imageinfo", iiprop: "url|extmetadata|mime", iiurlwidth: 360, iiextmetadatafilter: "LicenseShortName|Artist|AttributionRequired" }, 2).then(function (r) { return r.query.pages || []; });
    }).then(function (pages) {
      var found = 0;
      pages.forEach(function (p) {
        var ii = p.imageinfo && p.imageinfo[0]; if (!ii || !/^image\/(jpeg|png|gif|webp)$/.test(ii.mime)) return;
        if (!/^https:\/\/(upload|thumb)\.wikimedia\.org\//.test(ii.thumburl || "") || !/^https:\/\/commons\.wikimedia\.org\//.test(ii.descriptionurl || "")) return;
        var md = ii.extmetadata || {}, lic = plainMeta(md.LicenseShortName && md.LicenseShortName.value) || T.imgUnk, who = plainMeta(md.Artist && md.Artist.value) || T.imgUnk, name = p.title.replace(/^File:/, "").replace(/\.[A-Za-z0-9]+$/, "");
        var card = el("div", "cp-img"), im = el("img"); im.src = ii.thumburl; im.alt = name; im.loading = "lazy"; im.referrerPolicy = "no-referrer"; card.appendChild(im);
        card.appendChild(el("p", "cp-img-t", name)); card.appendChild(el("p", "cp-img-m", T.imgLic + lic + " · " + T.imgBy + who));
        var row = el("div", "cp-msg-acts"), cc = el("button", "copy-btn", T.imgCopy); cc.type = "button";
        cc.addEventListener("click", function () { copyText(name + " — " + who + ", " + lic + ", Wikimedia Commons: " + ii.descriptionurl, cc); });
        var a = el("a", "copy-btn", T.imgOpen); a.href = ii.descriptionurl; a.target = "_blank"; a.rel = "noopener noreferrer";
        row.appendChild(cc); row.appendChild(a); card.appendChild(row); out.appendChild(card); found++;
      });
      note.textContent = found ? T.imgNote : T.imgNone;
    }).catch(function () { note.textContent = T.imgErr; });
  }
  function imgToggle() {
    if (imgPanel) { imgPanel.parentNode.removeChild(imgPanel); imgPanel = null; return; }
    imgPanel = el("section", "cp-canvas cp-imgs"); imgPanel.setAttribute("aria-label", T.imgTitle);
    var head = el("div", "cp-canvas-head"); head.appendChild(el("b", "", T.imgTitle));
    var cl = el("button", "copy-btn", T.libClose); cl.type = "button"; cl.addEventListener("click", imgToggle); head.appendChild(cl); imgPanel.appendChild(head);
    var row = el("div", "cp-img-row"), inp = el("input"); inp.type = "search"; inp.placeholder = T.imgPh; inp.setAttribute("aria-label", T.imgTitle);
    var go = el("button", "btn btn-gold", T.imgGo); go.type = "button";
    var note = el("p", "cp-note", T.imgNote), out = el("div", "cp-img-grid");
    function run() { var t = inp.value.trim(); if (t) imgSearch(t, out, note); }
    go.addEventListener("click", run); inp.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); run(); } });
    row.appendChild(inp); row.appendChild(go); imgPanel.appendChild(row); imgPanel.appendChild(note); imgPanel.appendChild(out);
    fileChips.parentNode.insertBefore(imgPanel, fileChips.nextSibling); inp.focus();
  }
  if (btnAttach) { var btnImg = el("button", "copy-btn", T.imgBtn); btnImg.type = "button"; btnImg.addEventListener("click", imgToggle); btnAttach.parentNode.insertBefore(btnImg, btnAttach.nextSibling); }
  var btnMic = $("cp-mic"), SR = window.SpeechRecognition || window.webkitSpeechRecognition, rec = null;
  if (btnMic && SR) {
    btnMic.hidden = false; btnMic.textContent = T.mic;
    btnMic.addEventListener("click", function () {
      if (rec) { rec.stop(); return; }
      var base = input.value ? input.value.replace(/\s*$/, " ") : "";
      rec = new SR(); rec.lang = langSel.value === "en" ? "en-US" : langSel.value === "hk" ? "zh-HK" : "zh-CN"; rec.interimResults = true; rec.continuous = true;
      rec.onresult = function (e) { var t = ""; for (var i = 0; i < e.results.length; i++) t += e.results[i][0].transcript; input.value = base + t; };
      rec.onerror = function (e) { if (e.error !== "no-speech" && e.error !== "aborted") say(T.micErr); };
      rec.onend = function () { rec = null; btnMic.textContent = T.mic; btnMic.setAttribute("aria-pressed", "false"); };
      try { rec.start(); btnMic.textContent = T.micStop; btnMic.setAttribute("aria-pressed", "true"); } catch (e) { rec = null; say(T.micErr); }
    });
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
  searchBox.checked = !(s && s.search === false);
  fillTiers();
  if (s && (s.tier === "cheap" || s.tier === "best")) tier.value = s.tier;
  loadKeyFor(); loadConvs();
  if (s && s.cur && convs.some(function (c) { return c.id === s.cur; })) select(s.cur);
  else if (convs.length) select(convs[0].id);
  else newConv();

  if (API) fetch(API + "/models").then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j) return;
    relayFiles = !!(j._features && j._features.files);
    Object.keys(MODELS).forEach(function (p) {
      if (j[p] && j[p].models) ["best", "cheap"].forEach(function (t) { if (j[p].models[t] && j[p].models[t].label) MODELS[p][t] = j[p].models[t].label; });
    });
    fillTiers(); if (cur) tier.value = cur.tier === "cheap" ? "cheap" : "best";
  }).catch(function () {});
})();
