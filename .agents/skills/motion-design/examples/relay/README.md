# Relay launch / HyperFrames

Fictional SaaS: 28 seconds, 1600×1000, 60fps, silent. `preview.html` is a standalone browser player. `index.html` is the deterministic HyperFrames composition, intentionally not wall-clock autoplay.

```sh
npm ci
npm test
npm run lint
npm run preview
npm run render
```

The postinstall script copies GSAP from the installed npm dependency into `assets/gsap.min.js` for local capture. Review your installed dependency licenses. No vendored GSAP binary is relicensed as MIT.

`npm run render` writes `renders/relay-launch.mp4`. For an environment without GPU:

```sh
npx hyperframes render -o renders/relay-launch.mp4 --fps 60 --quality high --workers 1 --low-memory-mode --no-browser-gpu --strict-all --no-best-effort
```

Use `npx hyperframes browser ensure` or `HYPERFRAMES_BROWSER_PATH` if needed. Versions in package-lock are a historical tested baseline, not a claim to be latest. A clone contains sources, not a pre-exported MP4.

## Choreography

0–4s: kinetic typography → curved interface reveal → Introducing Relay.
4–8s: cursor-led macro move and action.
8–14s: pick up a task and drag it to Shipped.
14–18s: related team updates.
18–22s: Launch project, press, success.
22–28s: directed UI exit and brand finish.

Geist 400/500/600/700 is embedded under SIL OFL (full text in `GEIST-LICENSE.txt`). The public pointer is original MIT artwork on a 128px canvas with (2,2) hotspot; it replaces a private reference cursor and is not an OS asset.

`window.__timelines['relay-launch']` is paused GSAP; a numeric setter calls paint, including suppressed-callback seek. `window.seek(seconds)` and `motionStudy` are available. Initialize fonts/images before measuring words. Shader, type, cursor, actions, and camera share scene time.

`motion-core.mjs` contains pure springs, Bézier and cylindrical strip geometry. `test-motion.mjs` tests math. Public substitutions retain timing, not a promise of pixel identity with an earlier private version. Automated checks are not visual acceptance.
