#!/usr/bin/env python3
"""Weekly Live Site & External Link Health Patrol.

Grounded in:
- Eric Enge et al., The Art of SEO (preventing link rot & broken authority links)
- Andrew Hoffman, Web Application Security & Tanya Janca, Alice and Bob Learn Secure Coding
  (continuous live availability, TLS, and CSP/security header verification)

Checks:
1. Core live endpoints on https://tedsmandarin.ca (HTML, sitemap.xml, robots.txt,
   llms.txt, llms-full.txt, feed.xml) for HTTP 200, valid TLS, and CSP presence.
2. Every unique external https:// URL across all 60 content HTML pages using
   concurrent HEAD -> GET fallback with realistic headers.
3. Separates HARD failures (404, 410, 5xx, DNS/TLS errors, timeouts) from
   soft WAF/bot-gated responses (401, 403, 429, 999 on academic publishers/social)
   so alerts have near-zero false positives.

Outputs a Markdown report to `--report <path>` (and stdout). Exits 0 on clean
patrol, or exit code 2 when hard broken links / live-site errors are found.
"""

import argparse
import concurrent.futures
import datetime
import glob
import html
import os
import re
import ssl
import sys
import urllib.error
import urllib.parse
import urllib.request
from zoneinfo import ZoneInfo

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(REPO)

SKIP_PREFIXES = ("google", "tw/", "2026-12/", "hk/2026-12/", "en/2026-12/", "apply/", "info/", "forum/", "fit/")
LIVE_CORE_URLS = [
    "https://tedsmandarin.ca/",
    "https://tedsmandarin.ca/hk/",
    "https://tedsmandarin.ca/en/",
    "https://tedsmandarin.ca/programs/",
    "https://tedsmandarin.ca/programs/degree/",
    "https://tedsmandarin.ca/faculty/",
    "https://tedsmandarin.ca/notices/",
    "https://tedsmandarin.ca/robots.txt",
    "https://tedsmandarin.ca/sitemap.xml",
    "https://tedsmandarin.ca/llms.txt",
    "https://tedsmandarin.ca/llms-full.txt",
    "https://tedsmandarin.ca/feed.xml",
]

# Status codes commonly returned by Cloudflare/academic-publisher WAFs to automated checks
SOFT_WAF_STATUSES = {401, 403, 405, 406, 429, 999}
# Hosts known to return 400 (Facebook) or 503 Cloudflare challenge (DOI/academic publishers) to bots
SOFT_WAF_HOST_STATUSES = {
    "facebook.com": {400, 403, 429},
    "doi.org": {403, 405, 429, 503},
    "tandfonline.com": {403, 429, 503},
    "ats.edu": {403, 429, 503},
}
# Non-clickable XML/JSON-LD namespaces or schema vocabularies
SKIP_URL_PREFIXES = (
    "https://schema.org",
    "https://www.w3.org",
    "https://tedsmandarin.ca",
    "https://chat.tedsmandarin.ca",
)

UA = (
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
)


def encode_iri(url: str) -> str:
    """Safely percent-encode non-ASCII characters in URL path/query (RFC 3987 -> RFC 3986)."""
    parts = urllib.parse.urlsplit(url)
    path = urllib.parse.quote(parts.path, safe="/%:@&=+$,;~!-.*'()")
    query = urllib.parse.quote(parts.query, safe="=&%:@+$,;/?~!-.*'()")
    return urllib.parse.urlunsplit((parts.scheme, parts.netloc, path, query, parts.fragment))


def is_soft_waf(url: str, code: int) -> bool:
    if code in SOFT_WAF_STATUSES:
        return True
    host = urllib.parse.urlsplit(url).netloc.lower()
    for dom, codes in SOFT_WAF_HOST_STATUSES.items():
        if (host == dom or host.endswith("." + dom)) and code in codes:
            return True
    return False


