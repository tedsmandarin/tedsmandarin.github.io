#!/usr/bin/env python3
"""Automated GEO Freshness, Sitemap, LLMs Handbook & SRI Synchronizer.

Triggered automatically by `.github/workflows/auto-freshness.yml` whenever pages
or assets are edited on `main` (or invoked manually locally).

What it automates (strictly following Hudgens & Blyskal's freshness principle —
ONLY updating timestamps on pages that genuinely changed, never faking dates):
1. Syncs `assets/style.css` <-> `assets/style.hk.css` parity if one was edited.
2. Refreshes SHA-384 SRI hashes (`scripts/update_sri.py`) if any CSS/JS changed.
3. Updates JSON-LD `WebPage.dateModified` (and `Article.dateModified` if present)
   ONLY on substantively modified content HTML pages (using America/Vancouver date).
4. Syncs `sitemap.xml`: updates `<lastmod>` ONLY for modified pages, adds newly
   created content pages (with 6-tag hreflang cluster), and prunes deleted pages.
5. Refreshes the `Last Updated` date in `llms.txt` and `llms-full.txt` when any
   content page or handbook changed.
"""

import argparse
import datetime
import glob
import json
import os
import re
import shutil
import subprocess
import sys
from zoneinfo import ZoneInfo

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(REPO)

SKIP_PREFIXES = ("google", "tw/", "2026-12/", "hk/2026-12/", "en/2026-12/", "apply/", "info/", "forum/", "fit/")
SITE_ORIGIN = "https://tedsmandarin.ca/"


def is_content_page(path: str) -> bool:
    if not path.endswith(".html"):
        return False
    if path.startswith(SKIP_PREFIXES) or "404" in path:
        return False
    return os.path.isfile(path)


def page_to_url(path: str) -> str:
    rel = "" if path == "index.html" else path.replace("/index.html", "/")
    return SITE_ORIGIN + rel


def base_slug(path: str) -> str:
    """Return language-neutral trailing path segment (e.g. 'notices/' or '')."""
    rel = "" if path == "index.html" else path.replace("/index.html", "/")
    for pref in ("hk/", "en/"):
        if rel.startswith(pref):
            return rel[len(pref):]
    return rel


def get_changed_files(before: str, after: str) -> list[str]:
    if not before or set(before) == {"0"}:
        cmd = ["git", "diff-tree", "--no-commit-id", "--name-only", "-r", after]
    else:
        cmd = ["git", "diff", "--name-only", f"{before}..{after}"]
    res = subprocess.run(cmd, capture_output=True, text=True, check=False)
    if res.returncode != 0:
        # Fallback to single parent diff if shallow clone lacks `before`
        res = subprocess.run(
            ["git", "diff", "--name-only", "HEAD~1..HEAD"],
            capture_output=True,
            text=True,
            check=False,
        )
    return [line.strip() for line in res.stdout.splitlines() if line.strip()]


def update_page_date_modified(path: str, today: str, dry_run: bool) -> bool:
    txt = open(path, encoding="utf-8").read()
    changed = False

    def repl_ld(m: re.Match) -> str:
        nonlocal changed
        raw = m.group(1)
        try:
            data = json.loads(raw)
        except Exception:
            return m.group(0)
        nodes = data.get("@graph", [data])
        block_changed = False
        for node in nodes:
            t = node.get("@type")
            if t in ("WebPage", "Article"):
                if node.get("dateModified") != today:
                    node["dateModified"] = today
                    block_changed = True
        if not block_changed:
            return m.group(0)
        changed = True
        dumped = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
        return f'<script type="application/ld+json">{dumped}</script>'

    new_txt = re.sub(
        r'<script\s+type="application/ld\+json"[^>]*>([\s\S]*?)</script>',
        repl_ld,
        txt,
        flags=re.I,
    )
    if changed and new_txt != txt:
        if not dry_run:
            open(path, "w", encoding="utf-8").write(new_txt)
        return True
    return False


