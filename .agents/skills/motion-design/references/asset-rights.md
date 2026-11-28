# Asset and privacy checklist

Before a public push, inventory original code, dependencies, fonts, models, logos, photos, sounds, voice exports and reference videos separately. A license on code does not cover adjacent assets.

Never commit account cookies, signed download URLs, private workspace links, tokens, user uploads by default, logs containing credentials, node_modules, or built HTML with an embedded restricted model. Review actual file contents, not just extensions; base64 data inside HTML can contain the asset you meant to exclude.

The public pack includes original source and an original cursor. Geist is embedded under SIL OFL with the complete license. GSAP is installed from npm with its own licensing; don't label it MIT. Three.js is MIT but does not license a model rendered by it.

The original third-party device reference was “Apple iPhone 18 Pro Max Black 2026” by extraakash / Aakash Mansukhani, under Sketchfab Free Standard, not CC BY. It is a third-party concept model, not official Apple CAD. It is NOT in this repository. The owner must obtain a permitted copy directly and evaluate current terms. Don't bypass login, payment, download restrictions or redistribution limits.

Original model page: https://sketchfab.com/3d-models/apple-iphone-18-pro-max-black-2026-8fd804a9b0ea49249de3f1e0450fbc9c
Terms: https://sketchfab.com/licenses

If substituting a permissively licensed model, verify its author/license, matching display surface, normal direction, UV mapping, local axes and scale. The current material/mesh-name assumptions are specific; a random GLB will not be a drop-in replacement.

Official reference videos, Google brand graphics, Google Sans and macOS Tahoe cursors are not included. Link to upstream inspiration instead of embedding third-party media in a repository claimed to be all-MIT.

GeneralUser GS has its own full license and historical-sample caveat. Download only after review; no blanket legal assurance of commercial clearance. Consult qualified counsel when rights are material to a campaign.