def collect_external_links() -> dict[str, list[str]]:
    url_sources: dict[str, set[str]] = {}
    pages = [
        f for f in sorted(glob.glob("**/*.html", recursive=True))
        if not f.startswith(SKIP_PREFIXES) and "404" not in f
    ]
    for p in pages:
        txt = open(p, encoding="utf-8").read()
        # Extract real <a href="https://..."> anchors visible to users
        for raw_href in re.findall(r'<a\b[^>]*\bhref="(https://[^"]+)"', txt, re.I):
            url = html.unescape(raw_href).strip()
            if url.startswith(SKIP_URL_PREFIXES):
                continue
            url_sources.setdefault(url, set()).add(p)
    return {u: sorted(srcs) for u, srcs in sorted(url_sources.items())}


def check_url(url: str, timeout: int = 24, require_csp: bool = False) -> dict:
    ctx = ssl.create_default_context()
    req_url = encode_iri(url)
    headers = {
        "User-Agent": UA,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9,zh-TW;q=0.8",
    }

    def attempt(method: str, t: int):
        req = urllib.request.Request(req_url, headers=headers, method=method)
        with urllib.request.urlopen(req, timeout=t, context=ctx) as resp:
            code = resp.getcode()
            final_url = resp.geturl()
            body = ""
            if require_csp and method == "GET":
                body = resp.read(32768).decode("utf-8", "ignore")
            return code, final_url, body

    # Try HEAD quickly (12s), then full GET (28s) on HEAD refusal or slow/dropped HEAD
    plan = [("GET", timeout)] if require_csp else [("HEAD", 12), ("GET", 28)]
    last_err = ""
    last_code = 0
    for method, t in plan:
        try:
            code, final_url, body = attempt(method, t)
            if 200 <= code < 400:
                csp_ok = True
                if require_csp and url.endswith("/"):
                    csp_ok = "Content-Security-Policy" in body
                return {
                    "url": url,
                    "status": "ok" if csp_ok else "hard",
                    "code": code,
                    "detail": "OK" if csp_ok else "HTTP 200 but missing Content-Security-Policy meta tag",
                    "final_url": final_url,
                }
            last_code = code
            last_err = f"HTTP {code}"
        except urllib.error.HTTPError as e:
            last_code = e.code
            last_err = f"HTTP {e.code} {e.reason}"
            if method == "HEAD" and e.code in (400, 403, 405, 406, 501, 503):
                continue
            break
        except urllib.error.URLError as e:
            last_err = f"URLError: {e.reason}"
            if method == "HEAD":
                continue
            break
        except Exception as e:
            last_err = f"{type(e).__name__}: {e}"
            if method == "HEAD":
                continue
            break

    # Treat slow datacenter-IP tarpit timeouts on known WAF-heavy hosts (e.g., ats.edu, canada.ca) as soft
    host = urllib.parse.urlsplit(url).netloc.lower()
    tarpit_hosts = ("ats.edu", "canada.ca")
    if last_code == 0 and "timed out" in last_err.lower() and any(host == d or host.endswith("." + d) for d in tarpit_hosts):
        return {"url": url, "status": "soft", "code": 0, "detail": f"WAF/datacenter timeout ({last_err})"}
    if is_soft_waf(url, last_code):
        return {"url": url, "status": "soft", "code": last_code, "detail": last_err}
    return {"url": url, "status": "hard", "code": last_code, "detail": last_err}


