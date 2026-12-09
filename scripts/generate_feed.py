#!/usr/bin/env python3
"""Deterministic Trilingual Atom 1.0 Feed Generator (`feed.xml`, `hk/feed.xml`, `en/feed.xml`).

Grounded in David Meerman Scott, *The New Rules of Marketing and PR* (8th Ed., Ch. 17 & 18):
syndicates BOTH newsletter issues (`YYYY-MM/index.html`) AND live Online Newsroom
announcements (`notices/index.html`) across all three languages (`zh-Hans`, `zh-Hant`, `en`)
so RSS readers, journalists, pastors, and AI/search aggregators stay synced automatically.

Invoked automatically by `scripts/auto_freshness.py` whenever newsletters or notices change.
"""

import argparse
import datetime
import glob
import html
import json
import os
import re
import xml.etree.ElementTree as ET
from zoneinfo import ZoneInfo

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(REPO)

SITE_ORIGIN = "https://tedsmandarin.ca/"

LOCALES = (
    {
        "code": "zh",
        "prefix": "",
        "xml_lang": "zh-Hans",
        "feed_path": "feed.xml",
        "title": "三一神学院中文部｜最新消息与通讯",
        "author": "西三一大学三一神学院中文部",
        "notice_prefix": "最新消息",
    },
    {
        "code": "hk",
        "prefix": "hk/",
        "xml_lang": "zh-Hant",
        "feed_path": "hk/feed.xml",
        "title": "三一神學院中文部｜最新訊息與通訊",
        "author": "西三一大學三一神學院中文部",
        "notice_prefix": "最新訊息",
    },
    {
        "code": "en",
        "prefix": "en/",
        "xml_lang": "en",
        "feed_path": "en/feed.xml",
        "title": "TEDS Mandarin Theology Program — Newsroom & Newsletters",
        "author": "TEDS Mandarin Theology Program, Trinity Western University",
        "notice_prefix": "Newsroom",
    },
)


def clean_text(raw: str) -> str:
    s = re.sub(r"<[^>]+>", "", raw)
    s = html.unescape(s).replace("\xa0", " ")
    return re.sub(r"\s+", " ", s).strip()


def to_rfc3339_pt(ymd: str) -> str:
    """Convert YYYY-MM-DD to RFC 3339 timestamp with accurate America/Vancouver offset."""
    try:
        d = datetime.date.fromisoformat(ymd[:10])
    except Exception:
        d = datetime.datetime.now(ZoneInfo("America/Vancouver")).date()
    dt = datetime.datetime(d.year, d.month, d.day, 0, 0, 0, tzinfo=ZoneInfo("America/Vancouver"))
    return dt.isoformat()


def xml_escape(s: str) -> str:
    return (
        s.replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
        .replace('"', "&quot;")
    )


def parse_issue(path: str) -> dict | None:
    txt = open(path, encoding="utf-8").read()
    if re.search(r'<meta\s+http-equiv="refresh"|<meta\s+name="robots"\s+content="[^"]*noindex', txt, re.I):
        return None

    slug = path.replace("/index.html", "/")
    url = SITE_ORIGIN + slug

    title = ""
    desc = ""
    date_pub = ""
    date_mod = ""

    for blk in re.findall(r'<script\s+type="application/ld\+json"[^>]*>([\s\S]*?)</script>', txt, re.I):
        try:
            data = json.loads(blk)
        except Exception:
            continue
        for node in data.get("@graph", [data]):
            t = node.get("@type")
            if t == "Article":
                title = title or str(node.get("headline") or node.get("name") or "")
                desc = desc or str(node.get("description") or "")
                date_pub = date_pub or str(node.get("datePublished") or "")
                date_mod = date_mod or str(node.get("dateModified") or "")
            elif t == "WebPage" and not date_mod and node.get("dateModified"):
                date_mod = str(node["dateModified"])

    if not title:
        m = re.search(r"<h1[^>]*>([\s\S]*?)</h1>", txt, re.I) or re.search(r"<title>([^<]+)</title>", txt, re.I)
        title = clean_text(m.group(1)) if m else slug.rstrip("/")
    if not desc:
        m = re.search(r'<meta\s+name="description"\s+content="([^"]+)"', txt, re.I)
        desc = clean_text(m.group(1)) if m else title

    highlights = []
    m_main = re.search(r"<main\b[^>]*>([\s\S]*?)</main>", txt, re.I)
    if m_main:
        for h2 in re.findall(r"<h2[^>]*>([\s\S]*?)</h2>", m_main.group(1), re.I):
            ht = clean_text(h2)
            if ht and ht not in highlights and len(ht) <= 48:
                highlights.append(ht)
            if len(highlights) >= 6:
                break

    updated_ymd = date_mod or date_pub or "2026-11-30"
    published_ymd = date_pub or updated_ymd

    summary_html = f"<p>{html.escape(desc)}</p>"
    if highlights:
        lis = "".join(f"<li>{html.escape(h)}</li>" for h in highlights)
        summary_html += f"<ul>{lis}</ul>"

    return {
        "url": url,
        "id": url,
        "title": title,
        "published": to_rfc3339_pt(published_ymd),
        "updated": to_rfc3339_pt(updated_ymd),
        "sort_key": (updated_ymd, 2, url),
        "summary_html": summary_html,
    }


