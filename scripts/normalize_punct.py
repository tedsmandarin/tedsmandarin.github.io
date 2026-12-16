#!/usr/bin/env python3
"""Keep punctuation inside Latin words as ASCII on zh/hk pages.

Why: in Chinese pages the CJK web fonts supply U+2019 (’) as a full-width glyph, so an
English possessive such as "St. George’s" renders as "St. George ’ s" with wide gaps.
A straight apostrophe (') always uses the Latin font and renders correctly.

Rule: a curly apostrophe/single quote (or its HTML entity) between two Latin letters becomes ASCII '.
Applies to every zh/hk page and data file (not en/, tw/, or English-only knowledge bases).

  python3 scripts/normalize_punct.py          # fix in place
  python3 scripts/normalize_punct.py --check  # list offenders, exit 1 if any
"""
import glob, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PAT = re.compile(r"(?<=[A-Za-z])(?:\u2018|\u2019|&rsquo;|&lsquo;|&#8217;|&#8216;|&#x2019;|&#x2018;)(?=[A-Za-z])", re.I)


AP = re.compile(r'(?<=[A-Za-z])<span class="ap">[\u2018\u2019]</span>(?=[A-Za-z])')


def targets():
    out = []
    for f in glob.glob(ROOT + "/**/*", recursive=True):
        rel = os.path.relpath(f, ROOT)
        if not os.path.isfile(f) or rel.startswith((".git/", "tw/", "en/", "node_modules/")):
            continue
        if rel.endswith(".html"):
            out.append(f)
        elif rel in ("assets/search-zh.json", "assets/search-hk.json", "chat-kb.zh.json", "chat-kb.hk.json"):
            out.append(f)
    return out


def main():
    check = "--check" in sys.argv
    bad = []
    for f in targets():
        s = open(f, encoding="utf-8").read()
        if PAT.search(s) or AP.search(s):
            bad.append(os.path.relpath(f, ROOT))
            if not check:
                open(f, "w", encoding="utf-8").write(PAT.sub("'", AP.sub("'", s)))
    if check:
        for b in bad:
            print("curly apostrophe inside Latin word:", b)
        print("PUNCTUATION OK" if not bad else "PUNCTUATION FAILED: run scripts/normalize_punct.py")
        sys.exit(1 if bad else 0)
    print(f"normalized {len(bad)} file(s)" if bad else "punctuation already normalized")


if __name__ == "__main__":
    main()
