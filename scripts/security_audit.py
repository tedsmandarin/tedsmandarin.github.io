#!/usr/bin/env python3
"""Automated static security analysis, secret scanning & vulnerability regression suite.

Grounded in:
- Andrew Hoffman, Web Application Security (O'Reilly, 2020), Ch. 20 & Ch. 22–27
- Tanya Janca, Alice and Bob Learn Secure Coding (Wiley, 2025), Part I Checklist, Ch. 2, Ch. 6 & Part III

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


# Gates 1–6. HTML Security Audit (Zero inline JS/handlers, Strict CSP + Trusted Types, SRI, HTTPS, noopener)
SKIP_PREFIXES = ('google', 'tw/', '2026-12/', 'hk/2026-12/', 'en/2026-12/', 'apply/', 'info/', 'forum/', 'fit/')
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
            fail(f"[Gate 1 Inline JS] {f}: non-JSON-LD inline <script> found")

    # Gate 2: Zero inline event handlers
    if re.search(r'\son[a-z]+\s*=\s*["\']', txt, re.I):
        fail(f"[Gate 2 Inline Handler] {f}: inline on*= handler found")

    # Gate 3: Strict CSP (script-src 'self', zero unsafe-inline/eval, W3C Trusted Types) + Referrer-Policy
    m_csp = re.search(r'<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"', txt, re.I)
    if not m_csp:
        fail(f"[Gate 3 CSP] {f}: missing Content-Security-Policy meta tag")
    else:
        csp = m_csp.group(1)
        m_ss = re.search(r"script-src\s+([^;]+)", csp)
        if not m_ss or "'self'" not in m_ss.group(1) or 'unsafe-inline' in m_ss.group(1) or 'unsafe-eval' in m_ss.group(1):
            fail(f"[Gate 3 CSP] {f}: weak script-src directive: {csp}")
        if "require-trusted-types-for 'script'" not in csp:
            fail(f"[Gate 3 Trusted Types] {f}: missing require-trusted-types-for 'script'")
        if "trusted-types teds-sw" not in csp:
            fail(f"[Gate 3 Trusted Types] {f}: missing restricted trusted-types policy list")
    if 'name="referrer"' not in txt.lower():
        fail(f"[Gate 3 Referrer] {f}: missing referrer policy meta tag")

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
            fail(f"[Gate 4 SRI] {f}: missing integrity attribute for {url}")
        elif m_int.group(1) != sri_cache[local]:
            fail(f"[Gate 4 SRI] {f}: stale/mismatched SHA-384 for {url} (run scripts/update_sri.py)")
        else:
            verified_sri += 1

    # Gate 5: Zero insecure http:// links/resources (excluding schema.org/w3.org XML namespaces)
    for m in re.finditer(r'http://[^\s"\'<>)]+', txt):
        u = m.group(0)
        if not any(ok in u for ok in ('schema.org', 'w3.org', 'localhost', '127.0.0.1')):
            fail(f"[Gate 5 HTTPS] {f}: insecure http:// URL: {u}")

    # Gate 6: All target=_blank links have rel="noopener noreferrer"
    for m in re.finditer(r'<a\b[^>]*target=["\']_blank["\'][^>]*>', txt, re.I):
        tag = m.group(0).lower()
        if 'noopener' not in tag or 'noreferrer' not in tag:
            fail(f"[Gate 6 Tabnabbing] {f}: target=_blank missing noopener noreferrer: {m.group(0)[:80]}")

# Gate 7 & Gate 12: Zero dangerous JS sinks, zero innerHTML/outerHTML/insertAdjacentHTML, & strict mode (Janca Ch. 6)
js_files = sorted(glob.glob('assets/*.js')) + ['sw.js']
for jsf in js_files:
    s = open(jsf, encoding='utf-8').read()
    # Gate 7: Eval/Function/document.write/dynamic RegExp
    for pat, name in [
        (r'\beval\s*\(', 'eval()'),
        (r'\bnew\s+Function\s*\(', 'new Function()'),
        (r'\bdocument\.write(ln)?\s*\(', 'document.write()'),
        (r'\bnew\s+RegExp\s*\(', 'dynamic new RegExp()'),
    ]:
        if re.search(pat, s):
            fail(f"[Gate 7 Dangerous Sink] {jsf}: forbidden {name} found")

    # Gate 12a: Zero HTML-parsing DOM sinks (enables W3C Trusted Types without HTML policies)
    for pat, name in [
        (r'\binnerHTML\b', 'innerHTML'),
        (r'\bouterHTML\b', 'outerHTML'),
        (r'\binsertAdjacentHTML\b', 'insertAdjacentHTML'),
    ]:
        if re.search(pat, s):
            fail(f"[Gate 12 DOM Sink] {jsf}: forbidden {name} found (use createElement/textContent)")

    # Gate 12b: Strict mode enforced in every JS file (Janca Ch. 6 p. 145)
    if not re.search(r"""['"]use strict['"]\s*;""", s[:500]):
        fail(f"[Gate 12 Strict Mode] {jsf}: missing 'use strict'; directive near top of file")

    # JS syntax validation via node --check
    res = subprocess.run(['node', '--check', jsf], capture_output=True, text=True)
    if res.returncode != 0:
        fail(f"[Gate 7 JS Syntax] {jsf}: {res.stderr.strip()}")