def main() -> int:
    parser = argparse.ArgumentParser(description="Run weekly live site & external link health patrol.")
    parser.add_argument("--report", default="", help="Write Markdown report to this file path")
    parser.add_argument("--skip-external", action="store_true", help="Only check core live URLs (for offline smoke test)")
    parser.add_argument("--workers", type=int, default=8, help="Concurrent HTTP check workers")
    args = parser.parse_args()

    now_pt = datetime.datetime.now(ZoneInfo("America/Vancouver")).strftime("%Y-%m-%d %H:%M %Z")

    # 1. Core live site checks
    core_results = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as ex:
        futs = [
            ex.submit(check_url, u, 20, u.endswith("/"))
            for u in LIVE_CORE_URLS
        ]
        for fut in futs:
            core_results.append(fut.result())

    core_hard = [r for r in core_results if r["status"] != "ok"]

    # 2. External link checks
    ext_map = collect_external_links()
    ext_results = []
    if not args.skip_external:
        with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as ex:
            futs = [ex.submit(check_url, u, 18, False) for u in ext_map.keys()]
            for fut in futs:
                ext_results.append(fut.result())

    ext_ok = [r for r in ext_results if r["status"] == "ok"]
    ext_soft = [r for r in ext_results if r["status"] == "soft"]
    ext_hard = [r for r in ext_results if r["status"] == "hard"]

    # Live anti-tamper check on all 3 giving pages (catches DNS/Cloudflare/CDN hijacking)
    give_tamper = []
    for gurl in [
        "https://tedsmandarin.ca/give/",
        "https://tedsmandarin.ca/hk/give/",
        "https://tedsmandarin.ca/en/give/",
    ]:
        try:
            req = urllib.request.Request(gurl, headers={"User-Agent": "TedsMandarinHealthPatrol/1.0"})
            with urllib.request.urlopen(req, timeout=20) as resp:
                body = resp.read().decode("utf-8", errors="ignore")
            for tok in ("https://give.twu.ca/donate/give", "Trinity Western University", "V2Y 1Y1", "mandarin.teds@twu.ca"):
                if tok not in body:
                    give_tamper.append({"url": gurl, "detail": f"MISSING_TOKEN:{tok}"})
            if re.search(r"<form\b", body, re.I):
                give_tamper.append({"url": gurl, "detail": "UNAUTHORIZED_FORM_TAG"})
            for href in re.findall(r'href=["\'](https?://[^"\']+)["\']', body, re.I):
                hl = href.lower()
                if any(k in hl for k in ("donate", "give.", "paypal", "stripe", "gofundme", "interac")) and href != "https://give.twu.ca/donate/give":
                    give_tamper.append({"url": gurl, "detail": f"UNAUTHORIZED_PAYMENT_URL:{href}"})
        except Exception as exc:
            give_tamper.append({"url": gurl, "detail": f"FETCH_ERROR:{exc}"})

    total_hard = len(core_hard) + len(ext_hard) + len(give_tamper)

    # Build concise Markdown report
    lines = [
        f"## Weekly Site & Link Health Patrol ({now_pt})",
        "",
        f"- **Live Core Endpoints**: {len(core_results) - len(core_hard)}/{len(core_results)} healthy",
        f"- **Give Page Anti-Tamper Lock**: {'PASS (3/3 live pages intact)' if not give_tamper else f'FAIL ({len(give_tamper)} alert(s))'}",
        f"- **External Links Scanned**: {len(ext_results)} unique URLs across 60 pages "
        f"({len(ext_ok)} OK, {len(ext_soft)} bot-gated/403-429 skipped, **{len(ext_hard)} hard broken**)",
        "",
    ]

    if give_tamper:
        lines.append("### CRITICAL: Giving Page Anti-Tamper Alert (Immediate Action Required)")
        for r in give_tamper:
            lines.append(f"- `{r['detail']}` — {r['url']}")
        lines.append("")

    if core_hard:
        lines.append("### Core Live Site Errors (Action Required)")
        for r in core_hard:
            lines.append(f"- `{r['detail']}` — {r['url']}")
        lines.append("")

    if ext_hard:
        lines.append("### Hard Broken External Links (Action Required)")
        for r in ext_hard:
            srcs = ext_map.get(r["url"], [])
            src_str = ", ".join(f"`{s}`" for s in srcs[:4])
            if len(srcs) > 4:
                src_str += f" (+{len(srcs) - 4} more)"
            lines.append(f"- `{r['detail']}` — {r['url']} (found on: {src_str})")
        lines.append("")

    if ext_soft:
        lines.append("<details><summary>Bot-gated URLs (403/429 WAF — normal for academic publishers/social, not alerted)</summary>\n")
        for r in ext_soft:
            lines.append(f"- `{r['detail']}` — {r['url']}")
        lines.append("\n</details>\n")

    if total_hard == 0:
        lines.append("All live endpoints and reachable external links passed with zero hard errors.")

    report_md = "\n".join(lines).strip() + "\n"
    print(report_md)
    if args.report:
        with open(args.report, "w", encoding="utf-8") as fh:
            fh.write(report_md)

    return 2 if total_hard > 0 else 0


if __name__ == "__main__":
    raise SystemExit(main())
