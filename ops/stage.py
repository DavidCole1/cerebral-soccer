"""Assemble only customer assets into a new directory. Use the repository root as cwd."""
from pathlib import Path
from hashlib import sha1
from urllib.request import urlopen
import json,sys
out=Path(sys.argv[1])
out.mkdir(exist_ok=False)
for name in """404.html about.html apple-touch-icon.png book.html booking.css booking.js film-room.html game-review.html google3ea35576224ed995.html images/logo-360.svg index.html main.js og.html privacy.html robots.txt sitemap.xml styles.css training.html""".split():
 if name.endswith('.png'): continue
 target=out/name
 target.parent.mkdir(parents=True,exist_ok=True)
 target.write_bytes(Path(name).read_bytes())
for line in Path('ops/media.sha1').read_text().splitlines():
 digest,name=line.split()
 src=Path(name)
 data=src.read_bytes() if src.exists() else b''
 if sha1(data).hexdigest()!=digest:
  with urlopen('https://360soccertraining.com/'+name,timeout=90) as response:
   data=response.read()
 if sha1(data).hexdigest()!=digest: raise ValueError('Review changed production media before releasing '+name)
 target=out/name
 target.parent.mkdir(parents=True,exist_ok=True)
 target.write_bytes(data)
config=json.loads(Path('vercel.json').read_text())
config['headers']=[{'source':'/(.*)','headers':[{'key':'X-Robots-Tag','value':'noindex'}]}]
(out/'vercel.json').write_text(json.dumps(config,indent=2))
print('Preview only. Media verified.')
