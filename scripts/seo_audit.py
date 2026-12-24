#!/usr/bin/env python3
"""Automated technical & on-page SEO audit suite.

Grounded in Eric Enge, Stephan Spencer, Rand Fishkin & Jessie Stricchiola,
The Art of SEO (O'Reilly Media), Ch. 2, Ch. 4, Ch. 6, Ch. 8 & Ch. 10.

Exit code 0 on 100% pass; non-zero if any SEO invariant regresses."""

import glob
import json
import os
import re
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(REPO)

errors = []


def fail(msg: str) -> None:
    errors.append(msg)


def display_width(s: str) -> int:
    """Approximate SERP visual width: full-width/CJK chars = 2 units, ASCII = 1 unit."""
    return sum(2 if ord(c) > 127 else 1 for c in s)


SKIP_PREFIXES = ('google', 'tw/', '2026-12/', 'hk/2026-12/', 'en/2026-12/', 'apply/', 'info/', 'forum/', 'fit/')
pages = [
    f for f in sorted(glob.glob('**/*.html', recursive=True))
    if not f.startswith(SKIP_PREFIXES) and '404' not in f
]

seen_titles = {}
seen_descs = {}
total_imgs = 0
GENERIC_ANCHORS = {
    'click here', 'here', 'more', 'read more', 'link',
    '点击这里', '点击此处', '这里', '此处', '更多', '了解更多', '详情',
    '點擊這裡', '點擊此處', '這裡', '此處', '詳情',
}

