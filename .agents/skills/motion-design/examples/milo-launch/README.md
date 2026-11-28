# Milo / full mobile launch

Fictional route-planning app; 22-second 1080×1920 portrait launch template. A true-3D GLB device and Canvas screen share one rig; DOM typography and camera moves create a full product story.

## Setup

```sh
npm install
npm run prepare:assets
# Supply your separately licensed compatible model as iphone18.glb.
npm run build
npm test
```

Open `milo-iphone-launch-template.html` locally. The GLB and built HTML are NOT included or MIT-licensed by this repository. Read `../device-studio/README.md` for reference-model provenance, mesh/UV assumptions and setup. The placeholder cards are labelled original graphics, not stock photos; use your own licensed art for a real campaign. Optional Geist font files need their full SIL OFL license.

## Story

| Seconds | Event |
| --- | --- |
| 0–2.3 | Two-part typographic hook |
| 1.95–4.6 | Eased 3D device reveal |
| 4.25–6.4 | Product promise |
| 6.18–10.5 | Macro move to display, select places, press route |
| 10.22–13.7 | Pull back, draw route and result card |
| 14.1–18 | Start navigation, progress |
| 18–22 | Brand and closing line; stop, not infinite loop |

Edit `milo.config.json` for copy/app content, `timeline.mjs` for pose/camera/action timing, `milo-screen.js` for animated screen UI, `overlay.js` for type, `main.js` for studio/render/player.

The built template includes play/replay/scrub/chapters, a text editor, static screen upload and HTML download. Download is HTML, not MP4. A static upload replaces animated UI rather than making a new app recording. Capture the DOM and WebGL together for final video.

`window.iPhonePreset.pause()`, `seek(seconds)`, `getState()`, `getInfo()`, `setScreen(dataURL)`, `resetScreen()` operate after `window.__ready`. `npm test` validates the pure timeline without a GLB; actual WebGL/model checks need your asset. This source distribution is not a claim that a fresh full video render or visual acceptance has occurred.

Third-party model terms and Three.js are separate from MIT. Never publish the generated model-containing HTML as an open model pack unless your license allows it.
