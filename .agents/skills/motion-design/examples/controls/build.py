from pathlib import Path
p=Path(__file__).parent
s=(p/'demo-shell.html').read_text().replace('/*__COMPONENT_CSS__*/',(p/'motion-components.css').read_text()).replace('/*__COMPONENT_JS__*/',(p/'motion-components.js').read_text())
(p/'motion-controls.html').write_text(s)
print('Built standalone HTML:',len(s.encode()),'bytes')
