# MIDI → sampled instruments → master

Original 18-second 128 BPM score in D minor for a product edit. Seven MIDI parts: drums, bass, electric piano, marimba/pluck, warm pad, crystal lead, reverse-cymbal transitions. The saved MIDI is reloaded for rendering, not replaced by a hidden procedural oscillator track.

This is a reproducible candidate, not an approved sonic logo. The repository contains **code**, not an already rendered master or the SoundFont binary.

## Setup

Requires Python 3, NumPy, Mido, TinySoundFont, FFmpeg and potentially a C/C++ compiler.

```sh
python3 -m pip install numpy mido==1.3.3
# Offline generate_simple rendering does not need PyAudio/PortAudio:
python3 -m pip install --no-deps tinysoundfont==0.3.7
# Read GeneralUser-LICENSE.txt and upstream terms first, then explicitly fetch:
python3 fetch-instruments.py --accept-license
bash render.sh
```

`fetch-instruments.py` retrieves GeneralUser GS from its upstream mirror and stores the license. It does not turn the bank into MIT or CC0. Review the historical sample-origin caveat and current upstream terms, especially for commercial redistribution. If you already have a permitted bank, place it at `GeneralUser.sf2`; instrument programs may differ with another bank.

Source: https://github.com/ad-si/GeneralUser
Author: https://www.schristiancollins.com/generaluser

## Outputs

- `Atlas-128bpm.mid`: multitrack MIDI and picture cue markers.
- `stems/*.f32`: separate 48kHz, stereo, 32-bit float raw PCM, **not WAV**.
- `mix.f32`: premaster.
- `Atlas-In-the-Moment-18s.wav`: 48kHz stereo 24-bit mastered output.
- `Atlas-In-the-Moment-18s.mp3`: MP3.
- `score-info.json`: instruments, cues, notes, actual SoundFont hash.
- loudness reports / `verification.json`: measurements from your run.

```sh
ffmpeg -f f32le -ar 48000 -ac 2 -i stems/keys.f32 -c:a pcm_s24le keys.wav
```

The render script measures the current mix, then passes those measured values to the second loudnorm pass. Do not reuse old measurements after editing. The arrangement contains silence/space around a picture cut, a return of the groove, and a final cadence with a controlled tail.

Change notes, arrangement and cues in `compose.py`. `master.py` measures encoded outputs, checks duration/PCM, and marks listening as not performed. Numerical success does not mean the music was listened to or artistically approved. This example does not call ElevenLabs, a neural music service, or a paid API.