for f in pages:
    txt = open(f, encoding='utf-8').read()

    # SEO Gate 1: Unique, non-truncated <title> synced with og:title & twitter:title
    m_t = re.search(r'<title>([^<]*)</title>', txt, re.I)
    if not m_t or not m_t.group(1).strip():
        fail(f"[SEO Gate 1 Title] {f}: missing or empty <title>")
        title = ''
    else:
        title = m_t.group(1).strip()
        if title in seen_titles:
            fail(f"[SEO Gate 1 Dup Title] {f} duplicates {seen_titles[title]}: {title}")
        seen_titles[title] = f
        limit = 65 if f.startswith('en/') else 70
        if display_width(title) > limit:
            fail(f"[SEO Gate 1 Title Width] {f}: {len(title)}c/{display_width(title)}u > {limit}u: {title}")
        for prop in (r'property="og:title"', r'name="twitter:title"'):
            m_s = re.search(rf'<meta\s+{prop}\s+content="([^"]*)"', txt, re.I)
            if not m_s or m_s.group(1).strip() != title:
                fail(f"[SEO Gate 1 Title Sync] {f}: {prop} out of sync with <title>")

    # SEO Gate 2: Unique, succinct <meta name="description"> (<= 160u) synced with og/twitter
    m_d = re.search(r'<meta\s+name="description"\s+content="([^"]*)"', txt, re.I)
    if not m_d or not m_d.group(1).strip():
        fail(f"[SEO Gate 2 Meta Desc] {f}: missing or empty meta description")
    else:
        desc = m_d.group(1).strip()
        if desc in seen_descs:
            fail(f"[SEO Gate 2 Dup Desc] {f} duplicates {seen_descs[desc]}")
        seen_descs[desc] = f
        if display_width(desc) > 165:
            fail(f"[SEO Gate 2 Desc Width] {f}: {len(desc)}c/{display_width(desc)}u > 165u")
        for prop in (r'property="og:description"', r'name="twitter:description"'):
            m_s = re.search(rf'<meta\s+{prop}\s+content="([^"]*)"', txt, re.I)
            if not m_s or m_s.group(1).strip() != desc:
                fail(f"[SEO Gate 2 Desc Sync] {f}: {prop} out of sync with meta description")

    # SEO Gate 3: Canonical URL + full 6-tag bidirectional hreflang cluster
    rel = '' if f == 'index.html' else f.replace('/index.html', '/')
    expected_url = 'https://tedsmandarin.ca/' + rel
    m_can = re.search(r'<link\s+rel="canonical"\s+href="([^"]+)"', txt, re.I)
    if not m_can or m_can.group(1) != expected_url:
        fail(f"[SEO Gate 3 Canonical] {f}: expected {expected_url}, got {m_can.group(1) if m_can else 'NONE'}")
    hl = {k for k, _ in re.findall(r'<link\s+rel="alternate"\s+hreflang="([^"]+)"\s+href="([^"]+)"', txt, re.I)}
    expected_hl = {'zh-Hans', 'zh-Hant', 'zh-Hant-HK', 'zh-Hant-TW', 'en', 'x-default'}
    if hl != expected_hl:
        fail(f"[SEO Gate 3 Hreflang] {f}: missing/extra hreflang {sorted(hl)}")

    # SEO Gate 4: Zero accidental noindex on content pages
    if re.search(r'<meta\s+name="robots"\s+content="[^"]*noindex', txt, re.I):
        fail(f"[SEO Gate 4 NoIndex] {f}: accidental noindex on indexable content page!")

    # SEO Gate 5: Exactly one <h1> per page
    h1s = re.findall(r'<h1\b[^>]*>[\s\S]*?</h1>', txt, re.I)
    if len(h1s) != 1:
        fail(f"[SEO Gate 5 H1] {f}: expected 1 <h1>, found {len(h1s)}")

    # SEO Gate 6: Image Search & Zero-CLS — non-empty alt + intrinsic width/height on all images
    for m in re.finditer(r'<img\b([^>]*)>', txt, re.I):
        total_imgs += 1
        attrs = m.group(1)
        m_alt = re.search(r'\balt="([^"]*)"', attrs, re.I)
        if not m_alt or not m_alt.group(1).strip():
            fail(f"[SEO Gate 6 Image Alt] {f}: missing/empty alt on <img {attrs[:80]}>")
        if not (re.search(r'\bwidth="\d+"', attrs, re.I) and re.search(r'\bheight="\d+"', attrs, re.I)):
            fail(f"[SEO Gate 6 Image Dims] {f}: missing width/height on <img {attrs[:80]}>")

    # SEO Gate 7: Zero generic anchor text & zero broken relative internal links
    for m in re.finditer(r'<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)</a>', txt, re.I):
        href = m.group(1)
        atext = re.sub(r'<[^>]+>', '', m.group(2)).strip().lower()
        if atext in GENERIC_ANCHORS:
            fail(f"[SEO Gate 7 Anchor Text] {f}: generic anchor text '{atext}' -> {href}")
        if href.startswith(('http://', 'https://', 'mailto:', 'tel:', '#', 'javascript:')):
            continue
        clean = href.split('#', 1)[0].split('?', 1)[0]
        if not clean:
            continue
        target = clean.lstrip('/') if clean.startswith('/') else os.path.normpath(os.path.join(os.path.dirname(f), clean))
        if not (os.path.exists(target) or os.path.exists(os.path.join(target, 'index.html'))):
            fail(f"[SEO Gate 7 Broken Link] {f}: broken internal link {href}")

    # SEO Gate 8: Valid JSON-LD structured data + Atom/RSS feed auto-discovery
    ld_blocks = re.findall(r'<script\s+type="application/ld\+json"[^>]*>([\s\S]*?)</script>', txt, re.I)
    if not ld_blocks:
        fail(f"[SEO Gate 8 JSON-LD] {f}: missing JSON-LD structured data")
    for blk in ld_blocks:
        try:
            json.loads(blk)
        except Exception as e:
            fail(f"[SEO Gate 8 JSON-LD] {f}: invalid JSON-LD: {e}")
    if 'application/atom+xml' not in txt and 'application/rss+xml' not in txt:
        fail(f"[SEO Gate 8 Feed] {f}: missing RSS/Atom <link rel=alternate> auto-discovery")

