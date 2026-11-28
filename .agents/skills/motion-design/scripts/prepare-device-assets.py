"""Generate original labelled placeholder cards. Run inside a device example.
No remote requests, downloads, models or fonts. Replace cards with your licensed art.
"""
from pathlib import Path
p=Path('assets');p.mkdir(exist_ok=True)
for name,title,color in [('coffee','Coffee photo','#a98769'),('books','Bookshop photo','#7b9074'),('park','Park photo','#6b968a')]:
 svg=f'''<svg xmlns="http://www.w3.org/2000/svg" width="720" height="480" viewBox="0 0 720 480"><rect width="720" height="480" fill="{color}"/><rect x="32" y="32" width="656" height="416" rx="22" fill="none" stroke="#ffffff88" stroke-width="2"/><text x="360" y="220" text-anchor="middle" font-family="Arial,sans-serif" font-size="36" fill="white">{title}</text><text x="360" y="269" text-anchor="middle" font-family="Arial,sans-serif" font-size="24" fill="white">Replace with your licensed image</text></svg>'''
 f=p/(name+'.svg')
 if f.exists(): print('Kept',f)
 else:f.write_text(svg);print('Created',f)