# Gate 8: CSS parity & brace balance
css_zh = open('assets/style.css', encoding='utf-8').read()
css_hk = open('assets/style.hk.css', encoding='utf-8').read()
if css_zh != css_hk:
    fail("[Gate 8 CSS Parity] assets/style.css and assets/style.hk.css differ!")
if css_zh.count('{') != css_zh.count('}'):
    fail("[Gate 8 CSS Syntax] unbalanced braces in assets/style.css")

# Gate 9: Vulnerability Regression Tests — chat.js safeUrl() DOM XSS allow-list
node_test_xss = r'''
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
'''
res = subprocess.run(['node', '-e', node_test_xss], capture_output=True, text=True)
if res.returncode != 0:
    fail(f"[Gate 9 XSS Regression] {res.stderr.strip() or res.stdout.strip()}")

# Gate 10: GitHub Actions least-privilege permissions & commit-SHA pinned actions (Hoffman Ch. 27)
for wf in sorted(glob.glob('.github/workflows/*.yml') + glob.glob('.github/workflows/*.yaml')):
    s = open(wf, encoding='utf-8').read()
    if 'permissions:' not in s:
        fail(f"[Gate 10 CI Least Privilege] {wf}: missing explicit permissions block")
    for m in re.finditer(r'uses:\s*([^\s#]+)', s):
        ref = m.group(1)
        if not re.search(r'@[0-9a-f]{40}$', ref):
            fail(f"[Gate 10 CI Supply Chain] {wf}: action not pinned to 40-char Git SHA: {ref}")

# Gate 11: Automated Secret Scanner across all tracked text files (Janca Part I #21 & Ch. 11)
SECRET_PATTERNS = [
    (re.compile(r'-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP )?PRIVATE KEY-----'), 'Private Key material'),
    (re.compile(r'\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36}\b'), 'GitHub classic token'),
    (re.compile(r'\bgithub_pat_[A-Za-z0-9_]{40,}\b'), 'GitHub fine-grained PAT'),
    (re.compile(r'\bAKIA[0-9A-Z]{16}\b'), 'AWS Access Key ID'),
    (re.compile(r'\bxox[baprs]-[0-9A-Za-z-]{10,}\b'), 'Slack token'),
    (re.compile(r'\bsk-(?:ant|proj)-[A-Za-z0-9_-]{20,}\b'), 'AI provider secret key'),
    (re.compile(r'\bsk_live_[0-9a-zA-Z]{24,}\b'), 'Stripe live secret key'),
    (re.compile(r'\bAIza[0-9A-Za-z_-]{35}\b'), 'Google API key'),
]
TEXT_EXTS = ('.html', '.js', '.css', '.json', '.yml', '.yaml', '.py', '.md', '.txt', '.xml', '.svg')
scanned_secret_files = 0
for root_dir, dirs, files in os.walk('.'):
    dirs[:] = [d for d in dirs if d != '.git']
    for fn in sorted(files):
        rel = os.path.normpath(os.path.join(root_dir, fn))
        if rel == 'scripts/security_audit.py' or not rel.endswith(TEXT_EXTS):
            continue
        scanned_secret_files += 1
        try:
            content = open(rel, encoding='utf-8', errors='ignore').read()
        except OSError:
            continue
        for rx, label in SECRET_PATTERNS:
            if rx.search(content):
                fail(f"[Gate 11 Secret Scan] {rel}: potential {label} detected!")