# SEO Gate 9: Redirect stubs (tw/, 2026-12/) must have noindex + canonical + meta refresh
stubs = glob.glob('tw/**/*.html', recursive=True) + glob.glob('2026-12/**/*.html', recursive=True)
for st in sorted(set(stubs)):
    txt = open(st, encoding='utf-8').read()
    if 'noindex' not in txt.lower() or 'rel="canonical"' not in txt.lower():
        fail(f"[SEO Gate 9 Redirect Stub] {st}: missing noindex or canonical")

# SEO Gate 10: 100% sitemap.xml parity (zero missing, zero stale URLs) + robots.txt Sitemap directive
sm = open('sitemap.xml', encoding='utf-8').read()
sm_locs = set(re.findall(r'<loc>([^<]+)</loc>', sm))
expected_locs = {'https://tedsmandarin.ca/' + ('' if f == 'index.html' else f.replace('/index.html', '/')) for f in pages}
missing_sm = sorted(expected_locs - sm_locs)
stale_sm = sorted(sm_locs - expected_locs)
for u in missing_sm:
    fail(f"[SEO Gate 10 Sitemap] missing from sitemap.xml: {u}")
for u in stale_sm:
    fail(f"[SEO Gate 10 Sitemap] stale/non-existent URL in sitemap.xml: {u}")
robots = open('robots.txt', encoding='utf-8').read()
if 'Sitemap: https://tedsmandarin.ca/sitemap.xml' not in robots:
    fail("[SEO Gate 10 Robots] robots.txt missing Sitemap directive")

# SEO Gate 11: Southwest Airlines Point-to-Point Internal Link Graph (zero dead-end / zero orphan inner pages in <main>)
for prefix in ('', 'hk/', 'en/'):
    lang_pages = [p for p in pages if (p.startswith(prefix) if prefix else not p.startswith(('hk/', 'en/')))]
    in_g = {p: set() for p in lang_pages}
    out_g = {p: set() for p in lang_pages}
    for p in lang_pages:
        txt = open(p, encoding='utf-8').read()
        m = re.search(r'<main\b[^>]*>([\s\S]*?)</main>', txt, re.I)
        if not m:
            continue
        for href in re.findall(r'<a\b[^>]*href="([^"]+)"', m.group(1), re.I):
            if href.startswith(('http://', 'https://', 'mailto:', 'tel:', '#', 'javascript:')):
                continue
            clean = href.split('#', 1)[0].split('?', 1)[0]
            if not clean:
                continue
            t = clean.lstrip('/') if clean.startswith('/') else os.path.normpath(os.path.join(os.path.dirname(p), clean))
            if os.path.isdir(t):
                t = os.path.join(t, 'index.html')
            if t == '.':
                t = 'index.html'
            if t in in_g and t != p:
                out_g[p].add(t)
                in_g[t].add(p)
    home = prefix + 'index.html'
    for p in lang_pages:
        if p == home:
            continue
        if len(in_g[p]) < 1:
            fail(f"[SEO Gate 11 Link Graph] {p}: 0 contextual inbound links in <main> (orphan)")
        if len(out_g[p]) < 1:
            fail(f"[SEO Gate 11 Link Graph] {p}: 0 contextual outbound links in <main> (dead end)")

