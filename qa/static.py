from pathlib import Path
import json,re
count=0
for page in Path('.').glob('*.html'):
 s=page.read_text()
 for j in re.findall(r'<script type="application/ld\+json">(.*?)</script>',s,re.S):json.loads(j)
 for url in re.findall(r'(?:href|src)="([^"]+)"',s):
  v=url.split('?')[0].split('#')[0]
  if ':' in v or not v or v.startswith('/_vercel/'):continue
  assert Path(v.strip('/') if v!='/book' else 'book.html').exists(),(page,v)
  count+=1
 if page.name=='book.html':
  assert all(x in s for x in ['$80 per session','$70 per session']) and '$280' not in s and 'under 18' not in s
 else:
  assert '$80' not in s
 assert not re.search('href="[^"]*#contact">Book Sessions',s)
print(count,'local references verified')
