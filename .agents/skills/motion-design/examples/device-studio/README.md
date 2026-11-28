# Device Studio / 9:16 true-3D spin

Source code for a 6-second 1080×1920 studio device shot. Three.js/WebGL PBR, softbox environment, separate metal/glass/optical materials, eased full turn and an app rendered into the actual screen texture.

**The GLB is not included.** Do not expect the finished restricted-asset HTML in a public clone.

```sh
npm install
npm run prepare:assets
# Obtain a separately licensed compatible model and save it as iphone18.glb.
npm run build
# Open iphone18-studio-9x16.html locally (do not redistribute unless the model permits it).
```

Requirements: Node.js 22+, Python 3 for local placeholder generation, modern WebGL2 browser. The generated placeholder cards are original labelled art, not photography. Replace `assets/coffee.svg`, `books.svg`, `park.svg` with your licensed images using the same format, or change the build asset mapping. Fonts are optional: default system fallbacks work; add properly licensed `assets/Geist-400.ttf`/500/600/700 plus the license if you choose to embed Geist.

## Model assumptions

The original reference was the third-party “Apple iPhone 18 Pro Max Black 2026” by extraakash / Aakash Mansukhani, Sketchfab Free Standard (NOT CC BY):
https://sketchfab.com/3d-models/apple-iphone-18-pro-max-black-2026-8fd804a9b0ea49249de3f1e0450fbc9c
https://sketchfab.com/licenses

The download is not automated here. Obtain your own permitted copy and review the current license. The reference model is a concept by its author, not official Apple CAD or a verified specification.

The code expects a `Front_Screen` mesh on local +Z, maps XY bounds into UVs, normalizes height to 4.6 units, and tunes named material groups. A different GLB requires adapting `CONFIG.screenMesh`, display UVs, normals, scale and materials. Do not pretend any GLB is plug-and-play.

After initialization:

```js
window.iPhonePreset.pause();
window.iPhonePreset.seek(2.65);
await window.iPhonePreset.setScreen(dataURL);
await window.iPhonePreset.resetScreen();
window.iPhonePreset.getInfo();
```

An uploaded screen is static and crop-to-fill; edit `drawApp(t)` for animated UI. This is rasterized PBR, not path tracing or an official Apple render. MIT applies to original scene code, not the model. Three.js license is retained in `THREE-LICENSE.txt`. Build outputs containing the GLB remain excluded from Git; a separately rendered video is the usual distributable output, subject to your asset license.

Default tests do not validate a model absent from the clone. Check loading, screen geometry, UVs, arbitrary/reverse seek and performance with your actual licensed asset before export.