# SEO/GEO Gate 12: Generative Engine Optimization (Ross Hudgens & Josh Blyskal, 2027)
# Verifies zero duplicate BreadcrumbList, WebPage/Article dateModified freshness, complete org entity & program pricing offers,
# llms.txt & llms-full.txt positioning parity, AI crawler robots.txt access, and zero event speaker drift.
for f in pages:
    txt = open(f, encoding='utf-8').read()
    ld_blocks = re.findall(r'<script\s+type="application/ld\+json"[^>]*>([\s\S]*?)</script>', txt, re.I)
    all_nodes = []
    for blk in ld_blocks:
        d = json.loads(blk)
        all_nodes.extend(d.get('@graph', [d]))
    bc_count = sum(1 for n in all_nodes if n.get('@type') == 'BreadcrumbList')
    if bc_count > 1:
        fail(f"[GEO Gate 12 Dup Breadcrumb] {f}: {bc_count} BreadcrumbList nodes")
    wp_nodes = [n for n in all_nodes if n.get('@type') == 'WebPage']
    if not wp_nodes or not wp_nodes[0].get('dateModified'):
        fail(f"[GEO Gate 12 Freshness] {f}: missing WebPage dateModified")
    org_nodes = [n for n in all_nodes if n.get('@type') == 'EducationalOrganization']
    if not org_nodes or not org_nodes[0].get('description') or len(org_nodes[0].get('sameAs', [])) < 7:
        fail(f"[GEO Gate 12 Org Entity] {f}: EducationalOrganization missing description or complete sameAs")
    for n in all_nodes:
        t = n.get('@type')
        if t == 'Article' and not n.get('dateModified'):
            fail(f"[GEO Gate 12 Article Freshness] {f}: Article missing dateModified")
        if t == 'EducationalOccupationalProgram':
            offers = n.get('offers')
            if not offers or not n.get('numberOfCredits'):
                fail(f"[GEO Gate 12 Program Offers] {f}: {n.get('name')} missing offers or numberOfCredits")
        if t == 'Person':
            if not n.get('knowsAbout') or not n.get('sameAs'):
                fail(f"[GEO Gate 12 Person E-E-A-T] {f}: {n.get('name')} missing knowsAbout or sameAs")
        if t == 'Event' and '2027' in str(n.get('startDate', '')) and '葛牧之' in str(n.get('description', '')):
            fail(f"[GEO Gate 12 Event Drift] {f}: stale Spring 2027 speaker in Event JSON-LD")

for fname in ('llms.txt', 'llms-full.txt'):
    if not os.path.exists(fname):
        fail(f"[GEO Gate 12 LLMs Handbook] missing {fname}")
    else:
        lt = open(fname, encoding='utf-8').read()
        if '研究中国基督教和华人教会神学的全球学术重镇' not in lt:
            fail(f"[GEO Gate 12 LLMs Positioning] {fname} missing canonical positioning statement")

for ai_bot in ('GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', 'Google-Extended'):
    if f'User-agent: {ai_bot}' not in robots:
        fail(f"[GEO Gate 12 AI Crawlers] robots.txt missing explicit Allow for {ai_bot}")

for prog_hub in ('programs/index.html', 'hk/programs/index.html', 'en/programs/index.html'):
    pt = open(prog_hub, encoding='utf-8').read()
    if 'geo-cmp' not in pt or 'CA$561' not in pt:
        fail(f"[GEO Gate 12 Static Comparison] {prog_hub} missing static HTML program comparison table")

# AEO Gate 13: Answer Engine Optimization (Rodrigo Stockebrand, O'Reilly 2026)
# Verifies BraveBot/GoogleOther/anthropic-ai access, HowTo procedural markup on give/ & install/,
# canonical faculty Person @id + hasCredential, publications Book + ScholarlyArticle knowledge graph,
# embedded FAQPage on programs/degree/, Course CAD offers on programs/non-degree/,
# named Director authorship on 2026-11/, and zero duplicate <img> HTML attributes sitewide.
for bot in ('GoogleOther', 'anthropic-ai', 'BraveBot'):
    if f'User-agent: {bot}' not in robots:
        fail(f"[AEO Gate 13 Bot Roster] robots.txt missing explicit Allow for {bot}")

for f in pages:
    txt = open(f, encoding='utf-8').read()
    for m in re.finditer(r'<img\b([^>]*)>', txt, re.I):
        attrs = m.group(1)
        for attr in ('width', 'height', 'alt', 'src'):
            if len(re.findall(rf'\b{attr}="', attrs, re.I)) > 1:
                fail(f"[AEO Gate 13 Clean HTML] {f}: duplicate {attr} attribute on <img>")
    ld_nodes = []
    for blk in re.findall(r'<script\s+type="application/ld\+json"[^>]*>([\s\S]*?)</script>', txt, re.I):
        d = json.loads(blk)
        ld_nodes.extend(d.get('@graph', [d]))
    orgs = [n for n in ld_nodes if n.get('@type') == 'EducationalOrganization']
    if not orgs or 'https://www.wikidata.org/wiki/Q142438427' not in orgs[0].get('sameAs', []):
        fail(f"[AEO Gate 13 Wikidata Entity] {f}: EducationalOrganization.sameAs missing Wikidata Q142438427")
    po = orgs[0].get('parentOrganization', {}) if orgs else {}
    if 'https://www.wikidata.org/wiki/Q6569551' not in po.get('sameAs', []):
        fail(f"[AEO Gate 13 Parent Wikidata] {f}: parentOrganization.sameAs missing TWU Wikidata Q6569551")