def parse_notices(prefix: str, notice_prefix: str) -> list[dict]:
    path = f"{prefix}notices/index.html"
    if not os.path.isfile(path):
        return []
    txt = open(path, encoding="utf-8").read()

    page_mod = ""
    for blk in re.findall(r'<script\s+type="application/ld\+json"[^>]*>([\s\S]*?)</script>', txt, re.I):
        try:
            data = json.loads(blk)
        except Exception:
            continue
        for node in data.get("@graph", [data]):
            if node.get("@type") == "WebPage" and node.get("dateModified"):
                page_mod = str(node["dateModified"])
                break

    base_url = f"{SITE_ORIGIN}{prefix}notices/"
    out = []
    for idx, m in enumerate(
        re.finditer(r'<article\s+class="notice[^"]*"([^>]*)>([\s\S]*?)</article>', txt, re.I),
        start=1,
    ):
        attrs, body = m.group(1), m.group(2)
        m_id = re.search(r'\bid="([^"]+)"', attrs, re.I)
        anchor = m_id.group(1) if m_id else f"notice-{idx}"
        m_tag = re.search(r'<span\s+class="tag"[^>]*>([\s\S]*?)</span>', body, re.I)
        m_h = re.search(r"<h[23][^>]*>([\s\S]*?)</h[23]>", body, re.I)
        m_p = re.search(r"<p[^>]*>([\s\S]*?)</p>", body, re.I)
        if not m_h:
            continue
        tag = clean_text(m_tag.group(1)) if m_tag else notice_prefix
        heading = clean_text(m_h.group(1))
        desc = clean_text(m_p.group(1)) if m_p else heading
        ymd = page_mod or "2026-12-09"
        entry_url = f"{base_url}#{anchor}"
        out.append(
            {
                "url": entry_url,
                "id": entry_url,
                "title": f"[{tag}] {heading}",
                "published": to_rfc3339_pt(ymd),
                "updated": to_rfc3339_pt(ymd),
                "sort_key": (ymd, 1, f"{idx:02d}"),
                "summary_html": f"<p>{html.escape(desc)}</p>",
            }
        )
    return out


def generate_locale_feed(loc: dict) -> str:
    prefix = loc["prefix"]
    issue_files = sorted(glob.glob(f"{prefix}20[0-9][0-9]-[0-1][0-9]/index.html"), reverse=True)
    entries = []
    for f in issue_files:
        parsed = parse_issue(f)
        if parsed:
            entries.append(parsed)
    entries.extend(parse_notices(prefix, loc["notice_prefix"]))
    entries.sort(key=lambda e: e["sort_key"], reverse=True)

    feed_updated = entries[0]["updated"] if entries else to_rfc3339_pt("")
    alt_url = SITE_ORIGIN + prefix
    self_url = SITE_ORIGIN + loc["feed_path"]

    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        f'<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="{loc["xml_lang"]}">',
        (
            f"<title>{xml_escape(loc['title'])}</title>"
            f'<link href="{alt_url}" rel="alternate"/>'
            f'<link href="{self_url}" rel="self" type="application/atom+xml"/>'
            f"<id>{alt_url}</id>"
            f"<updated>{feed_updated}</updated>"
            f"<author><name>{xml_escape(loc['author'])}</name></author>"
        ),
    ]
    for e in entries:
        lines.append(
            "<entry>"
            f"<title>{xml_escape(e['title'])}</title>"
            f'<link href="{xml_escape(e["url"])}"/>'
            f"<id>{xml_escape(e['id'])}</id>"
            f"<published>{e['published']}</published>"
            f"<updated>{e['updated']}</updated>"
            f'<summary type="html">{xml_escape(e["summary_html"])}</summary>'
            "</entry>"
        )
    lines.append("</feed>")
    xml_text = "\n".join(lines) + "\n"
    ET.fromstring(xml_text)
    return xml_text


def main() -> int:
    parser = argparse.ArgumentParser(description="Compile trilingual Atom 1.0 feeds from newsletters & notices.")
    parser.add_argument("--dry-run", action="store_true", help="Report whether feeds would change without writing")
    args = parser.parse_args()

    summary = []
    for loc in LOCALES:
        fp = loc["feed_path"]
        new_xml = generate_locale_feed(loc)
        old_xml = open(fp, encoding="utf-8").read() if os.path.isfile(fp) else ""
        changed = new_xml != old_xml
        if changed and not args.dry_run:
            open(fp, "w", encoding="utf-8").write(new_xml)
        summary.append(f"{fp}={'updated' if changed else 'unchanged'} ({len(new_xml)}c)")
    print("[generate_feed] " + ", ".join(summary))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
