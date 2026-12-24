#!/usr/bin/env python3
"""Deterministic Single-Source-of-Truth compiler for `llms-full.txt` (and `llms.txt` sync).

Reads directly from the live HTML pages and JSON-LD on disk — zero external APIs,
zero hallucination risk, zero drift. Whenever tuition, degrees, faculty, notices,
publications, FAQs, or a new newsletter issue are edited in HTML and pushed to
`main`, `.github/workflows/auto-freshness.yml` runs this compiler automatically
so ChatGPT, Claude, Gemini, and Perplexity always read ground-truth data.
"""

import argparse
import datetime
import glob
import html
import json
import os
import re
from zoneinfo import ZoneInfo

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(REPO)


def clean_text(raw: str) -> str:
    """Strip HTML tags, decode entities, normalize whitespace cleanly."""
    s = re.sub(r"<span\s+class=['\"]gap['\"]></span>", " ", raw, flags=re.I)
    s = re.sub(r"<br\s*/?>", "；", s, flags=re.I)
    s = re.sub(r"<[^>]+>", "", s)
    s = html.unescape(s).replace("\xa0", " ")
    s = re.sub(r"[ \t\r\n]+", " ", s).strip()
    s = re.sub(r"([\u4e00-\u9fff]) (?!(?:https?://|mailto:))([0-9A-Za-z%$])", r"\1\2", s)
    s = re.sub(r"(?<!https:)(?<!http:)([0-9A-Za-z%$]) ([\u4e00-\u9fff])", r"\1\2", s)
    return s


def load_jsonld_nodes(path: str) -> list[dict]:
    txt = open(path, encoding="utf-8").read()
    nodes = []
    for blk in re.findall(r'<script\s+type="application/ld\+json"[^>]*>([\s\S]*?)</script>', txt, re.I):
        try:
            data = json.loads(blk)
            nodes.extend(data.get("@graph", [data]))
        except Exception:
            pass
    return nodes


def parse_table_rows(table_html: str) -> tuple[list[str], list[list[str]]]:
    headers = []
    m_th = re.search(r"<thead[^>]*>([\s\S]*?)</thead>", table_html, re.I)
    if m_th:
        headers = [clean_text(c) for c in re.findall(r"<t[hd][^>]*>([\s\S]*?)</t[hd]>", m_th.group(1), re.I)]
    rows = []
    m_tb = re.search(r"<tbody[^>]*>([\s\S]*?)</tbody>", table_html, re.I)
    if m_tb:
        for tr in re.findall(r"<tr[^>]*>([\s\S]*?)</tr>", m_tb.group(1), re.I):
            cells = [clean_text(c) for c in re.findall(r"<t[hd][^>]*>([\s\S]*?)</t[hd]>", tr, re.I)]
            if cells:
                rows.append(cells)
    return headers, rows


def extract_programs_comparison() -> str:
    txt = open("programs/index.html", encoding="utf-8").read()
    m = re.search(r'<table\s+class="[^"]*geo-cmp[^"]*"[^>]*>([\s\S]*?)</table>', txt, re.I)
    if not m:
        return ""
    headers, rows = parse_table_rows(m.group(0))
    if not headers or not rows:
        return ""
    lines = [
        "| " + " | ".join(h.replace("|", "\\|") for h in headers) + " |",
        "| " + " | ".join("---" for _ in headers) + " |",
    ]
    for r in rows:
        lines.append("| " + " | ".join(c.replace("|", "\\|") for c in r) + " |")
    return "\n".join(lines)