def _graph_nodes(rel_path: str) -> list[dict]:
    txt = open(rel_path, encoding='utf-8').read()
    out = []
    for blk in re.findall(r'<script\s+type="application/ld\+json"[^>]*>([\s\S]*?)</script>', txt, re.I):
        d = json.loads(blk)
        out.extend(d.get('@graph', [d]))
    return out

for pref in ('', 'hk/', 'en/'):
    for proc in (f'{pref}give/index.html', f'{pref}install/index.html'):
        howtos = [n for n in _graph_nodes(proc) if n.get('@type') == 'HowTo']
        if not howtos or not howtos[0].get('step'):
            fail(f"[AEO Gate 13 HowTo] {proc}: missing HowTo schema with steps")

    fac = f'{pref}faculty/index.html'
    f_persons = [n for n in _graph_nodes(fac) if n.get('@type') == 'Person']
    if len(f_persons) < 3 or any(not p.get('@id') or not p.get('hasCredential') for p in f_persons):
        fail(f"[AEO Gate 13 Author Entity] {fac}: core faculty Person missing @id or hasCredential")

    pub = f'{pref}publications/index.html'
    p_nodes = _graph_nodes(pub)
    p_books = [n for n in p_nodes if n.get('@type') == 'Book']
    p_articles = [n for n in p_nodes if n.get('@type') == 'ScholarlyArticle']
    p_people = [n for n in p_nodes if n.get('@type') == 'Person']
    if len(p_books) < 6 or len(p_articles) < 4 or len(p_people) < 3:
        fail(f"[AEO Gate 13 Scholarly Graph] {pub}: expected >=3 Person, >=6 Book, >=4 ScholarlyArticle")

    deg = f'{pref}programs/degree/index.html'
    d_faqs = [n for n in _graph_nodes(deg) if n.get('@type') == 'FAQPage']
    if not d_faqs or len(d_faqs[0].get('mainEntity', [])) < 5:
        fail(f"[AEO Gate 13 Degree FAQ] {deg}: missing embedded FAQPage with >=5 Q&As")

    ndeg = f'{pref}programs/non-degree/index.html'
    nd_courses = [n for n in _graph_nodes(ndeg) if n.get('@type') == 'Course']
    if len(nd_courses) < 2 or any(not c.get('offers') for c in nd_courses):
        fail(f"[AEO Gate 13 Non-Degree Courses] {ndeg}: expected >=2 Course nodes with CAD offers")

    news = f'{pref}2026-11/index.html'
    n_nodes = _graph_nodes(news)
    n_arts = [n for n in n_nodes if n.get('@type') == 'Article']
    n_pers = [n for n in n_nodes if n.get('@type') == 'Person' and n.get('@id') == 'https://tedsmandarin.ca/faculty/#jordan-wang']
    auth_str = json.dumps(n_arts[0].get('author', '')) if n_arts else ''
    if not n_pers or 'jordan-wang' not in auth_str:
        fail(f"[AEO Gate 13 Named Authorship] {news}: Article author missing linked Director Person entity")

# PR / Content Gate 14: New Rules of Marketing & PR (David Meerman Scott, 8th Ed., 2022)
# Verifies zero cross-language link leaks in hk/ & en/, trilingual Atom 1.0 newsroom feeds,
# low-bandwidth brochure PDF (<= 3.5 MB), Online Newsroom filter & Media Kit,
# Faculty Expert publications cross-links, and spoken short-URL redirect stubs.
import xml.etree.ElementTree as _ET

