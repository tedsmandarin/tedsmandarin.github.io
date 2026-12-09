#!/usr/bin/env python3
"""Automated static security analysis & vulnerability regression test suite
(Andrew Hoffman, Web Application Security, Ch. 20 & Ch. 22–27).

Exit code 0 on 100% pass; non-zero if any security invariant regresses."""

import base64
import glob
import hashlib
import os
import re
import subprocess
import sys

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(REPO)

errors = []


def fail(msg: str) -> None:
    errors.append(msg)


def sha384_sri(path: str) -> str:
    return 'sha384-' + base64.b64encode(hashlib.sha384(open(path, 'rb').read()).digest()).decode('ascii')


def resolve_local(html_file: str, url: str):
    if not url or url.startswith(('http://', 'https://', '//', 'data:', 'mailto:')):
        return None
    clean = url.split('?', 1)[0].split('#', 1)[0]
    if not clean.endswith(('.css', '.js')):
        return None
    cand = clean.lstrip('/') if clean.startswith('/') else os.path.normpath(os.path.join(os.path.dirname(html_file), clean))
    return cand if os.path.isfile(cand) else None


# 1–6. HTML Security Audit (CSP, SRI verification, zero inline JS/handlers, HTTPS, noopener noreferrer)
SKIP_PREFIXES = ('google', 'tw/', '2026-12/', 'hk/2026-12/', 'en/2026-12/')
tag_re = re.compile(
    r'<(script\b[^>]*\bsrc=|link\b[^>]*\brel=["\']stylesheet["\'][^>]*\bhref=)["\']([^"\']+)["\']([^>]*)>',
    re.I,
)
sri_cache = {}
checked_html = 0
verified_sri = 0

for f in sorted(glob.glob('**/*.html', recursive=True)):
    if f.startswith(SKIP_PREFIXES):
        continue
    checked_html += 1
    txt = open(f, encoding='utf-8').read()

    # Gate 1: Zero non-JSON-LD inline scripts
    for m in re.finditer(r'<script\b([^>]*)>([\s\S]*?)</script>', txt, re.I):
        if 'application/ld+json' not in m.group(1) and m.group(2).strip():
            fail(f"[Inline JS] {f}: non-JSON-LD inline <script> found")

    # Gate 2: Zero inline event handlers
    if re.search(r'\son[a-z]+\s*=\s*["\']', txt, re.I):
        fail(f"[Inline Handler] {f}: inline on*= handler found")

    # Gate 3: Strict CSP (script-src 'self', no unsafe-inline / unsafe-eval) + Referrer-Policy
    m_csp = re.search(r'<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"', txt, re.I)
    if not m_csp:
        fail(f"[CSP] {f}: missing Content-Security-Policy meta tag")
    else:
        csp = m_csp.group(1)
        m_ss = re.search(r"script-src\s+([^;]+)", csp)
        if not m_ss or "'self'" not in m_ss.group(1) or 'unsafe-inline' in m_ss.group(1) or 'unsafe-eval' in m_ss.group(1):
            fail(f"[CSP] {f}: weak script-src directive: {csp}")
    if 'name="referrer"' not in txt.lower():
        fail(f"[Referrer] {f}: missing referrer policy meta tag")

    # Gate 4: 100% SHA-384 Subresource Integrity hash verification against actual files on disk
    for m in tag_re.finditer(txt):
        url, tail = m.group(2), m.group(3)
        local = resolve_local(f, url)
        if not local:
            continue
        if local not in sri_cache:
            sri_cache[local] = sha384_sri(local)
        m_int = re.search(r'\bintegrity=["\']([^"\']+)["\']', tail, re.I)
        if not m_int:
            fail(f"[SRI] {f}: missing integrity attribute for {url}")
        elif m_int.group(1) != sri_cache[local]:
            fail(f"[SRI] {f}: stale/mismatched SHA-384 for {url} (run scripts/update_sri.py)")
        else:
            verified_sri += 1

    # Gate 5: Zero insecure http:// links/resources (excluding schema.org/w3.org XML namespaces)
    for m in re.finditer(r'http://[^\s"\'<>)]+', txt):
        u = m.group(0)
        if not any(ok in u for ok in ('schema.org', 'w3.org', 'localhost', '127.0.0.1')):
            fail(f"[HTTPS] {f}: insecure http:// URL: {u}")

    # Gate 6: All target=_blank links have rel="noopener noreferrer"
    for m in re.finditer(r'<a\b[^>]*target=["\']_blank["\'][^>]*>', txt, re.I):
        tag = m.group(0).lower()
        if 'noopener' not in tag or 'noreferrer' not in tag:
            fail(f"[Tabnabbing] {f}: target=_blank missing noopener noreferrer: {m.group(0)[:80]}")

