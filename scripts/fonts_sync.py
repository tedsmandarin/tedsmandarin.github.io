#!/usr/bin/env python3
"""Keep the self-hosted CJK web-font subsets in step with the site text.

Why: the woff2 files are subsets. A character that is on a page but not in the subset silently
falls back to a different system font (mixed weights / glyph shapes). Run after ANY content change:

    scripts/fonts_sync.py --check   # exit 1 if any page character is missing from a subset
    scripts/fonts_sync.py           # rebuild the subsets and bump the cache-busting token

Needs fontTools + brotli (project venv: /Users/Zhixi/teds-mandarin-site/tools/fv) and the source
fonts in /Users/Zhixi/teds-mandarin-site/tools/fontsrc. The Kai face (LXGW WenKai, used for lead
paragraphs and quotes on zh/hk) comes from the v1.530 release TTFs in fontsrc/wenkai-{sc,tc}/.
"""
import glob, os, re, sys, time

VENV = "/Users/Zhixi/teds-mandarin-site/tools/fv/bin/python"
try:
    from fontTools import subset
    from fontTools.ttLib import TTFont
    from fontTools.varLib import instancer
except ImportError:
    if os.path.exists(VENV) and not os.environ.get('FONTS_SYNC_REEXEC'):
        os.environ['FONTS_SYNC_REEXEC'] = '1'
        os.execv(VENV, [VENV] + sys.argv)
    sys.exit("fontTools/brotli not available; use the project venv")

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = "/Users/Zhixi/teds-mandarin-site/tools/fontsrc"
FD = os.path.join(ROOT, "assets", "fonts")
PUNCT = set("“”‘’、。，；：！？（）《》〈〉【】—…·•–◆↗↑☰▸→←×°℃％＋－／")
ASCII = {chr(c) for c in range(32, 127)}
WENKAI = {"SC": "wenkai-sc/LXGWWenKai-Regular.ttf", "TC": "wenkai-tc/LXGWWenKaiTC-Regular.ttf"}
HEAD = re.compile(r'<(h[1-6]|b|strong|th|figcaption|summary|em|legend|dt|button)\b[^>]*>(.*?)</\1>|'
                  r'<div class="fa-course">(.*?)</div>|<span class="(?:tag|kind[^"]*|pin|ended)">(.*?)</span>|'
                  r'<a class="(?:btn[^"]*|next-card|notice-link|nc-go|maplink)"[^>]*>(.*?)</a>', re.S)


def text(files, heads=False):
    t = set()
    for f in files:
        s = open(f, encoding="utf-8", errors="ignore").read()
        if heads:
            for m in HEAD.finditer(s):
                for x in m.groups()[1:]:
                    if x:
                        t |= set(re.sub(r"<[^>]+>", "", x))
        else:
            t |= set(re.sub(r"<script.*?</script>|<style.*?</style>|<[^>]+>", " ", s, flags=re.S))
    return t


def files_for(key):
    allh = [f for f in glob.glob(ROOT + "/**/*.html", recursive=True) if "/.git/" not in f and "/tw/" not in f]
    js = {"zh": "site.js", "hk": "site.hk.js"}[key]
    extra = [os.path.join(ROOT, "assets", js)]
    if key == "hk":
        return [f for f in allh if f.startswith(ROOT + "/hk/")], extra
    return [f for f in allh if not f.startswith((ROOT + "/hk/", ROOT + "/en/"))], extra


def wanted():
    out = {}
    for reg, key in (("TC", "hk"), ("SC", "zh")):
        pages, extra = files_for(key)
        body = text(pages + extra) | PUNCT | ASCII
        heads = text(pages, heads=True) | PUNCT | ASCII
        for kind in ("sans", "serif"):
            for w in (400, 700):
                fn = f"{kind}-{reg.lower()}-{w}.woff2"
                # bold serif is only used for headings/labels: keep that subset small
                out[fn] = (kind, reg, w, (heads if (kind == "serif" and w == 700) else body))
        out[f"wenkai-{reg.lower()}-400.woff2"] = ("wenkai", reg, 400, body)
    return out


def cjk(c):
    return ord(c) >= 0x2E80


_SRC = {}


def src_path(kind, reg):
    return os.path.join(SRC, WENKAI[reg] if kind == "wenkai" else f"Noto{kind.capitalize()}{reg}.ttf")


def src_cmap(kind, reg):
    k = (kind, reg)
    if k not in _SRC:
        _SRC[k] = TTFont(src_path(kind, reg)).getBestCmap()
    return _SRC[k]


def missing(fn, chars):
    kind, reg = fn.split("-")[0], fn.split("-")[1].upper()
    cm = TTFont(os.path.join(FD, fn)).getBestCmap(); sc = src_cmap(kind, reg)
    # only report characters that the source font has but the shipped subset lacks
    return sorted(c for c in chars if cjk(c) and ord(c) not in cm and ord(c) in sc)


def build(fn, kind, reg, w, chars):
    f = TTFont(src_path(kind, reg))
    o = subset.Options()
    o.layout_features = ["kern", "liga", "locl", "ccmp", "mark", "mkmk", "calt"]
    o.name_IDs = [1, 2]; o.notdef_outline = True; o.flavor = "woff2"; o.desubroutinize = True
    s = subset.Subsetter(o)
    keep = set(chars) | {chr(c) for c in TTFont(os.path.join(FD, fn)).getBestCmap()}  # never drop what shipped
    s.populate(unicodes=sorted(ord(c) for c in keep if ord(c) >= 32)); s.subset(f)
    if "fvar" in f:  # the Noto sources are variable; WenKai is a static face
        f = instancer.instantiateVariableFont(f, {"wght": w}, inplace=False)
    f.flavor = "woff2"; f.save(os.path.join(FD, fn))


def main():
    check = "--check" in sys.argv
    if not check:  # keep Latin-word apostrophes ASCII on zh/hk pages (see normalize_punct.py)
        import subprocess
        subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "normalize_punct.py")], check=False)
    bad = {}
    W = wanted()
    for fn, (kind, reg, w, chars) in W.items():
        m = missing(fn, chars)
        if m:
            bad[fn] = m
    if check:
        for fn, m in bad.items():
            print(f"{fn}: {len(m)} missing: {''.join(m[:60])}")
        print("FONT COVERAGE OK" if not bad else "FONT COVERAGE FAILED: run scripts/fonts_sync.py")
        sys.exit(1 if bad else 0)
    if not bad:
        print("fonts already cover all page characters"); return
    for fn, m in bad.items():
        kind, reg, w, chars = W[fn]
        build(fn, kind, reg, w, chars); print("rebuilt", fn, f"(+{len(m)} chars)")
    tok = time.strftime("%Y%m%d") + "f" + str(int(time.time()) % 100000)
    for f in glob.glob(ROOT + "/**/*.html", recursive=True) + glob.glob(FD + "/*.css"):
        if "/.git/" in f:
            continue
        s = open(f, encoding="utf-8").read()
        s2 = re.sub(r"((?:sans|serif|wenkai)-(?:tc|sc)-(?:400|700)\.woff2)(?:\?v=[0-9a-z]+)?(?=[\"')])", r"\g<1>?v=" + tok, s)
        if s2 != s:
            open(f, "w", encoding="utf-8").write(s2)
    print("cache token", tok, "- now run update_sri.py and the audits")


if __name__ == "__main__":
    main()