for pref in ('hk/', 'en/'):
    for f in [p for p in pages if p.startswith(pref)]:
        txt = open(f, encoding='utf-8').read()
        for sec in ('main', 'footer'):
            m_sec = re.search(rf'<{sec}\b[^>]*>([\s\S]*?)</{sec}>', txt, re.I)
            if not m_sec:
                continue
            for href in re.findall(r'<a\b[^>]*href="([^"]+)"', m_sec.group(1), re.I):
                if href.startswith(('http://', 'https://', 'mailto:', 'tel:', '#', 'javascript:')):
                    continue
                clean = href.split('#', 1)[0].split('?', 1)[0]
                if not clean:
                    continue
                target = clean.lstrip('/') if clean.startswith('/') else os.path.normpath(os.path.join(os.path.dirname(f), clean))
                if target.startswith(('assets/', 'downloads/', '2026-11/img')):
                    continue
                if not target.startswith(pref.rstrip('/')):
                    fail(f"[PR Gate 14 Cross-Lang Leak] {f} ({sec}): {href} escapes {pref}")

for feed_f in ('feed.xml', 'hk/feed.xml', 'en/feed.xml'):
    if not os.path.isfile(feed_f):
        fail(f"[PR Gate 14 Trilingual RSS] missing {feed_f}")
    else:
        try:
            root = _ET.fromstring(open(feed_f, encoding='utf-8').read())
            entries = root.findall('{http://www.w3.org/2005/Atom}entry')
            if len(entries) < 5:
                fail(f"[PR Gate 14 Trilingual RSS] {feed_f}: expected >=5 entries (newsletters+notices), found {len(entries)}")
        except Exception as e:
            fail(f"[PR Gate 14 Trilingual RSS] {feed_f}: invalid XML: {e}")

brochure_pdf = 'downloads/teds-mandarin-admissions-brochure.pdf'
if os.path.isfile(brochure_pdf) and os.path.getsize(brochure_pdf) > 3_500_000:
    fail(f"[PR Gate 14 Low-Bandwidth PDF] {brochure_pdf} exceeds 3.5 MB ({os.path.getsize(brochure_pdf)} bytes)")

for pref in ('', 'hk/', 'en/'):
    nr = open(f'{pref}notices/index.html', encoding='utf-8').read()
    for token in ('id="nr-controls"', 'id="forum"', 'assets/newsroom.js'):
        if token not in nr:
            fail(f"[PR Gate 14 Newsroom] {pref}notices/index.html missing {token}")
    fc = open(f'{pref}faculty/index.html', encoding='utf-8').read()
    for anchor in ('../publications/#wang', '../publications/#ge', '../publications/#tong', 'topic=speaking'):
        if anchor not in fc:
            fail(f"[PR Gate 14 Faculty Expert] {pref}faculty/index.html missing {anchor}")

for short_stub in ('apply/index.html', 'info/index.html', 'forum/index.html'):
    if not os.path.isfile(short_stub):
        fail(f"[PR Gate 14 Short URL] missing {short_stub}")
    else:
        st_txt = open(short_stub, encoding='utf-8').read()
        if 'noindex' not in st_txt.lower() or 'rel="canonical"' not in st_txt.lower():
            fail(f"[PR Gate 14 Short URL] {short_stub} missing noindex or canonical")

# Gate 15: Chinese Editorial Typography Guard (zero CJK-ASCII/digit Pangu spaces across HTML text, cross-tag inline spans, visible attributes, JS UI strings & llms; standard “” quotes in ZH)
from html.parser import HTMLParser as _HTMLParser

_BLOCK_TAGS = {
    'p', 'div', 'li', 'td', 'th', 'dt', 'dd', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'br', 'tr', 'section', 'article', 'header', 'footer', 'nav', 'ul', 'ol', 'dl',
    'summary', 'option', 'button', 'label', 'figcaption', 'blockquote', 'title',
}
_CHECKED_ATTRS = {'alt', 'data-label', 'data-copied', 'placeholder', 'aria-label', 'title', 'value'}

