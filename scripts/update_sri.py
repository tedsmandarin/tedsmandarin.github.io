#!/usr/bin/env python3
"""Compute SHA-384 Subresource Integrity (SRI) hashes for local CSS/JS assets
and update integrity="sha384-..." attributes across all HTML files in the repo."""

import base64
import glob
import hashlib
import os
import re

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(REPO)


def sha384_sri(file_path: str) -> str:
    data = open(file_path, 'rb').read()
    digest = hashlib.sha384(data).digest()
    return 'sha384-' + base64.b64encode(digest).decode('ascii')


def resolve_local(html_file: str, url: str):
    if not url or url.startswith(('http://', 'https://', '//', 'data:', 'mailto:')):
        return None
    clean = url.split('?', 1)[0].split('#', 1)[0]
    if not clean.endswith(('.css', '.js')):
        return None
    if clean.startswith('/'):
        cand = clean.lstrip('/')
    else:
        cand = os.path.normpath(os.path.join(os.path.dirname(html_file), clean))
    return cand if os.path.isfile(cand) else None


def main() -> None:
    cache = {}
    updated_files = 0
    total_tags = 0

    def get_sri(path: str) -> str:
        if path not in cache:
            cache[path] = sha384_sri(path)
        return cache[path]

    tag_re = re.compile(
        r'(<(?:script\b[^>]*\bsrc=|link\b[^>]*\brel=["\']stylesheet["\'][^>]*\bhref=)["\']([^"\']+)["\'][^>]*)(>)',
        re.I,
    )

    for html_file in sorted(glob.glob('**/*.html', recursive=True)):
        orig = open(html_file, encoding='utf-8').read()

        def repl(m):
            nonlocal total_tags
            prefix, url, end = m.group(1), m.group(2), m.group(3)
            local = resolve_local(html_file, url)
            if not local:
                return m.group(0)
            sri = get_sri(local)
            total_tags += 1
            if re.search(r'\bintegrity=["\'][^"\']*["\']', prefix, re.I):
                prefix = re.sub(r'\bintegrity=["\'][^"\']*["\']', f'integrity="{sri}"', prefix, flags=re.I)
            else:
                prefix = prefix + f' integrity="{sri}"'
            return prefix + end

        new = tag_re.sub(repl, orig)
        if new != orig:
            open(html_file, 'w', encoding='utf-8').write(new)
            updated_files += 1

    print(f"Stamped SHA-384 SRI hashes on {total_tags} tags across {updated_files} HTML files ({len(cache)} unique assets).")
    for k in sorted(cache):
        print(f"  {k}: {cache[k][:24]}...")


if __name__ == '__main__':
    main()
