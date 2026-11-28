# Music and sound design

Make an arrangement for the edit, not a random loop under it. First determine duration, emotional role, tempo, instruments, density, speech priority, 5–8 picture cues, and a deliberate ending.

Keep music and event-based SFX separate. Don't sound every letter. Place a click on the real press/release, use a short rise before an arrival when useful, and leave space before an important reveal. One generative prompt cannot promise sample-accurate transient placement.

When MIDI/instruments are requested, compose actual separate MIDI parts, obtain a permitted SoundFont/SFZ, reload the saved MIDI, render those instruments, and mix. Don't replace this with random oscillators or make a paid API mandatory. `examples/midi-score/` includes the original composition and renderer but not the SoundFont binary.

Use restrained EQ, transients and sidechain by ear. An initial web master target might be 48kHz/24-bit stereo, around -14 LUFS integrated with true peak below -1dBTP; destination requirements and the material take priority. Use the measured values from pass one in pass two, and measure after MP3/AAC encoding too. Never substitute made-up loudnorm readings.

Separate numerical validation from listening approval. Duration, channels, finite samples, decoding, LUFS and true peak don't establish artistic quality. If listening is unavailable, state that and hand the candidate to the user. The included score remains a candidate, not an approved sonic identity.

Music is opt-in. Paid generation requires service/budget approval, current terms, and secure credential handling. An AI service's permission to use music in a video may not allow public distribution of the track or stems.

For live previews, resume Web Audio from a user gesture without blocking the visual clock. Test rejected and forever-pending resume promises and stalled audio clocks. For video, mix on exact sample/timeline positions offline.

Deliver the agreed mix, silent video version, MIDI, actual stems if permitted, cue sheet and licenses. A brief or composition plan alone is not generated audio.
