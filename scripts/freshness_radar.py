#!/usr/bin/env python3
"""Monthly '13-Week Clock' GEO Freshness Radar.

Grounded in Ross Hudgens & Josh Blyskal, Generative Engine Optimization (Wiley, 2027),
Ch. 3 ('The 13-Week Clock': ~50% of top-cited AI URLs were published or significantly
updated within the last 13 weeks / 91 days) and Ch. 5 ('How to Drive Content Freshness').

Audits high-intent evergreen pages, llms-full.txt, and the latest newsletter age.
Exits:
- 0: All core pages are within the healthy freshness window (< --warn-days).
- 2: One or more core pages are >= --warn-days old (writes actionable quarterly
     refresh checklist to --report so the team can add real, substantive updates).
"""

import argparse
import datetime
import glob
import json
import os
import re
from zoneinfo import ZoneInfo

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(REPO)

CORE_PAGES = [
    ("index.html", "首頁（核心定位與最新動態）", "更新當季招生亮點、最新通訊或近期活動預告"),
    ("notices/index.html", "最新消息（講座與招生說明會）", "新增下學期招生說明會、三一論壇講座或開學崇拜資訊"),
    ("programs/index.html", "三一課程總覽與對比表", "核對新學年學雜費率與課程方案，確保對比表與官網一致"),
    ("programs/degree/index.html", "學位課程（MDiv／MACS／ThM）", "核對新學年學雜費、截止日與課程大綱修訂"),
    ("faculty/index.html", "三一教師名錄", "更新新學期兼任／客座教授名單與授課科目"),
    ("publications/index.html", "三一學術出版", "補錄核心教授與學生近期發表之專著、論文或書評"),
    ("downloads/index.html", "下載專區（招生簡章與課表）", "上傳最新學期課表 PDF 或修訂版招生簡章"),
    ("about/index.html", "常見問題（FAQ）", "補入近期申請者常問的新問題（如學簽、獎助學金或修讀規定）"),
]


def extract_date_modified(path: str) -> str:
    txt = open(path, encoding="utf-8").read()
    for blk in re.findall(r'<script\s+type="application/ld\+json"[^>]*>([\s\S]*?)</script>', txt, re.I):
        try:
            d = json.loads(blk)
        except Exception:
            continue
        for n in d.get("@graph", [d]):
            if n.get("@type") in ("WebPage", "Article") and n.get("dateModified"):
                return str(n["dateModified"])[:10]
    return ""


def extract_llms_date(path: str) -> str:
    if not os.path.isfile(path):
        return ""
    txt = open(path, encoding="utf-8").read()
    m = re.search(r"Last Updated[^0-9]*(\d{4}-\d{2}-\d{2})", txt)
    return m.group(1) if m else ""


def latest_newsletter_info() -> tuple[str, str]:
    issues = sorted(
        d for d in glob.glob("20[0-9][0-9]-[0-1][0-9]/index.html")
        if not d.startswith("2026-12/")
    )
    if not issues:
        return "", ""
    latest = issues[-1]
    return latest, extract_date_modified(latest)


def parse_ymd(s: str):
    try:
        return datetime.date.fromisoformat(s)
    except Exception:
        return None


def main() -> int:
    parser = argparse.ArgumentParser(description="Monthly 13-Week Clock GEO Freshness Radar.")
    parser.add_argument("--date", default="", help="Override YYYY-MM-DD evaluation date")
    parser.add_argument("--warn-days", type=int, default=75, help="Age threshold (days) to open refresh checklist")
    parser.add_argument("--report", default="", help="Write Markdown report to this file")
    args = parser.parse_args()

    today_str = args.date or datetime.datetime.now(ZoneInfo("America/Vancouver")).strftime("%Y-%m-%d")
    today = datetime.date.fromisoformat(today_str)

    rows = []
    due = []

    for path, label, suggestion in CORE_PAGES:
        dm = extract_date_modified(path)
        dt = parse_ymd(dm)
        age = (today - dt).days if dt else 999
        if age >= 91:
            badge = "🔴 超過 13 週"
        elif age >= args.warn_days:
            badge = "🟡 接近 13 週"
        else:
            badge = "🟢 新鮮"
        rows.append((path, label, dm or "未知", age, badge, suggestion))
        if age >= args.warn_days:
            due.append((path, label, dm or "未知", age, suggestion))

    llms_dm = extract_llms_date("llms-full.txt")
    llms_dt = parse_ymd(llms_dm)
    llms_age = (today - llms_dt).days if llms_dt else 999

    nl_path, nl_dm = latest_newsletter_info()
    nl_dt = parse_ymd(nl_dm)
    nl_age = (today - nl_dt).days if nl_dt else 999

    lines = [
        f"## 🕒 每月「13 週時鐘」GEO 新鮮度雷達（{today_str}）",
        "",
        "> 依據 *Generative Engine Optimization*（Hudgens & Blyskal, Ch. 3 & Ch. 5）：約半數被 AI 引擎優先引用的頁面都在過去 **13 週（91 天）**內有過實質更新。**請勿僅修改日期而不更新實質內容**；以下為核心頁面距今更新天數總覽：",
        "",
        "| 核心頁面 | 說明 | 最後更新日 | 距今天數 | 狀態 |",
        "| --- | --- | :---: | ---: | :---: |",
    ]
    for path, label, dm, age, badge, _ in rows:
        lines.append(f"| `{path}` | {label} | {dm} | {age} 天 | {badge} |")

    lines.extend([
        "",
        f"- **AI 知識手冊 (`llms-full.txt`)**：最後更新 `{llms_dm or '未知'}`（距今 {llms_age} 天）",
        f"- **最新一期通訊 (`{nl_path or '無'}`)**：最後更新 `{nl_dm or '未知'}`（距今 {nl_age} 天）",
        "",
    ])

    if due:
        lines.append(f"### 建議本季安排實質更新的項目（已滿 {args.warn_days} 天以上）")
        for path, label, dm, age, suggestion in due:
            lines.append(f"- [ ] **`{path}`**（{label}，已 {age} 天未更新）：{suggestion}")
        lines.extend([
            "",
            "> 提醒：您只需直接更新對應網頁內容（繁／簡／英三語）並推送至 `main`，系統會自動刷新 `dateModified`、`sitemap.xml`、`llms-full.txt` 並透過 IndexNow 通知 Bing／ChatGPT Search！",
            "",
        ])
    else:
        lines.append(f"✅ 全站所有 {len(CORE_PAGES)} 個核心頁面皆於過去 {args.warn_days} 天內更新過，完全維持在 AI 引擎偏好的「13 週新鮮區間」內！")
        lines.append("")

    report = "\n".join(lines)
    print(report)
    if args.report:
        open(args.report, "w", encoding="utf-8").write(report)

    return 2 if due else 0


if __name__ == "__main__":
    raise SystemExit(main())