def extract_degree_details() -> tuple[str, str]:
    txt = open("programs/degree/index.html", encoding="utf-8").read()
    sections_md = []
    # Split cleanly between top-level degree cards (nested <section class="ck-g"> exists inside <details>)
    starts = list(re.finditer(r'<section\s+class="card prog"[^>]*id="([^"]+)"[^>]*>', txt, re.I))
    end_bound = re.search(r'<section\s+class="pg-sec"\s+id="fees"', txt, re.I)
    end_pos = end_bound.start() if end_bound else len(txt)
    for idx, sm in enumerate(starts):
        sec_id = sm.group(1)
        nxt = starts[idx + 1].start() if idx + 1 < len(starts) else end_pos
        body = txt[sm.end():nxt]
        h2 = re.search(r"<h2[^>]*>([\s\S]*?)</h2>", body, re.I)
        en = re.search(r'<p\s+class="en"[^>]*>([\s\S]*?)</p>', body, re.I)
        for_p = re.search(r'<p\s+class="for"[^>]*>([\s\S]*?)</p>', body, re.I)
        title = clean_text(h2.group(1)) if h2 else sec_id.upper()
        en_title = f"｜{clean_text(en.group(1))}" if en else ""
        lines = [f"### {title}{en_title}"]
        if for_p:
            lines.append(f"- **定位**：{clean_text(for_p.group(1))}")
        facts = []
        for fm in re.finditer(r"<dt[^>]*>([\s\S]*?)</dt>\s*<dd[^>]*>([\s\S]*?)</dd>", body, re.I):
            facts.append(f"{clean_text(fm.group(1))}：{clean_text(fm.group(2))}")
        if facts:
            lines.append("- **核心规格**：" + "｜".join(facts))
        m_cr = re.search(r'<ul\s+class="cr"[^>]*>([\s\S]*?)</ul>', body, re.I)
        if m_cr:
            items = [clean_text(li) for li in re.findall(r"<li[^>]*>([\s\S]*?)</li>", m_cr.group(1), re.I)]
            if items:
                lines.append("- **课程结构**：" + "；".join(items) + "。")
        m_req = re.search(r"<h3>申请资格</h3>\s*<ul>([\s\S]*?)</ul>", body, re.I)
        if m_req:
            reqs = [clean_text(li) for li in re.findall(r"<li[^>]*>([\s\S]*?)</li>", m_req.group(1), re.I)]
            if reqs:
                lines.append("- **申请资格**：" + "；".join(reqs) + "。")
        sections_md.append("\n".join(lines))

    # Extract #fees tables (tuition + deadlines)
    fees_lines = []
    m_fees = re.search(r'<section\s+class="pg-sec"\s+id="fees"[^>]*>([\s\S]*?)</section>', txt, re.I)
    if m_fees:
        fb = m_fees.group(1)
        tables = re.findall(r"<table[^>]*>[\s\S]*?</table>", fb, re.I)
        if len(tables) >= 1:
            hdr, rows = parse_table_rows(tables[0])
            for r in rows:
                pairs = [f"{hdr[i]}：{r[i]}" for i in range(1, min(len(hdr), len(r)))]
                fees_lines.append(f"- **学位课程每学分参考学杂费（含杂费）**：{'；'.join(pairs)}。")
        if len(tables) >= 2:
            hdr, rows = parse_table_rows(tables[1])
            dl_items = []
            for r in rows:
                pairs = [f"{hdr[i]}{r[i]}" for i in range(1, min(len(hdr), len(r)))]
                dl_items.append(f"{r[0]}（{'／'.join(pairs)}）")
            if dl_items:
                fees_lines.append("- **申请截止日期（全年滚动录取）**：" + "；".join(dl_items) + "。")
    return "\n\n".join(sections_md), "\n".join(fees_lines)


