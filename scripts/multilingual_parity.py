#!/usr/bin/env python3
"""Multilingual Parity Guard (ZH / HK / EN sync reminder).

Grounded in:
- Eric Enge et al., The Art of SEO (international hreflang parity)
- Ross Hudgens, Generative Engine Optimization, Ch. 4 (zero cross-language brand drift)

Inspects modified content HTML pages between `--base` and `--head`.
Whenever a content page is edited in 1 or 2 languages without touching its
sibling language edition(s) (`/` <-> `/hk/` <-> `/en/`), generates a clean,
non-blocking bilingual Markdown reminder listing the exact missing sibling files.

Exit codes:
- 0: All modified pages have 100% 3-language parity (or no content HTML changed).
- 2: One or more pages have missing sibling language edits (reminder written to `--report`).
"""

import argparse
import os
import subprocess
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(REPO)

SKIP_PREFIXES = ("google", "tw/", "2026-12/", "hk/2026-12/", "en/2026-12/", "apply/", "info/", "forum/", "fit/")
LANG_LABELS = {
    "zh": "简体中文 (`/`) ",
    "hk": "繁體中文 (`/hk/`)",
    "en": "English (`/en/`)",
}


def is_content_html(path: str) -> bool:
    if not path.endswith(".html"):
        return False
    if path.startswith(SKIP_PREFIXES) or "404" in path:
        return False
    return True


def split_lang_slug(path: str) -> tuple[str, str]:
    if path.startswith("hk/"):
        return "hk", path[3:]
    if path.startswith("en/"):
        return "en", path[3:]
    return "zh", path


def slug_to_path(lang: str, slug: str) -> str:
    return slug if lang == "zh" else f"{lang}/{slug}"


def get_changed_files(base: str, head: str) -> list[str]:
    if not base or set(base) == {"0"}:
        cmd = ["git", "diff-tree", "--no-commit-id", "--name-only", "-r", head]
    else:
        cmd = ["git", "diff", "--name-only", f"{base}..{head}"]
    res = subprocess.run(cmd, capture_output=True, text=True, check=False)
    if res.returncode != 0:
        res = subprocess.run(["git", "diff", "--name-only", "HEAD~1..HEAD"], capture_output=True, text=True, check=False)
    return [line.strip() for line in res.stdout.splitlines() if line.strip()]


def main() -> int:
    parser = argparse.ArgumentParser(description="Check 3-language (ZH/HK/EN) edit parity.")
    parser.add_argument("--base", default="", help="Base commit SHA")
    parser.add_argument("--head", default="HEAD", help="Head commit SHA")
    parser.add_argument("--files", nargs="*", help="Explicit changed file list (for testing)")
    parser.add_argument("--report", default="", help="Write Markdown reminder to this file")
    args = parser.parse_args()

    changed = args.files if args.files is not None else get_changed_files(args.base, args.head)
    html_changed = [f for f in changed if is_content_html(f)]

    # Group edited content HTML pages by language-neutral slug
    by_slug: dict[str, set[str]] = {}
    for f in html_changed:
        lang, slug = split_lang_slug(f)
        by_slug.setdefault(slug, set()).add(lang)

    gaps = []
    for slug in sorted(by_slug.keys()):
        edited_langs = by_slug[slug]
        missing = []
        for lang in ("zh", "hk", "en"):
            if lang not in edited_langs:
                cand = slug_to_path(lang, slug)
                if os.path.isfile(cand):
                    missing.append((lang, cand))
        if missing:
            edited_list = [slug_to_path(l, slug) for l in ("zh", "hk", "en") if l in edited_langs]
            gaps.append((slug, edited_list, missing))

    if not gaps:
        msg = "<!-- multilingual-parity-guard -->\n✅ **三語同步檢查通過（Multilingual Parity OK）**：本次修改的所有網頁皆已三語同步（或未涉及需三語對照之內容頁）。\n"
        print(msg)
        if args.report:
            open(args.report, "w", encoding="utf-8").write(msg)
        return 0

    lines = [
        "<!-- multilingual-parity-guard -->",
        "### 🌐 三語同步防漏提醒｜Multilingual Parity Reminder",
        "",
        "偵測到本次更動修改了部分語系頁面，但以下對應語系頁面尚未同步更新（若屬單一語系錯字修正可忽略此提醒）：",
        "",
        "| 已修改頁面 (Edited) | 尚未同步的對應語系頁面 (Missing Sibling Editions) |",
        "| --- | --- |",
    ]
    for slug, edited_list, missing in gaps:
        ed_str = "<br>".join(f"`{p}`" for p in edited_list)
        ms_str = "<br>".join(f"{LANG_LABELS[l]}: `{p}`" for l, p in missing)
        lines.append(f"| {ed_str} | {ms_str} |")

    lines.extend([
        "",
        "> 提示：同步完成對應語系頁面並推送後，此提醒會自動標記為已同步（或自動關閉）。",
        "",
    ])

    report = "\n".join(lines)
    print(report)
    if args.report:
        open(args.report, "w", encoding="utf-8").write(report)
    return 2


if __name__ == "__main__":
    raise SystemExit(main())