# Gate 13: Prototype-Safe Lookup Regression Test — contact.js FIX map (Janca Ch. 6 p. 147)
node_test_proto = r'''
const fs = require("fs");
const contact = fs.readFileSync("assets/contact.js", "utf8");
const m = contact.match(/var FIX = Object\.assign\(Object\.create\(null\), \{[\s\S]*?\}\);/);
if (!m) throw new Error("contact.js FIX must use null-prototype Object.create(null)");
const FIX = new Function(m[0] + "; return FIX;")();
if (Object.getPrototypeOf(FIX) !== null) throw new Error("FIX prototype is not null");
for (const badDom of ["toString", "constructor", "__proto__", "valueOf", "hasOwnProperty"]) {
  if (FIX[badDom] !== undefined) throw new Error("Prototype leak on FIX[" + badDom + "]");
}
if (FIX["gmial.com"] !== "gmail.com") throw new Error("FIX typo mapping broken");
'''
res = subprocess.run(['node', '-e', node_test_proto], capture_output=True, text=True)
if res.returncode != 0:
    fail(f"[Gate 13 Prototype Safety] {res.stderr.strip() or res.stdout.strip()}")

# Gate 14: Give Page Anti-Tamper Integrity Lock (URL allowlist, payee/address lock, QR/step image SHA-256)
GIVE_PAGES = ['give/index.html', 'hk/give/index.html', 'en/give/index.html']
ALLOWED_DONATE_URL = 'https://give.twu.ca/donate/give'
REQUIRED_GIVE_TOKENS = [
    ALLOWED_DONATE_URL,
    'Trinity Western University',
    '22500 University',
    'V2Y 1Y1',
    'mandarin.teds@twu.ca',
]
GIVE_IMG_SHA256 = {
    '2026-11/img/image11.webp': 'b4f0a442aad8bbd30e8d0041a303642f27a408c43bafdc3a45a2ac47c6f65f8b',
    '2026-11/img/image12.webp': '5e2d71a7c4eb33428ba96ced1e85e2442143b9e30e52f5ff79f9cae0a276df8a',
    '2026-11/img/image13.webp': '95ad0f8a4fa2bd23faaf362903da2e25a9d895af00e5390b404dbf041860c1eb',
    '2026-11/img/image14.webp': '40b20498546c22847043cdcae0082bafca6a50c8742319a0530d370a133798d0',
    '2026-11/img/image15.webp': '9bac4562efb9999105bb49ecb83f839385291a2d475e7e36065059cd617bca7b',
    '2026-11/img/image16.webp': '0601ef91c4423778e43bc0345ac4d99a0f8d94e3cda206188a22bd77388e2db1',
    '2026-11/img/image17.webp': 'ac8543200e4b84b512b5c259caf4cd30cdecba5f0edced5705faf995bdb9636a',
}
for gf in GIVE_PAGES:
    gpath = gf
    if not os.path.isfile(gpath):
        fail(f"[Gate 14 Give Lock] Missing required giving page: {gf}")
        continue
    ghtml = open(gpath, encoding='utf-8').read()
    for tok in REQUIRED_GIVE_TOKENS:
        if tok not in ghtml:
            fail(f"[Gate 14 Give Lock] {gf}: missing locked payee/official string {tok!r}")
    if re.search(r'<form\b', ghtml, re.I):
        fail(f"[Gate 14 Give Lock] {gf}: unauthorized <form> tag detected on giving page")
    for href in re.findall(r'href=["\'](https?://[^"\']+)["\']' , ghtml, re.I):
        hl = href.lower()
        if any(k in hl for k in ('donate', 'give.', 'paypal', 'stripe', 'gofundme', 'etransfer', 'interac', 'payment')):
            if href != ALLOWED_DONATE_URL:
                fail(f"[Gate 14 Give Lock] {gf}: unauthorized payment/donate URL {href!r} (expected {ALLOWED_DONATE_URL!r})")
for img_rel, expected_sha in GIVE_IMG_SHA256.items():
    ipath = img_rel
    if not os.path.isfile(ipath):
        fail(f"[Gate 14 Give Lock] Missing locked giving image: {img_rel}")
        continue
    actual_sha = hashlib.sha256(open(ipath, 'rb').read()).hexdigest()
    if actual_sha != expected_sha:
        fail(f"[Gate 14 Give Lock] {img_rel}: SHA-256 mismatch (possible QR/instruction image tampering!)")

if errors:
    print(f"SECURITY AUDIT FAILED ({len(errors)} issue(s)):")
    for e in errors:
        print("  -", e)
    sys.exit(1)

print(
    f"SECURITY AUDIT PASSED (14/14 gates): {checked_html} HTML pages (CSP + W3C Trusted Types), "
    f"{verified_sri} SHA-384 SRI hashes, {len(js_files)} strict-mode zero-innerHTML JS files, "
    f"{scanned_secret_files} files secret-scanned, XSS & prototype-safety regression tests, "
    f"SHA-pinned CI checks, and Give Page anti-tamper lock all 100% green!"
)
