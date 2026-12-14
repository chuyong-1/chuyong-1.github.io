#!/usr/bin/env python3
"""Bundle + minify the site's CSS/JS into dist/.

Usage:  python3 tools/build.py [path/to/esbuild]
Needs esbuild (npm i esbuild). Edit the source files in the repo root, then re-run this
and commit dist/ together with index.html (the ?v= cache-busting hashes are rewritten).

- dist/site.min.css : every stylesheet, in cascade order
- dist/core.min.js  : what the page needs immediately (loaded with defer)
- dist/fx.min.js    : heavy cinematic/demo code, loaded after the page has finished loading
"""
import hashlib, re, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ESBUILD = sys.argv[1] if len(sys.argv) > 1 else 'esbuild'

CSS = ['styles', 'cursor', 'skills', 'demos-a', 'demos-b', 'homage', 'interludes', 'scenes-a', 'scenes-b',
       'blackhole', 'cipher', 'modes', 'palette', 'mission', 'ghgraph']
CORE = ['cursor', 'skills', 'blackhole', 'cipher', 'modes', 'palette', 'mission', 'ghgraph', 'sound', 'main']
FX = ['demos-a', 'demos-b', 'homage', 'scenes-a', 'scenes-b', 'interludes']


def minify(src: str, loader: str) -> str:
    r = subprocess.run([ESBUILD, f'--loader={loader}', '--minify', '--target=es2019' if loader == 'js' else '--target=chrome90,safari14,firefox90'],
                       input=src, capture_output=True, text=True)
    if r.returncode:
        sys.exit(r.stderr)
    return r.stdout


def build(names, ext, loader, out):
    parts = []
    for n in names:
        parts.append(f'/* ---- {n}.{ext} ---- */\n' + (ROOT / f'{n}.{ext}').read_text(encoding='utf-8'))
    joined = ('\n;\n' if ext == 'js' else '\n').join(parts)
    code = minify(joined, loader)
    (ROOT / 'dist').mkdir(exist_ok=True)
    (ROOT / 'dist' / out).write_text(code, encoding='utf-8')
    return hashlib.sha1(code.encode()).hexdigest()[:8], len(joined), len(code)


if __name__ == '__main__':
    hashes = {}
    for names, ext, loader, out in [(CSS, 'css', 'css', 'site.min.css'), (CORE, 'js', 'js', 'core.min.js'), (FX, 'js', 'js', 'fx.min.js')]:
        h, a, b = build(names, ext, loader, out)
        hashes[out] = h
        print(f'{out:14s} {a/1024:7.1f} KB -> {b/1024:6.1f} KB  v={h}')
    html = (ROOT / 'index.html').read_text(encoding='utf-8')
    for out, h in hashes.items():
        html = re.sub(rf'dist/{re.escape(out)}(\?v=[0-9a-f]+)?', f'dist/{out}?v={h}', html)
    (ROOT / 'index.html').write_text(html, encoding='utf-8')
