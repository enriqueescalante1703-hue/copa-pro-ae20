# Motion design skill

A practical agent skill for **product motion design**: directed HTML films, kinetic type, UI choreography, iOS-style controls, true-3D device launches, and MIDI music timed to picture.

Built by [Atlas Messenger](https://github.com/theatlasteam). The skill is in [`SKILL.md`](SKILL.md); examples are real source projects, not screenshots or prompt-only descriptions.

## Install the skill

With the Skills CLI:

```sh
npx skills add theatlasteam/motion-design-skill
```

Or clone the repository and copy the **whole repository**, including `examples/` and `references/`, into your agent's skills directory as `motion-design`. Point your agent at `SKILL.md` if it does not support skill discovery. Do not copy only the Markdown: the examples are part of the skill.

## Try it now

```sh
git clone https://github.com/theatlasteam/motion-design-skill.git
cd motion-design-skill
python3 -m http.server 8000
```

Open **http://localhost:8000/** for the gallery. Controls, Relay preview, and Canvas Lab work without npm or network assets. Some text inside examples is Russian; instructions and public API documentation are in English.

| Example | What it teaches | Setup |
| --- | --- | --- |
| [Motion controls](examples/controls/motion-controls.html) | Wheel picker, rolling number, segmented control, inertial ruler; interactive physics and deterministic frame control | Open HTML |
| [Relay launch](examples/relay/preview.html) | 28s kinetic-type → warped UI → cursor actions → launch; standalone preview and HyperFrames composition | Preview works directly; `npm ci` in example for Studio/render |
| [Canvas Lab](examples/composer/index.html) | 20s finite composer, typing-linked camera move, Send, independent interactive-result reveal | Open HTML |
| [Device Studio](examples/device-studio/README.md) | 6s 9:16 real-GLB spin, studio lights, editable display texture | Bring a licensed GLB; see README |
| [Milo launch](examples/milo-launch/README.md) | 22s hook → spin → app action → route result → usage → brand; editable copy | Bring a licensed GLB; see README |
| [MIDI score](examples/midi-score/README.md) | Original 18s, 128 BPM, seven-part MIDI; sample instruments, stems, two-pass master | Python + FFmpeg + separately obtained SoundFont |

No paid account or model API is needed for the dependency-free examples. Device and music examples need local dependencies and assets described in their READMEs. No hosted live demo or rendered MP4 release is implied by this repository.

## Ask an agent

- “Use motion-design to make a three-second kinetic intro. HTML only.”
- “Build a wheel picker with two tilted options above and below the selected item.”
- “Make a prompt field whose camera follows typing and arrives at Send.”
- “Adapt the Milo launch story to my app; use my licensed device model.”
- “Preserve this HTML choreography and export through HyperFrames.”
- “Write MIDI and render sampled instruments to match these picture cues.”

## Technical approach

**Interactive:** pointer capture → 1:1 drag → velocity projection → interruptible spring.

**Offline rendering:** `frame / fps` → deterministic `paint(seconds)` → DOM, camera, shader, cursor, and app state. A GSAP setter bridge updates paint even when seek callbacks are suppressed. Do not export a live animation by hoping a wall-clock loop advances at the right speed.

Controls expose `setValue(value)` for physical interactive motion and `renderAt(value)` for deterministic fractional values. The demo wrapper's `MotionDemo.renderAt(seconds)` maps time to those values.

## Tests

Node.js 22+ recommended. Python 3 is needed for rebuild scripts; FFmpeg is needed only for audio/video export.

```sh
npm install
npm test
npx playwright install chromium
npm run test:browser
# If using a system browser:
CHROMIUM_PATH=/path/to/chromium npm run test:browser
```

The automated browser suite checks the controls, standalone Relay, Canvas Lab, timeline determinism, keyboard/pointer behavior, narrow layouts, and runtime errors. It does not claim visual or listening approval. Device assets and full video rendering are optional and not part of the default test run. See `TESTING.md` for the actual tested scope.

## Rights and public-source changes

Original code/documentation: **MIT**. Embedded Geist: **SIL OFL**, full license next to each example. GSAP/HyperFrames/Three.js and SoundFont assets retain their respective terms; npm dependencies are not relicensed by the root license.

The public examples deliberately differ from the original private prototypes:

- The macOS Tahoe cursor is **not** redistributed. A newly drawn MIT pointer replaces it.
- Canvas Lab is fictional. Google Sans, Google logos, official videos, and screenshots are **not** bundled. Official Gemini references are linked in [`references/gemini.md`](references/gemini.md).
- The third-party iPhone GLB and any HTML containing it are **not** distributed. Obtain your own licensed model; a source-code license cannot grant model redistribution rights.
- Device photo slots use clearly labelled original placeholder cards generated locally, not unlicensed brand photography. Replace them before a real campaign.
- GeneralUser GS is downloaded only through an explicit setup script after license review; it is not relabelled MIT or CC0. No commercial-rights guarantee is made for external instruments or media.

See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) and [`references/asset-rights.md`](references/asset-rights.md).

## Contribute

Keep examples small and runnable. Add a sample, a README, and a deterministic test when adding a new component. Do not commit personal user data, credentials, model binaries, node_modules, renders, or licensed reference media. See [`CONTRIBUTING.md`](CONTRIBUTING.md).
