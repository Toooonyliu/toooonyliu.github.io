"""Build a self-contained public trip page. Only template-listed files are read."""
from pathlib import Path
import base64
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
DEST = ROOT / 'index.html'


def build():
    template = (ROOT / 'tools/page.html').read_text(encoding='utf-8')
    sprites = {}

    def asset(match):
        name = match[1]
        value = (ROOT / name).read_bytes()
        assert value.startswith(b'RIFF') and value[8:12] == b'WEBP', name
        key = '--sprite-' + Path(name).stem
        sprites[key] = 'url(data:image/webp;base64,' + base64.b64encode(value).decode() + ')'
        return f'var({key},none)'

    def embed(match):
        name = match[1] or match[2]
        tag = 'style' if name.endswith('.css') else 'script'
        source = (ROOT / name).read_text(encoding='utf-8')
        assert source.strip() and '</' + tag not in source.lower(), name
        if tag == 'style':
            source = re.sub(r'url\((\w+\.webp)\)', asset, source)
        source = '\n'.join(line.rstrip() for line in source.splitlines())
        return f'<{tag} data-file="{name}">\n{source}\n</{tag}>'

    page = re.sub(r'<link rel="stylesheet" href="([\w.-]+\.css)">|<script src="([\w.-]+\.js)"></script>', embed, template)
    # Give the parser the travel details and controls before the large images and street data.
    images = '\n'.join('<style>:root{' + key + ':' + sprites[key] + '}</style>'
                       for key in ('--sprite-heads', '--sprite-sky', '--sprite-journeys', '--sprite-activities', '--sprite-shore', '--sprite-paper', '--sprite-objects'))
    page = page.replace('<!-- illustrations -->', images)
    assert '<script src=' not in page and 'rel="stylesheet"' not in page
    assert page.index('data-file="app.js"') < page.index('data-file="streets.js"')
    return page


if __name__ == '__main__':
    result = build()
    if '--check' in sys.argv:
        if result != DEST.read_text(encoding='utf-8'):
            raise SystemExit('Run python3 tools/build.py before deploying.')
    else:
        DEST.write_text(result, encoding='utf-8')
    print('Standalone page, bytes:', len(result.encode()))
