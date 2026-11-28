#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
python compose.py
ffmpeg -hide_banner -y -f f32le -ar 48000 -ac 2 -i mix.f32 -af 'loudnorm=I=-14:TP=-1.2:LRA=7:print_format=json' -f null - >/dev/null 2>loudness-pass1.log
python master.py