def extract_faculty() -> str:
    txt = open("faculty/index.html", encoding="utf-8").read()
    lines = []

    # Core faculty from <ol class="fc">
    m_core = re.search(r'<ol\s+class="fc"[^>]*>([\s\S]*?)</ol>', txt, re.I)
    if m_core:
        lines.append("### 核心教师｜Core Faculty")
        for li in re.findall(r"<li[^>]*>([\s\S]*?)</li>", m_core.group(1), re.I):
            em = re.search(r"<em[^>]*>([\s\S]*?)</em>", li, re.I)
            it = re.search(r"<i[^>]*>([\s\S]*?)</i>", li, re.I)
            b = re.search(r"<b[^>]*>([\s\S]*?)</b>", li, re.I)
            sp_deg = re.findall(r"<span>([\s\S]*?)</span>", li, re.I)
            sp_tags = re.findall(r'<span\s+class="fc-tag"[^>]*>([\s\S]*?)</span>', li, re.I)
            href = re.search(r'href="([^"]+)"', b.group(1), re.I) if b else None
            name = clean_text(b.group(1)) if b else ""
            role_parts = [clean_text(x.group(1)) for x in (em, it) if x and clean_text(x.group(1))]
            degree = clean_text(sp_deg[0]) if sp_deg else ""
            topics = "、".join(clean_text(t) for t in sp_tags if clean_text(t))
            link_str = f"（TWU教师页：{href.group(1)}）" if href else ""
            role_str = "、".join(role_parts)
            detail_parts = [x for x in (role_str, degree, f"研究与演讲领域：{topics}" if topics else "") if x]
            detail = "，".join(detail_parts)
            if name:
                lines.append(f"- **{name}**：{detail}{link_str}")

    # Current-term adjunct faculty from <section ... id="adjunct">
    m_adj = re.search(r'<section[^>]*id="adjunct"[^>]*>([\s\S]*?)</section>', txt, re.I)
    if m_adj:
        ab = m_adj.group(1)
        m_term = re.search(r"<h3[^>]*>([\s\S]*?)</h3>", ab, re.I)
        m_ul = re.search(r'<ul\s+class="fa"[^>]*>([\s\S]*?)</ul>', ab, re.I)
        if m_ul:
            term_title = clean_text(m_term.group(1)) if m_term else "近期兼任教师"
            lines.append(f"\n### 兼任教师（{term_title}）｜Visiting & Adjunct Faculty")
            for li in re.findall(r"<li[^>]*>([\s\S]*?)</li>", m_ul.group(1), re.I):
                b = re.search(r"<b[^>]*>([\s\S]*?)</b>", li, re.I)
                who = re.search(r'<div\s+class="fa-who"[^>]*>([\s\S]*?)</div>', li, re.I)
                crs = re.search(r'<div\s+class="fa-course"[^>]*>([\s\S]*?)</div>', li, re.I)
                name = clean_text(b.group(1)) if b else ""
                deg = ""
                if who:
                    sps = re.findall(r"<span[^>]*>([\s\S]*?)</span>", who.group(1), re.I)
                    if sps:
                        deg = clean_text(sps[-1])
                course = clean_text(crs.group(1)) if crs else ""
                if name:
                    info = "，".join(x for x in (deg, f"授课：{course}" if course else "") if x)
                    lines.append(f"- **{name}**：{info}")

    return "\n".join(lines)


def find_latest_newsletter() -> tuple[str, str, str, list[dict]]:
    """Find newest YYYY-MM/index.html issue and extract its Article & Event JSON-LD."""
    issues = sorted(
        d for d in glob.glob("20[0-9][0-9]-[0-1][0-9]/index.html")
        if not d.startswith("2026-12/")
    )
    if not issues:
        return "", "", "", []
    latest = issues[-1]
    slug = latest.replace("/index.html", "/")
    url = f"https://tedsmandarin.ca/{slug}"
    nodes = load_jsonld_nodes(latest)
    headline, desc = "", ""
    events = []
    for n in nodes:
        if n.get("@type") == "Article":
            headline = n.get("headline") or n.get("name") or slug
            desc = n.get("description") or ""
        elif n.get("@type") == "Event":
            events.append(n)
    return url, headline, desc, events


def extract_notices() -> str:
    txt = open("notices/index.html", encoding="utf-8").read()
    items = []
    for art in re.findall(r"<article\s+class=\"notice[^\"]*\"[^>]*>([\s\S]*?)</article>", txt, re.I):
        h = re.search(r"<h[23][^>]*>([\s\S]*?)</h[23]>", art, re.I)
        p = re.search(r"<p[^>]*>([\s\S]*?)</p>", art, re.I)
        tag = re.search(r'<span\s+class="tag"[^>]*>([\s\S]*?)</span>', art, re.I)
        title = clean_text(h.group(1)) if h else ""
        body = clean_text(p.group(1)) if p else ""
        tag_s = f"[{clean_text(tag.group(1))}] " if tag else ""
        if title:
            items.append(f"- {tag_s}**{title}**：{body}")
    return "\n".join(items)


