"""Explicit upstream download, only after review. No credentials or paid API."""
from pathlib import Path
import argparse,urllib.request,hashlib
p=argparse.ArgumentParser();p.add_argument('--accept-license',action='store_true');args=p.parse_args()
if not args.accept_license:
 p.error('Read GeneralUser-LICENSE.txt and https://github.com/ad-si/GeneralUser before using --accept-license. The bank is not MIT/CC0.')
root='https://raw.githubusercontent.com/ad-si/GeneralUser/master/'
for remote,local in [('LICENSE.txt','GeneralUser-LICENSE.txt'),('GeneralUser.sf2','GeneralUser.sf2')]:
 dest=Path(__file__).resolve().parent/local
 with urllib.request.urlopen(root+remote,timeout=120) as response:data=response.read()
 if local.endswith('.sf2') and not (data[:4]==b'RIFF' and data[8:12]==b'sfbk'):raise SystemExit('Upstream did not return a valid SoundFont; no file written.')
 dest.write_bytes(data);print(local,len(data),'bytes SHA256',hashlib.sha256(data).hexdigest())
