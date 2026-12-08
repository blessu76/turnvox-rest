#!/bin/sh
set -eu
cd "$(dirname "$0")"

# Check the HTML structure and local page, anchor and versioned asset links.
python3 - <<'PY'
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit
import re

root = Path.cwd()
routes = ('', 'translate', 'privacy', 'terms')
pages = {root / locale / route / 'index.html' for locale in ('', 'ko') for route in routes}
void = set('area base br col embed hr img input link meta param source track wbr'.split())
errors = []


class Document(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.stack = []
        self.ids = set()
        self.links = []
        self.labels = []
        self.tags = {}
        self.doctype = False

    def issue(self, message):
        errors.append(f'{self.path.relative_to(root)}:{self.getpos()[0]}: {message}')

    def handle_decl(self, decl):
        if decl.lower() == 'doctype html':
            self.doctype = True

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        self.tags[tag] = self.tags.get(tag, 0) + 1
        if len(attrs) != len(attributes):
            self.issue(f'duplicate attributes on <{tag}>')
        if tag == 'html':
            expected = 'ko' if self.path.relative_to(root).parts[0] == 'ko' else 'en'
            if attributes.get('lang') != expected:
                self.issue(f'<html lang> must be {expected}')
        element_id = attributes.get('id')
        if element_id:
            if element_id in self.ids:
                self.issue(f'duplicate id {element_id}')
            self.ids.add(element_id)
        for name in ('href', 'src'):
            if name in attributes:
                self.links.append(attributes[name])
        if tag == 'label' and 'for' in attributes:
            self.labels.append(attributes['for'])
        if tag not in void:
            self.stack.append(tag)

    def handle_endtag(self, tag):
        if not self.stack or self.stack[-1] != tag:
            self.issue(f'unexpected closing tag </{tag}>')
        else:
            self.stack.pop()

    def finish(self):
        self.close()
        if not self.doctype or self.stack:
            self.issue(f'HTML doctype missing or unclosed tags {self.stack}')
        for tag in ('html', 'head', 'title', 'body', 'main', 'h1'):
            if self.tags.get(tag) != 1:
                self.issue(f'expected one <{tag}>')
        for label in self.labels:
            if label not in self.ids:
                self.issue(f'missing label target {label}')


def check_link(path, ref, documents):
    url = urlsplit(ref)
    if url.scheme or url.netloc:
        return
    target = path
    if url.path:
        base = root if url.path.startswith('/') else path.parent
        target = (base / unquote(url.path).lstrip('/')).resolve()
        if target.is_dir():
            target /= 'index.html'
    if root not in target.parents or not target.is_file():
        errors.append(f'{path.relative_to(root)}: broken link {ref}')
        return
    if url.fragment and (target not in documents or unquote(url.fragment) not in documents[target].ids):
        errors.append(f'{path.relative_to(root)}: missing anchor {ref}')
    if target.suffix in ('.css', '.js', '.woff2') and not parse_qs(url.query).get('v'):
        errors.append(f'{path.relative_to(root)}: missing asset version {ref}')


documents = {}
for path in sorted(pages):
    if not path.is_file():
        errors.append(f'{path.relative_to(root)}: missing page')
        continue
    document = Document(path)
    document.feed(path.read_text(encoding='utf-8'))
    document.finish()
    documents[path] = document

for path, document in documents.items():
    for ref in document.links:
        check_link(path, ref, documents)
for path in (root / 'assets').glob('*.css'):
    for ref in re.findall(r'url\(["\']?([^"\')]+)', path.read_text(encoding='utf-8')):
        check_link(path, ref, documents)

if errors:
    raise SystemExit('\n'.join(errors))
print(f'{len(documents)} pages: HTML structure, labels, links, anchors and asset versions passed')
PY

# Smoke tests for the DOM-free translation logic. Skipped when Node is absent.
if command -v node >/dev/null 2>&1; then
  node --test test/
else
  echo 'node not found; skipping test/ (node --test)'
fi
