#!/usr/bin/env python3
"""Keep apostrophes inside English words rendering correctly on zh/hk pages.

Problem: in Chinese pages the CJK web fonts supply U+2019 (right single quote) as a
full-width glyph, so "St. George’s" renders as "St. George ’ s" with wide gaps.
A straight ' is also unwanted (the editor wants the proper curly apostrophe).

Fix: in visible text, an apostrophe between two Latin letters is written as a curly
apostrophe wrapped in <span class="ap">’</span>; CSS (.ap) draws it with a Latin font.
In tag attributes (meta descriptions, aria-labels) and in the JSON data files it is a plain ’.
Genuine Chinese nested single quotes (‘你所念的…’) are never touched.
Traditional (hk) pages also get Chinese corner-bracket quotes, the Traditional Chinese standard:
curly “…” becomes 「…」 and a nested curly ‘…’ becomes 『…』. Simplified (zh) pages keep “” and ‘’
(Gate 15 rejects 「」 there). Covers every zh/hk page and zh/hk data file; skips en/, tw/ and English-only knowledge bases.

  python3 scripts/normalize_punct.py          # fix in place
  python3 scripts/normalize_punct.py --check  # list offenders, exit 1 if any
"""
import glob, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APOS = r"(?:‘|’|'|&rsquo;|&lsquo;|&#8217;|&#8216;|&#x2019;|&#x2018;|&#39;)"
PAT = re.compile(r"(?<=[A-Za-z])" + APOS + r"(?=[A-Za-z])", re.I)
SPAN = '<span class="ap">’</span>'
PAT_PLAIN = re.compile(r"(?<=[A-Za-z])(?:‘|'|&rsquo;|&lsquo;|&#8217;|&#8216;|&#x2019;|&#x2018;|&#39;)(?=[A-Za-z])", re.I)


def fix_html(s):
    out, skip = [], None
    for part in re.split(r"(<[^>]*>)", s):
        if part.startswith("<") and part.endswith(">"):
            m = re.match(r"<(/?)(script|style)\b", part, re.I)
            if m:
                skip = None if m.group(1) else m.group(2).lower()
            out.append(PAT_PLAIN.sub("’", part) if skip is None else part)
        elif skip:
            out.append(part)
        else:
            out.append(PAT.sub(SPAN, part))
    return "".join(out)


def fix_json(s):
    return PAT_PLAIN.sub("’", s)


# --- Traditional Chinese (hk): corner-bracket quotes -------------------------------------
_HK_ENT = {"&ldquo;": "「", "&rdquo;": "」", "&#8220;": "「", "&#8221;": "」", "&#x201c;": "「", "&#x201d;": "」",
           "&lsquo;": "『", "&rsquo;": "』", "&#8216;": "『", "&#8217;": "』", "&#x2018;": "『", "&#x2019;": "』"}
_HK_ENT_RE = re.compile("|".join(map(re.escape, _HK_ENT)), re.I)
_SINGLE_PAIR = re.compile(r"‘([^‘’<>]*)’")


def corner_quotes(s):
    """Curly quotes -> 「」『』, leaving the Latin-word apostrophe span untouched."""
    keep = s.count(SPAN) > 0
    if keep:
        s = s.replace(SPAN, "\x00AP\x00")
    s = _HK_ENT_RE.sub(lambda m: _HK_ENT[m.group(0).lower()], s) if "&" in s else s
    s = s.replace("“", "「").replace("”", "」")
    s = _SINGLE_PAIR.sub(r"『\1』", s)
    return s.replace("\x00AP\x00", SPAN) if keep else s


_HK_CHARS = {"温": "溫"}  # Simplified-only forms that opencc leaves in Traditional text


def hk_chars(s):
    for a, b in _HK_CHARS.items():
        s = s.replace(a, b)
    return s


def hk_text(s):
    return hk_chars(corner_quotes(s))


def fix_html_hk(s):
    s = fix_html(s)
    out, skip = [], None
    for part in re.split(r"(<[^>]*>)", s):
        if part.startswith("<") and part.endswith(">"):
            m = re.match(r"<(/?)(script|style)\b", part, re.I)
            if m:
                skip = None if m.group(1) else m.group(2).lower()
            out.append(hk_text(part) if skip is None else part)
        else:
            out.append(hk_chars(part) if skip else hk_text(part))  # JSON-LD etc.: chars only, never quotes
    return "".join(out)


def fix_json_hk(s):
    s = fix_json(s)
    s = s.replace("“", "「").replace("”", "」")
    s = _SINGLE_PAIR.sub(r"『\1』", s)
    for a, b in _HK_CHARS.items():
        s = s.replace(a, b)
    return s


def fix_page(rel, s):
    """The normalizer that applies to a page path (used by seo_audit Gate 15)."""
    return fix_html_hk(s) if rel.replace(os.sep, "/").startswith("hk/") else fix_html(s)


def targets():
    out = []
    for f in glob.glob(ROOT + "/**/*", recursive=True):
        rel = os.path.relpath(f, ROOT)
        if not os.path.isfile(f) or rel.startswith((".git/", "tw/", "en/", "node_modules/")):
            continue
        if rel.endswith(".html"):
            out.append((f, fix_html_hk if rel.startswith("hk/") else fix_html))
        elif rel in ("assets/search-hk.json", "chat-kb.hk.json"):
            out.append((f, fix_json_hk))
        elif rel in ("assets/search-zh.json", "chat-kb.zh.json"):
            out.append((f, fix_json))
    return out


def main():
    check = "--check" in sys.argv
    bad = []
    for f, fn in targets():
        s = open(f, encoding="utf-8").read()
        n = fn(s)
        if n != s:
            bad.append(os.path.relpath(f, ROOT))
            if not check:
                open(f, "w", encoding="utf-8").write(n)
    if check:
        for b in bad:
            print("punctuation not normalized (Latin apostrophe / hk corner quotes):", b)
        print("PUNCTUATION OK" if not bad else "PUNCTUATION FAILED: run scripts/normalize_punct.py")
        sys.exit(1 if bad else 0)
    print(f"normalized {len(bad)} file(s)" if bad else "punctuation already normalized")


if __name__ == "__main__":
    main()