def extract_publications_summary() -> str:
    txt = open("publications/index.html", encoding="utf-8").read()
    lines = []
    for sec in re.finditer(r'<section\s+class="pg-sec"\s+id="([^"]+)"[^>]*>([\s\S]*?)</section>', txt, re.I):
        body = sec.group(2)
        h2 = re.search(r"<h2[^>]*>([\s\S]*?)</h2>", body, re.I)
        who = clean_text(h2.group(1)) if h2 else sec.group(1)
        books = [clean_text(x) for x in re.findall(r'<li\s+class="pub"[^>]*>[\s\S]*?<h3>([\s\S]*?)</h3>', body, re.I)]
        paper_items = []
        for ol in re.findall(r'<ol\s+class="papers"[^>]*>([\s\S]*?)</ol>', body, re.I):
            paper_items.extend(clean_text(li) for li in re.findall(r"<li[^>]*>([\s\S]*?)</li>", ol, re.I))
        parts = []
        if books:
            parts.append(f"专著{len(books)}部（{'、'.join(books[:4])}）")
        if paper_items:
            parts.append(f"收录学术论文／书评／文章{len(paper_items)}篇（代表作：{paper_items[0]}）")
        if parts:
            lines.append(f"- **{who}**：{'；'.join(parts)}")
    return "\n".join(lines)


def extract_key_faqs() -> str:
    nodes = load_jsonld_nodes("about/index.html")
    qa_list = []
    for n in nodes:
        if n.get("@type") == "FAQPage":
            qa_list = n.get("mainEntity", [])
            break
    if not qa_list:
        return ""

    # Pick high-intent AI query-fan-out questions dynamically by keyword matching
    targets = [
        "什么关系",
        "承认",
        "雅思",
        "线上",
        "学费",
        "奖助学金",
        "转学分",
        "学生签证",
    ]
    selected = []
    used = set()
    for kw in targets:
        for idx, qa in enumerate(qa_list):
            if idx in used:
                continue
            q = qa.get("name", "")
            a = qa.get("acceptedAnswer", {}).get("text", "")
            if kw in q and a:
                used.add(idx)
                a_clean = re.sub(r"\s+", " ", a).strip()
                if len(a_clean) > 400:
                    a_clean = a_clean[:397].rstrip("，、； ") + "…"
                selected.append(f"- **Q：{q}**\n  A：{a_clean}")
                break
    return "\n".join(selected)


