"""Check same-site static assets and every linked page after the Next export."""
from html.parser import HTMLParser
from urllib.parse import urlparse, unquote, urljoin
from pathlib import Path

out=Path(__file__).resolve().parents[1]/"out"
references=set()
class Links(HTMLParser):
    def handle_starttag(self,tag,attrs):
        for k,v in attrs:
            if k in ('src','href') and v and not v.startswith('#'):
                url=urlparse(urljoin('/'+page.relative_to(out).as_posix(),v))
                if not url.scheme and not url.netloc:
                    references.add(unquote(url.path).lstrip('/'))

pages=list(out.rglob('*.html'))
assert pages, 'Run npm run build first'
for page in pages:
    Links().feed(page.read_text())
missing=[r for r in references if not ((out/r).is_file() or (out/r/'index.html').is_file())]
if missing:raise SystemExit('Missing export targets: '+str(missing))
print(f"{len(pages)} pages, {len(references)} unique local links and assets checked.")