def build_sitemap_entry(url: str, path: str, today: str) -> str:
    slug = base_slug(path)
    zh_u = SITE_ORIGIN + slug
    hk_u = SITE_ORIGIN + "hk/" + slug
    en_u = SITE_ORIGIN + "en/" + slug
    changefreq = "weekly" if slug in ("", "notices/") else "monthly"
    priority = "1.0" if slug == "" else ("0.9" if slug in ("notices/", "programs/", "programs/degree/") else "0.7")
    return (
        f'<url><loc>{url}</loc><lastmod>{today}</lastmod>'
        f'<changefreq>{changefreq}</changefreq><priority>{priority}</priority>'
        f'<xhtml:link rel="alternate" hreflang="zh-Hans" href="{zh_u}"/>'
        f'<xhtml:link rel="alternate" hreflang="zh-Hant" href="{hk_u}"/>'
        f'<xhtml:link rel="alternate" hreflang="zh-Hant-HK" href="{hk_u}"/>'
        f'<xhtml:link rel="alternate" hreflang="zh-Hant-TW" href="{hk_u}"/>'
        f'<xhtml:link rel="alternate" hreflang="en" href="{en_u}"/>'
        f'<xhtml:link rel="alternate" hreflang="x-default" href="{zh_u}"/></url>'
    )


def sync_sitemap(changed_urls: set[str], today: str, dry_run: bool) -> bool:
    sm_path = "sitemap.xml"
    lines = open(sm_path, encoding="utf-8").read().splitlines()
    all_pages = [f for f in sorted(glob.glob("**/*.html", recursive=True)) if is_content_page(f)]
    expected_map = {page_to_url(f): f for f in all_pages}

    new_lines = []
    seen_urls = set()
    modified = False

    for line in lines:
        m = re.search(r"<loc>([^<]+)</loc>", line)
        if not m:
            if line.strip() == "</urlset>":
                continue  # append cleanly at end after any new URLs
            new_lines.append(line)
            continue
        loc = m.group(1).strip()
        if loc not in expected_map:
            modified = True  # prune deleted page
            continue
        seen_urls.add(loc)
        if loc in changed_urls:
            updated = re.sub(r"<lastmod>[^<]*</lastmod>", f"<lastmod>{today}</lastmod>", line)
            if updated != line:
                modified = True
            new_lines.append(updated)
        else:
            new_lines.append(line)

    for url, path in expected_map.items():
        if url not in seen_urls:
            new_lines.append(build_sitemap_entry(url, path, today))
            modified = True

    new_lines.append("</urlset>")
    new_content = "\n".join(new_lines) + "\n"
    old_content = open(sm_path, encoding="utf-8").read()
    if modified or new_content != old_content:
        if not dry_run:
            open(sm_path, "w", encoding="utf-8").write(new_content)
        return True
    return False


def sync_llms_dates(today: str, dry_run: bool) -> list[str]:
    touched = []
    # llms.txt
    if os.path.isfile("llms.txt"):
        t = open("llms.txt", encoding="utf-8").read()
        nt = re.sub(
            r"(\*\*最后更新 / Last Updated\*\*：)\d{4}-\d{2}-\d{2}",
            rf"\g<1>{today}",
            t,
        )
        if nt != t:
            if not dry_run:
                open("llms.txt", "w", encoding="utf-8").write(nt)
            touched.append("llms.txt")
    # llms-full.txt
    if os.path.isfile("llms-full.txt"):
        t = open("llms-full.txt", encoding="utf-8").read()
        nt = re.sub(r"(Last Updated:\s*)\d{4}-\d{2}-\d{2}", rf"\g<1>{today}", t)
        if nt != t:
            if not dry_run:
                open("llms-full.txt", "w", encoding="utf-8").write(nt)
            touched.append("llms-full.txt")
    return touched