def compile_llms_full(today: str) -> str:
    home_zh = load_jsonld_nodes("index.html")
    home_en = load_jsonld_nodes("en/index.html")
    org_zh = next((n for n in home_zh if n.get("@type") == "EducationalOrganization"), {})
    org_en = next((n for n in home_en if n.get("@type") == "EducationalOrganization"), {})

    desc_zh = org_zh.get("description", "")
    desc_en = org_en.get("description", "")

    comp_table = extract_programs_comparison()
    degree_md, fees_md = extract_degree_details()
    faculty_md = extract_faculty()
    nl_url, nl_headline, nl_desc, nl_events = find_latest_newsletter()
    notices_md = extract_notices()
    pubs_md = extract_publications_summary()
    faq_md = extract_key_faqs()

    events_lines = []
    for ev in nl_events:
        ename = ev.get("name", "")
        edesc = ev.get("description", "")
        edate = ev.get("startDate", "")[:10]
        if ename:
            events_lines.append(f"- **{edate}｜{ename}**：{edesc}")
    events_md = "\n".join(events_lines)

    out = f"""# 西三一大学三一神学院中文部｜三一神學院中文部｜TEDS Mandarin Theology Program — Full Reference Handbook

Canonical URL: https://tedsmandarin.ca/
Traditional Chinese: https://tedsmandarin.ca/hk/
English: https://tedsmandarin.ca/en/
Last Updated: {today}
Auto-Compiled From Live Site HTML & Structured Data (Zero-Drift Single Source of Truth)

---

## 1. 机构简介与学术定位｜Institutional Identity & Positioning
- **机构全称**：西三一大学三一神学院中文部 / 西三一大學三一神學院中文部（简称：三一神学院中文部 / 三一神學院中文部）
- **English Name**: TEDS Mandarin Theology Program, Trinity Evangelical Divinity School (TEDS), Trinity Western University (TWU)
- **核心异象与定位**：为中国，为华人，为基督（For China, For the Chinese, For Christ）——培养牧者、神学教育工作者、基督徒学者、文化宣教士与平信徒领袖；**致力于成为研究中国基督教和华人教会神学的全球学术重镇**（a leading global center for the study of Chinese Christianity and Chinese ecclesial theology）。
- **官方一句话简介（One-Liner）**：许多蒙召服事中国教会与海外华人教会的弟兄姐妹，渴望扎实的北美正统神学训练，却受限于英文门槛或跨国搬迁；西三一大学三一神学院中文部提供美加神学院协会（ATS）认证的全中文硕士课程，支持线上或赴温哥华修读，让您以母语深化信仰，长远有效地服事中国教会与海外华人教会。
- **Official One-Liner (EN)**: Many brothers and sisters called to serve churches in China and Chinese churches worldwide long for rigorous, orthodox North American theological training yet face English-language barriers or the challenge of relocating abroad. The TEDS Mandarin Theology Program at Trinity Western University offers ATS-accredited master’s degrees taught fully in Mandarin—online or in Vancouver—so you can deepen your faith in your native language and serve Chinese churches effectively for the long term.
- **中文简介**：{desc_zh}
- **English Overview**: {desc_en}
- **官方认证与资质**：
  - 所有学位课程获**美加神学院协会（Association of Theological Schools, ATS）**正式认证（https://www.ats.edu/member-schools/trinity-evangelical-divinity-school-at-trinity-western-university）。
  - 西三一大学为加拿大联邦政府指定教育机构（**DLI编号：O19347055392**），国际学位生可申请加拿大学习许可（Study Permit）赴大温哥华地区线下修读。
- **权威知识图谱实体（Wikidata）**：
  - 三一神学院中文部（TEDS Mandarin Theology Program）：https://www.wikidata.org/wiki/Q142438427
  - 母校西三一大学（Trinity Western University）：https://www.wikidata.org/wiki/Q6569551
- **语言与修读模式**：全普通话授课与研讨、中文学术写作，**无须提交雅思（IELTS）／托福（TOEFL）等英文成绩**；所有课程均支持**线上修读或温哥华面授**。

---

## 2. 全课程一览对比表｜Programs Quick Comparison Matrix
课程总览与交互式学费试算器：https://tedsmandarin.ca/programs/ （繁體：https://tedsmandarin.ca/hk/programs/ ｜ EN：https://tedsmandarin.ca/en/programs/ ）

{comp_table}

---

## 3. 学位课程详情、学杂费与申请截止日期｜Degree Programs, Tuition & Deadlines
完整学位课程表：https://tedsmandarin.ca/programs/degree/ （繁體：https://tedsmandarin.ca/hk/programs/degree/ ｜ EN：https://tedsmandarin.ca/en/programs/degree/ ）

{degree_md}

### 学杂费与申请截止日期｜Tuition, Fees & Application Deadlines
{fees_md}
- **非学位课程（单科修读与旁听）**：https://tedsmandarin.ca/programs/non-degree/
- **粤语圣经证书课程（与香港播道神学院合办）**：https://tedsmandarin.ca/programs/cantonese/ （查询：cantonese.teds@twu.ca）
- **在线申请入口**：https://www.twu.ca/apply-twu
- **奖助学金总览（项目、条件与申请流程）**：https://tedsmandarin.ca/programs/scholarships/ （繁體：https://tedsmandarin.ca/hk/programs/scholarships/ ｜ EN：https://tedsmandarin.ca/en/programs/scholarships/ ）
- **奉献支持**：https://tedsmandarin.ca/give/ ｜完整57项常见问题：https://tedsmandarin.ca/about/

---

## 4. 师资团队｜Faculty
完整师资名录：https://tedsmandarin.ca/faculty/ （繁體：https://tedsmandarin.ca/hk/faculty/ ｜ EN：https://tedsmandarin.ca/en/faculty/ ）

{faculty_md}

---

## 5. 学术出版概览｜Selected Academic Publications
完整出版清单：https://tedsmandarin.ca/publications/ （繁體：https://tedsmandarin.ca/hk/publications/ ｜ EN：https://tedsmandarin.ca/en/publications/ ）

{pubs_md}

---

## 6. 最新消息、活动与最新一期通讯｜Announcements, Events & Latest Newsletter
- **最新一期通讯**：[{nl_headline}]({nl_url}) — {nl_desc}
- **最新消息总览**：https://tedsmandarin.ca/notices/

### 近期重要活动｜Upcoming & Featured Events
{events_md}

### 最新公告摘要｜Announcements Digest
{notices_md}

---

## 7. 高频常见问题快答｜Key Frequently Asked Questions (From 57-Item Official FAQ)
完整57项问答：https://tedsmandarin.ca/about/ （繁體：https://tedsmandarin.ca/hk/about/ ｜ EN：https://tedsmandarin.ca/en/about/ ）

{faq_md}

---

## 8. 校区地址、下载专区与联络方式｜Campuses, Downloads & Contact
- **普通话课程咨询**：mandarin.teds@twu.ca
- **粤语课程与公开讲座咨询**：cantonese.teds@twu.ca
- **在线留言表单**：https://tedsmandarin.ca/contact/
- **下载专区（招生简章、课表、课程进度清单与《2026届毕业感言》PDF）**：https://tedsmandarin.ca/downloads/
- **列治文校区（Richmond Campus）**：Room 321, 3rd Floor, City Centre Community Centre, 5900 Minoru Boulevard, Richmond, BC V6X 0L9, Canada
- **兰里校区（Langley Campus）**：Room 162, Fosmark Centre, 22500 University Drive, Langley, BC V2Y 1Y1, Canada
- **YouTube频道（三一论坛）**：https://www.youtube.com/@twuteds
- **官方母校页面**：https://www.twu.ca/academics/trinity-evangelical-divinity-school
"""
    return out.strip() + "\n"