# Gate 7: Zero dangerous JS sinks & dynamic new RegExp() (XSS + ReDoS defense)
js_files = sorted(glob.glob('assets/*.js')) + ['sw.js']
for jsf in js_files:
    s = open(jsf, encoding='utf-8').read()
    for pat, name in [
        (r'\beval\s*\(', 'eval()'),
        (r'\bnew\s+Function\s*\(', 'new Function()'),
        (r'\bdocument\.write(ln)?\s*\(', 'document.write()'),
        (r'\bnew\s+RegExp\s*\(', 'dynamic new RegExp()'),
    ]:
        if re.search(pat, s):
            fail(f"[Dangerous Sink] {jsf}: forbidden {name} found")
    # JS syntax validation via node --check
    res = subprocess.run(['node', '--check', jsf], capture_output=True, text=True)
    if res.returncode != 0:
        fail(f"[JS Syntax] {jsf}: {res.stderr.strip()}")

# Gate 8: CSS parity & brace balance
css_zh = open('assets/style.css', encoding='utf-8').read()
css_hk = open('assets/style.hk.css', encoding='utf-8').read()
if css_zh != css_hk:
    fail("[CSS Parity] assets/style.css and assets/style.hk.css differ!")
if css_zh.count('{') != css_zh.count('}'):
    fail("[CSS Syntax] unbalanced braces in assets/style.css")

# Gate 9: Vulnerability Regression Tests (Node.js)
# 9a: chat.js safeUrl() DOM XSS allow-list regression test
node_test = r'''
const fs = require("fs");
const chat = fs.readFileSync("assets/chat.js", "utf8");
const m = chat.match(/function safeUrl\(u\) \{[\s\S]*?\n  \}/);
if (!m) throw new Error("safeUrl() missing in assets/chat.js");
const safeUrl = new Function("location", m[0] + "; return safeUrl;")({ origin: "https://tedsmandarin.ca" });
const bad = [
  "javascript:alert(1)", "JAVASCRIPT:alert(1)", "  javascript:void(0)",
  "data:text/html,<script>alert(1)</script>", "vbscript:msgbox(1)",
  "//evil.com/x", "http://evil.com/x", ""
];
for (const u of bad) {
  if (safeUrl(u) !== "") throw new Error("XSS regression: safeUrl allowed " + u);
}
for (const u of ["https://tedsmandarin.ca/programs/", "https://www.twu.ca/apply-twu", "/programs/degree/#thm"]) {
  if (!safeUrl(u)) throw new Error("safeUrl falsely blocked valid URL " + u);
}
console.log("Regression test OK: chat.js safeUrl() blocked 8 XSS payloads & allowed 3 valid URLs.");
'''
res = subprocess.run(['node', '-e', node_test], capture_output=True, text=True)
if res.returncode != 0:
    fail(f"[Regression Test] {res.stderr.strip() or res.stdout.strip()}")

# Gate 10: GitHub Actions least-privilege permissions & commit-SHA pinned actions (Hoffman Ch. 27)
for wf in sorted(glob.glob('.github/workflows/*.yml') + glob.glob('.github/workflows/*.yaml')):
    s = open(wf, encoding='utf-8').read()
    if 'permissions:' not in s:
        fail(f"[CI Least Privilege] {wf}: missing explicit permissions block")
    for m in re.finditer(r'uses:\s*([^\s#]+)', s):
        ref = m.group(1)
        if not re.search(r'@[0-9a-f]{40}$', ref):
            fail(f"[CI Supply Chain] {wf}: action not pinned to 40-char Git SHA: {ref}")

if errors:
    print(f"SECURITY AUDIT FAILED ({len(errors)} issue(s)):")
    for e in errors:
        print("  -", e)
    sys.exit(1)

print(
    f"SECURITY AUDIT PASSED: {checked_html} HTML pages, {verified_sri} SHA-384 SRI hashes, "
    f"{len(js_files)} JS files, CSS parity, XSS regression tests, and CI supply-chain checks all 100% green!"
)
