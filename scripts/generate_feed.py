#!/usr/bin/env python3
"""Deterministic Atom Feed (`feed.xml`) Generator from Live Newsletter Issues.

Scans all non-redirect `YYYY-MM/index.html` newsletter issues in newest-first
order, extracts canonical headline, description, publication/modification dates,
and section headings straight from HTML & JSON-LD, and writes a valid RFC 4287
Atom 1.0 `feed.xml`.

Invoked automatically by `scripts/auto_freshness.py` whenever newsletters are
added or edited on `main`.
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
    # Skip redirect stubs (e.g. 2026-12/)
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

    # Extract concise section highlights from <main> <h2> headings (up to 6)
    highlights = []
    m_main = re.search(r"<main\b[^>]*>([\s\S]*?)</main>", txt, re.I)
    if m_main:
        for h2 in re.findall(r"<h2[^>]*>([\s\S]*?)</h2>", m_main.group(1), re.I):
            ht = clean_text(h2)
            if ht and ht not in highlights and len(ht) <= 40:
                highlights.append(ht)
            if len(highlights) >= 6:
                break

    updated_ymd = date_mod or date_pub or (slug.rstrip("/") + "-01")
    published_ymd = date_pub or updated_ymd

    summary_html = f"<p>{html.escape(desc)}</p>"
    if highlights:
        lis = "".join(f"<li>{html.escape(h)}</li>" for h in highlights)
        summary_html += f"<ul>{lis}</ul>"

    return {
        "slug": slug,
        "url": url,
        "title": title,
        "published": to_rfc3339_pt(published_ymd),
        "updated": to_rfc3339_pt(updated_ymd),
        "summary_html": summary_html,
    }


def generate_feed_xml() -> str:
    issue_files = sorted(glob.glob("20[0-9][0-9]-[0-1][0-9]/index.html"), reverse=True)
    entries = []
    for f in issue_files:
        parsed = parse_issue(f)
        if parsed:
            entries.append(parsed)

    feed_updated = entries[0]["updated"] if entries else to_rfc3339_pt("")

    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="zh-Hans">',
        (
            "<title>三一神学院中文部通讯</title>"
            f'<link href="{SITE_ORIGIN}" rel="alternate"/>'
            f'<link href="{SITE_ORIGIN}feed.xml" rel="self" type="application/atom+xml"/>'
            f"<id>{SITE_ORIGIN}</id>"
            f"<updated>{feed_updated}</updated>"
            "<author><name>西三一大学三一神学院中文部</name></author>"
        ),
    ]
    for e in entries:
        lines.append(
            "<entry>"
            f"<title>{xml_escape(e['title'])}</title>"
            f'<link href="{xml_escape(e["url"])}"/>'
            f"<id>{xml_escape(e['url'])}</id>"
            f"<published>{e['published']}</published>"
            f"<updated>{e['updated']}</updated>"
            f'<summary type="html">{xml_escape(e["summary_html"])}</summary>'
            "</entry>"
        )
    lines.append("</feed>")
    xml_text = "\n".join(lines) + "\n"

    # Validate well-formedness before writing
    ET.fromstring(xml_text)
    return xml_text


def main() -> int:
    parser = argparse.ArgumentParser(description="Compile Atom 1.0 feed.xml from live newsletter issues.")
    parser.add_argument("--dry-run", action="store_true", help="Report whether feed.xml would change without writing")
    args = parser.parse_args()

    new_xml = generate_feed_xml()
    old_xml = open("feed.xml", encoding="utf-8").read() if os.path.isfile("feed.xml") else ""
    changed = new_xml != old_xml
    if changed and not args.dry_run:
        open("feed.xml", "w", encoding="utf-8").write(new_xml)
    print(f"[generate_feed] feed.xml={'updated' if changed else 'unchanged'} ({len(new_xml)} chars)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
