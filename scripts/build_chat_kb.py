#!/usr/bin/env python3
"""Rebuilds the site chatbot knowledge base (chat-kb.zh.json, chat-kb.hk.json, chat-kb.en.json) from the live HTML pages in this repo.
The chatbot Worker fetches these files and may answer only from them. Deterministic (no timestamps) so an unchanged site gives an
unchanged file. The contact chunk is kept from the existing file. Run after any content change (auto_freshness.py runs it in CI)."""
import json, os, re, sys
from html.parser import HTMLParser
from urllib.parse import urljoin

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
URL = "https://tedsmandarin.ca"
SKIP = {"script", "style", "svg", "button", "nav", "noscript", "template"}
HEAD = {"h1", "h2", "h3", "h4"}
MAXC = 900
BASE_PAGES = ["", "about/", "downloads/", "intro/", "mission/", "history/", "notices/", "archive/", "install/", "give/"]
EXTRA_PAGES = ["programs/", "programs/degree/", "programs/non-degree/", "programs/cantonese/", "programs/tuition/", "programs/scholarships/",
               "programs/apply/", "programs/register/", "programs/courses/", "student/", "student/start/", "student/fees/", "student/services/", "events/", "staff/"]


class Page(HTMLParser):
    def __init__(self, page_url):
        super().__init__(convert_charrefs=True)
        self.page_url = page_url
        self.in_main = False
        self.skip = 0
        self.stack = []            # (tag, skipped?)
        self.cur_id = ""
        self.heading = None        # tag of heading being read
        self.title_buf = []
        self.chunks = []           # [title, id, [text parts]]
        self.page_title = ""
        self.link = None
        self.in_title = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "title":
            self.in_title = True
        if tag == "main":
            self.in_main = True
        if not self.in_main:
            return
        void = tag in ("br", "img", "hr", "input", "meta", "link")
        if tag in SKIP or a.get("class", "") in ("crumbs",) or "crumbs" in a.get("class", "").split() or a.get("aria-hidden") == "true":
            if not void:
                self.skip += 1
                self.stack.append((tag, True))
            return
        if not void:
            self.stack.append((tag, False))
        if self.skip:
            return
        if a.get("id"):
            self.cur_id = a["id"]
        if tag in HEAD:
            self.heading = tag
            self.title_buf = []
            if tag in ("h1", "h2", "h3") or not self.chunks:
                self.chunks.append(["", self.cur_id, []])
        elif tag == "a" and a.get("href"):
            h = a["href"]
            if re.match(r"(https?:|mailto:)", h) or h.endswith(".pdf") or ".pdf?" in h:
                self.link = urljoin(self.page_url, h) if not h.startswith("mailto:") else h
        elif tag in ("td", "th") and self.chunks:
            self.chunks[-1][2].append(" | ")
        elif tag in ("p", "li", "tr", "div", "section", "dt", "dd", "br") and self.chunks:
            self.chunks[-1][2].append("\n")

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        if tag == "main":
            self.in_main = False
        if not self.in_main:
            return
        if self.stack:
            # pop to matching tag
            for i in range(len(self.stack) - 1, -1, -1):
                if self.stack[i][0] == tag:
                    for t, sk in self.stack[i:]:
                        if sk:
                            self.skip = max(0, self.skip - 1)
                    del self.stack[i:]
                    break
        if tag in HEAD and self.heading == tag:
            t = re.sub(r"\s+", " ", "".join(self.title_buf)).strip()
            if self.chunks and not self.chunks[-1][0]:
                self.chunks[-1][0] = t
            elif self.chunks:
                self.chunks[-1][2].append(t + "\n")
            self.heading = None
        if tag == "a" and self.link:
            self.chunks[-1][2].append(f" ({self.link}) ") if self.chunks else None
            self.link = None

    def handle_data(self, data):
        if self.in_title:
            self.page_title += data
        if not self.in_main or self.skip:
            return
        if self.heading:
            self.title_buf.append(data)
            return
        if not self.chunks:
            self.chunks.append(["", self.cur_id, []])
        self.chunks[-1][2].append(data)


def clean(parts):
    t = "".join(parts)
    t = re.sub(r"[ \t ]+", " ", t)
    t = re.sub(r"\s*\n\s*", "\n", t).strip()
    return t


def split_long(text):
    if len(text) <= MAXC:
        return [text]
    out, cur = [], ""
    for para in text.split("\n"):
        if len(cur) + len(para) + 1 > MAXC and cur:
            out.append(cur)
            cur = ""
        while len(para) > MAXC:
            out.append(para[:MAXC])
            para = para[MAXC:]
        cur = (cur + "\n" + para).strip()
    if cur:
        out.append(cur)
    return out


def page_chunks(fp, rel_url):
    html = open(fp, encoding="utf-8").read()
    if 'http-equiv="refresh"' in html or 'name="robots" content="noindex' in html:
        return []
    p = Page(URL + "/" + rel_url)
    p.feed(html)
    title = re.sub(r"\s+", " ", p.page_title).strip()
    out = []
    for h, cid, parts in p.chunks:
        text = clean(parts)
        body = text[len(h):].strip() if h and text.startswith(h) else text
        if len(body) < 15:
            continue
        if cid in ("main", "home") or re.fullmatch(r"cat\d+", cid or ""):
            cid = ""
        url = URL + "/" + rel_url + (("#" + cid) if cid else "")
        for n, piece in enumerate(split_long(text)):
            out.append({"title": (title.split("｜")[0].split(" | ")[0] + " · " + h) if h else title, "url": url, "text": (h + "\n" if h and n == 0 else "") + piece})
    return out


def keep_contact(fp):
    try:
        old = json.load(open(fp, encoding="utf-8"))["chunks"]
    except Exception:
        return []
    return [{k: v for k, v in c.items() if k != "id"} for c in old if c.get("url", "").rstrip("/").endswith("#contact")]


def build():
    summary = {}
    for lang, pre in (("zh", ""), ("hk", "hk/"), ("en", "en/")):
        base = pre or "."
        out_fp = f"chat-kb.{lang}.json"
        chunks = []
        issues = sorted(d for d in os.listdir(base) if re.fullmatch(r"\d{4}-\d{2}", d) and os.path.isfile(os.path.join(base, d, "index.html")))
        for rel in BASE_PAGES + EXTRA_PAGES + [d + "/" for d in issues]:
            fp = os.path.join(base, rel, "index.html")
            if os.path.isfile(fp):
                chunks += page_chunks(fp, pre + rel)
        chunks += keep_contact(out_fp)
        for i, ch in enumerate(chunks):
            ch["id"] = i
        new = json.dumps({"lang": lang, "built": "", "chunks": chunks}, ensure_ascii=False, separators=(",", ":"))
        old = open(out_fp, encoding="utf-8").read() if os.path.isfile(out_fp) else ""
        if new != old:
            with open(out_fp, "w", encoding="utf-8") as fh:
                fh.write(new)
        summary[lang] = (len(chunks), sum(len(x["text"]) for x in chunks), new != old)
    print("chat kb:", {k: f"{n} chunks, {c} chars, {'updated' if u else 'unchanged'}" for k, (n, c, u) in summary.items()})


if __name__ == "__main__":
    build()
