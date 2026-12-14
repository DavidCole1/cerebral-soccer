"""Create a separate contact-only preview from the staged public directory."""
from pathlib import Path
import sys,shutil
source,out=map(Path,sys.argv[1:])
if not (source/'book.html').is_file() or 'noindex' not in (source/'vercel.json').read_text():
 raise ValueError('Use a verified preview stage')
shutil.copytree(source,out)
for filename in ('index.html','game-review.html','about.html','training.html','book.html'):
 page=out/filename
 page.write_text(page.read_text().replace('href="/book"','href="/index.html#contact"'))
(out/'booking.js').write_text('// Contact-only fallback.\n')