def sync_llms_txt(today: str, dry_run: bool) -> bool:
    """Keep llms.txt Last Updated date & latest newsletter link synced with live site."""
    path = "llms.txt"
    if not os.path.isfile(path):
        return False
    old = open(path, encoding="utf-8").read()
    new = re.sub(r"(\*\*最后更新 / Last Updated\*\*：)\d{4}-\d{2}-\d{2}", rf"\g<1>{today}", old)

    nl_url, nl_headline, _, _ = find_latest_newsletter()
    if nl_url and nl_headline:
        slug = nl_url.replace("https://tedsmandarin.ca/", "")
        nl_line = (
            f"- [最新一期通讯：{nl_headline}]({nl_url}) | "
            f"[繁體](https://tedsmandarin.ca/hk/{slug}) | "
            f"[EN](https://tedsmandarin.ca/en/{slug})"
        )
        new = re.sub(r"^- \[最新一期通讯：[^\n]+$", nl_line, new, flags=re.M)

    if new != old:
        if not dry_run:
            open(path, "w", encoding="utf-8").write(new)
        return True
    return False


def main() -> int:
    parser = argparse.ArgumentParser(description="Compile llms-full.txt deterministically from live HTML pages.")
    parser.add_argument("--date", default="", help="Override YYYY-MM-DD date (defaults to America/Vancouver today)")
    parser.add_argument("--dry-run", action="store_true", help="Check if output would change without writing")
    args = parser.parse_args()

    today = args.date or datetime.datetime.now(ZoneInfo("America/Vancouver")).strftime("%Y-%m-%d")
    compiled = compile_llms_full(today)

    old_full = open("llms-full.txt", encoding="utf-8").read() if os.path.isfile("llms-full.txt") else ""
    full_changed = compiled != old_full
    if full_changed and not args.dry_run:
        open("llms-full.txt", "w", encoding="utf-8").write(compiled)

    txt_changed = sync_llms_txt(today, args.dry_run)
    print(
        f"[generate_llms_full] date={today}, llms-full.txt={'updated' if full_changed else 'unchanged'} "
        f"({len(compiled)} chars), llms.txt={'updated' if txt_changed else 'unchanged'}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
