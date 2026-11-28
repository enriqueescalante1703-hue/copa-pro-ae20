"""Conservative source inventory audit, not a guarantee that no secret can exist."""
from pathlib import Path
import re,json
root=Path(__file__).resolve().parents[1]
excluded={'node_modules','.git','__pycache__','renders','stems','pydeps','assets'}
# assets/original-pointer.svg is included and audited; generated device assets are excluded.
files=[]
for p in root.rglob('*'):
 if not p.is_file():continue
 rel=p.relative_to(root)
 if any(x in {'node_modules','.git','__pycache__','renders','stems','pydeps'} for x in rel.parts):continue
 if ('device-studio/assets/' in str(rel) or 'milo-launch/assets/' in str(rel) or str(rel)=='examples/relay/assets/gsap.min.js'):continue
 if p.name in {'verification.json','verification-browser.json','score-info.json'} or p.suffix in {'.log','.pyc'}:continue
 if p.name in {'bundle.js','iphone18-studio-9x16.html','milo-iphone-launch-template.html'}:continue
 files.append(p)
issues=[]
for p in files:
 rel=str(p.relative_to(root))
 if p.suffix.lower() in {'.glb','.gltf','.sf2','.mp3','.mp4','.wav','.f32','.cur','.ttf','.png','.zip'}:issues.append(rel+': unexpected binary/media')
 text=p.read_text()
 # Don't inspect the scanner's own literal patterns as leaks.
 if p==Path(__file__).resolve():continue
 patterns=[r'gh[pousr]_[A-Za-z0-9]{30,}',r'github_pat_[A-Za-z0-9_]{30,}',r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----',r'AKIA[0-9A-Z]{16}',r'file://%7B',r'session-file://',r'https://app\.notion\.com/p/[0-9a-f]{32}',r'/data/(?:\.agent-service|gemini-promo|motion-test|ai-toons)/']
 for pattern in patterns:
  if re.search(pattern,text):issues.append(rel+': private path / potential credential')
 if re.search(r'data:image/png;base64,',text):issues.append(rel+': unexpected embedded PNG (OS cursor substitution audit)')
 if re.search(r'@font-face[^}]*font-family:GoogleSans',text):issues.append(rel+': unexpected Google font')
 if 'data:model/' in text or 'data:application/octet-stream;base64' in text:issues.append(rel+': embedded binary model candidate')
assert not issues,'\n'.join(issues)
print(json.dumps({'source_files':len(files),'forbidden_assets_or_obvious_secrets_found':False,'scope':'heuristic inventory audit, not legal or security guarantee'}))