class _VisibleTextExtractor(_HTMLParser):
    def __init__(self):
        super().__init__()
        self._skip = 0
        self.chunks = []
        self.attrs_text = []
    def handle_starttag(self, tag, attrs):
        if tag in ('script', 'style', 'svg', 'noscript', 'address'):
            self._skip += 1
        elif tag in _BLOCK_TAGS:
            self.chunks.append('\n')
        if not self._skip:
            for k, v in attrs:
                if k in _CHECKED_ATTRS and v and 'http://' not in v and 'https://' not in v and '© 2026' not in v:
                    self.attrs_text.append(f"{k}={v}")
    def handle_endtag(self, tag):
        if tag in ('script', 'style', 'svg', 'noscript', 'address') and self._skip:
            self._skip -= 1
        elif tag in _BLOCK_TAGS:
            self.chunks.append('\n')
    def handle_data(self, data):
        if not self._skip:
            self.chunks.append(data)

_pangu_re = re.compile(
    r'([\u4e00-\u9fff])[ \t\u00a0]+(?!(?:https?://|mailto:))([0-9A-Za-z%$])'
    r'|(?<!https:)(?<!http:)([0-9A-Za-z%$])[ \t\u00a0]+([\u4e00-\u9fff])'
    r'|(?<![A-Za-z])[Nn] = \d+'
)
_zh_corner_re = re.compile(r'[「」『』]')
_latin_apos_re = re.compile(r'(?<=[A-Za-z])[\u2018\u2019](?=[A-Za-z])')

for p in pages:
    if p.startswith('en/'):
        continue
    _te = _VisibleTextExtractor()
    _te.feed(open(p, encoding='utf-8').read())
    _txt = ''.join(_te.chunks)
    for _line in _txt.splitlines():
        if '© 2026' in _line:
            continue
        _pm = _pangu_re.search(_line)
        if _pm:
            _ctx = _line[max(0, _pm.start() - 8):min(len(_line), _pm.end() + 8)]
            fail(f"[Typography Gate 15 No Pangu Space] {p}: unexpected CJK/ASCII space near {_ctx!r}")
            break
    for _av in _te.attrs_text:
        _pm = _pangu_re.search(_av)
        if _pm:
            _ctx = _av[max(0, _pm.start() - 8):min(len(_av), _pm.end() + 8)]
            fail(f"[Typography Gate 15 Attr Pangu Space] {p}: unexpected CJK/ASCII space in {_ctx!r}")
            break
    import importlib.util as _iu
    _sp = _iu.spec_from_file_location('normalize_punct', 'scripts/normalize_punct.py'); _np = _iu.module_from_spec(_sp); _sp.loader.exec_module(_np)
    _raw = open(p, encoding='utf-8').read()
    if _np.fix_html(_raw) != _raw:
        fail(f"[Typography Gate 15 Latin Apostrophe] {p}: apostrophe inside a Latin word must be <span class=\"ap\">’</span> (CJK fonts draw a bare ’ full-width); run scripts/normalize_punct.py")
    elif _np.fix_page(p, _raw) != _raw:
        fail(f"[Typography Gate 15 HK Quotes] {p}: Traditional Chinese pages use 「」 and nested 『』, not “” or ‘’; run scripts/normalize_punct.py")
    if not p.startswith('hk/'):
        _cm = _zh_corner_re.search(_txt)
        if _cm:
            _ctx = _txt[max(0, _cm.start() - 8):min(len(_txt), _cm.end() + 8)].replace('\n', ' ')
            fail(f"[Typography Gate 15 ZH Quotes] {p}: use “” instead of 「」 near {_ctx!r}")

