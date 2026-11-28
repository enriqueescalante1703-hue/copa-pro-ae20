# Contributing

Open an issue or pull request with a focused change and a runnable example. Keep SKILL.md short and route advanced material into one-level reference documents.

For components, include keyboard/accessibility behavior, reduced motion, destroy/cleanup, deterministic frame control, a 390px layout check, and interruption tests. For video, test reverse/random seek and state causality. Avoid heavy dependencies for a small DOM effect.

Do not commit credentials, private data, unlicensed assets, reference videos, model binaries, SoundFonts, node_modules or rendered media. Inspect embedded data URIs too. Preserve notices for separately licensed dependencies/assets.

Run `npm test` and relevant browser tests. State what you actually checked. A technical test is not visual or listening acceptance. Don't submit unrelated visual redesigns of an approved example with a bug fix.