def main() -> int:
    parser = argparse.ArgumentParser(description="Auto-sync GEO freshness, sitemap, llms dates, and SRI hashes.")
    parser.add_argument("--before", default="", help="Previous git commit SHA")
    parser.add_argument("--after", default="HEAD", help="Current git commit SHA")
    parser.add_argument("--files", nargs="*", help="Explicit list of changed files (overrides git diff)")
    parser.add_argument("--date", default="", help="Override YYYY-MM-DD date (defaults to America/Vancouver today)")
    parser.add_argument("--dry-run", action="store_true", help="Report planned actions without modifying files")
    args = parser.parse_args()

    today = args.date or datetime.datetime.now(ZoneInfo("America/Vancouver")).strftime("%Y-%m-%d")
    changed_files = args.files if args.files is not None else get_changed_files(args.before, args.after)
    changed_set = set(changed_files)

    print(f"[auto_freshness] date={today}, inspected {len(changed_files)} changed file(s)")

    # 1. Sync style.css <-> style.hk.css parity if only one changed
    css_changed = False
    if "assets/style.css" in changed_set and "assets/style.hk.css" not in changed_set:
        if open("assets/style.css", "rb").read() != open("assets/style.hk.css", "rb").read():
            print("[auto_freshness] syncing assets/style.css -> assets/style.hk.css")
            if not args.dry_run:
                shutil.copyfile("assets/style.css", "assets/style.hk.css")
            css_changed = True
    elif "assets/style.hk.css" in changed_set and "assets/style.css" not in changed_set:
        if open("assets/style.css", "rb").read() != open("assets/style.hk.css", "rb").read():
            print("[auto_freshness] syncing assets/style.hk.css -> assets/style.css")
            if not args.dry_run:
                shutil.copyfile("assets/style.hk.css", "assets/style.css")
            css_changed = True

    # 2. Refresh SHA-384 SRI hashes if any CSS/JS asset changed
    asset_changed = css_changed or any(
        f.startswith("assets/") and f.endswith((".css", ".js")) for f in changed_set
    )
    if asset_changed:
        print("[auto_freshness] CSS/JS asset modified -> refreshing SHA-384 SRI hashes")
        if not args.dry_run:
            subprocess.run([sys.executable, "scripts/update_sri.py"], check=True)

    # 3. Update JSON-LD dateModified ONLY on substantively modified content HTML pages
    content_changed = [f for f in sorted(changed_set) if is_content_page(f)]
    updated_pages = []
    for p in content_changed:
        if update_page_date_modified(p, today, args.dry_run):
            updated_pages.append(p)
    if updated_pages:
        print(f"[auto_freshness] updated JSON-LD dateModified ({today}) on {len(updated_pages)} page(s): {updated_pages}")

    # 4. Sync sitemap.xml (<lastmod> for changed pages + add/prune new/deleted pages)
    changed_urls = {page_to_url(p) for p in content_changed}
    if sync_sitemap(changed_urls, today, args.dry_run):
        print(f"[auto_freshness] synced sitemap.xml ({len(changed_urls)} updated URL(s))")

    # 5. Deterministically recompile llms-full.txt & sync llms.txt from live HTML whenever content changed
    if content_changed or "llms.txt" in changed_set or "llms-full.txt" in changed_set:
        cmd = [sys.executable, "scripts/generate_llms_full.py", "--date", today]
        if args.dry_run:
            cmd.append("--dry-run")
        subprocess.run(cmd, check=True)

    # 6. Auto-sync trilingual Atom feeds (feed.xml, hk/feed.xml, en/feed.xml) whenever any newsletter or notices page changes
    feed_source_changed = any(
        re.match(r"^(?:hk/|en/)?(?:20\d\d-[01]\d|notices)/index\.html$", f)
        or f in ("feed.xml", "hk/feed.xml", "en/feed.xml")
        for f in changed_set
    )
    if feed_source_changed:
        fcmd = [sys.executable, "scripts/generate_feed.py"]
        if args.dry_run:
            fcmd.append("--dry-run")
        subprocess.run(fcmd, check=True)

    # 7. Rebuild the chatbot knowledge base (chat-kb.*.json) from the live HTML whenever content changed
    if (content_changed or any(f.startswith("chat-kb.") for f in changed_set)) and not args.dry_run:
        subprocess.run([sys.executable, "scripts/build_chat_kb.py"], check=True)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