# Also enforce zero CJK/ASCII Pangu spaces in non-EN JS UI files and llms*.txt
for _js in sorted(glob.glob('assets/*.js')):
    if _js.endswith('.en.js'):
        continue
    _jstxt = open(_js, encoding='utf-8').read()
    for _li, _line in enumerate(_jstxt.splitlines(), 1):
        if '© 2026' in _line or _line.strip().startswith(('/*', '*', '//')):
            continue
        _pm = _pangu_re.search(_line)
        if _pm:
            _ctx = _line[max(0, _pm.start() - 8):min(len(_line), _pm.end() + 8)]
            fail(f"[Typography Gate 15 JS Pangu Space] {_js}:L{_li}: unexpected CJK/ASCII space near {_ctx!r}")
            break
        if re.search(r"['\"] [\u4e00-\u9fff]", _line):
            fail(f"[Typography Gate 15 JS Leading Unit Space] {_js}:L{_li}: leading space before CJK unit in {_line.strip()[:80]!r}")
            break

for _llms in ('llms.txt', 'llms-full.txt'):
    if os.path.exists(_llms):
        for _li, _line in enumerate(open(_llms, encoding='utf-8'), 1):
            if '© 2026' in _line:
                continue
            _pm = _pangu_re.search(_line)
            if _pm:
                _ctx = _line[max(0, _pm.start() - 8):min(len(_line), _pm.end() + 8)]
                fail(f"[Typography Gate 15 LLMS Pangu Space] {_llms}:L{_li}: unexpected CJK/ASCII space near {_ctx!r}")
                break

# Guard against invalid CSS `text-wrap: normal` & non-CLREQ `hanging-punctuation: allow-end`
for _css in ('assets/style.css', 'assets/style.hk.css'):
    if os.path.exists(_css):
        _csstxt = open(_css, encoding='utf-8').read()
        if re.search(r'text-wrap\s*:\s*normal\b', _csstxt):
            fail(f"[Typography Gate 15 Invalid CSS] {_css}: invalid `text-wrap: normal` (use `text-wrap: wrap`)")
        if re.search(r'hanging-punctuation\s*:\s*allow-end\b', _csstxt):
            fail(f"[Typography Gate 15 W3C CLREQ] {_css}: use `hanging-punctuation: none` per CLREQ §6.1.3")

# W3C CLREQ Gate 15: ban Japanese Katakana middle dot (U+30FB) and ASCII 6-dot ellipsis (......)
for _fp in list(pages) + sorted(glob.glob('assets/*.js')) + ['llms.txt', 'llms-full.txt']:
    if os.path.exists(_fp):
        _raw = open(_fp, encoding='utf-8').read()
        if '\u30fb' in _raw:
            fail(f"[Typography Gate 15 W3C CLREQ] {_fp}: contains Japanese Katakana middle dot U+30FB (・); use Chinese standard U+00B7 (·)")
        if _fp.endswith('.html') and not _fp.startswith('en/') and '......' in _raw:
            fail(f"[Typography Gate 15 W3C CLREQ] {_fp}: contains ASCII '......'; use standard Chinese two-em ellipsis '……'")

# Every absolute tedsmandarin.ca URL inside a page (canonical, hreflang, JSON-LD) must resolve to a file (no 404s)
for _p in pages:
    for _u in set(re.findall(r'https://tedsmandarin\.ca/([^\s"\'<>)\\?#]*)', open(_p, encoding='utf-8').read())):
        _t = _u + 'index.html' if (_u == '' or _u.endswith('/')) else _u
        if not os.path.isfile(_t) and not os.path.isfile(_t + '/index.html'):
            fail(f"[Gate 11 Broken Absolute URL] {_p}: https://tedsmandarin.ca/{_u} does not exist")

if errors:
    print(f"SEO/GEO/AEO/PR AUDIT FAILED ({len(errors)} issue(s)):")
    for e in errors:
        print("  -", e)
    sys.exit(1)

print(
    f"SEO/GEO/AEO/PR AUDIT PASSED (15/15 gates): {len(pages)} unique-title/meta/freshness pages, {total_imgs} images with alt & "
    f"intrinsic width/height, 100% hreflang/canonical/JSON-LD/trilingual-feed/GEO/AEO/PR/typography parity, {len(sm_locs)} sitemap URLs, "
    f"0 cross-lang leaks, 0 orphan/dead-end pages, 0 duplicate schemas/attrs, and 0 broken links!"
)


