# Tested scope

The public source was tested locally with Node.js 24, Python 3.13, Playwright 1.63.0 and system Chromium. These are factual local results, not a claim that a remote GitHub Actions run has completed.

## Passed

- Relay spring, Bézier and 28-strip warp mathematical tests.
- Milo pure-timeline test: over 2200 states, finite values, stable seek, causal app state, continuous camera and no floor intersection in the analytic poses.
- Controls at 1280px and 390px: five visible wheel items in the list middle; keyboard/Home/End; wheel; pointer drag; interruption; snap; play/pause; reduced motion; deterministic forward/reverse/repeated renderAt; no horizontal document overflow or runtime JS errors.
- Public Relay and Canvas Lab previews at 1280px and 390px: arbitrary/repeated seek, decoded embedded images/fonts, no network requests and no JS errors. Canvas Lab's result selection and info open/Escape close were checked.
- Root gallery has no horizontal overflow at those widths.
- Both device entry points compiled with esbuild/Three.js. No proprietary GLB was included in the test package; a fresh runtime check against a user's own model remains necessary.
- HyperFrames lint for the public Relay composition.
- The copied MIDI code was actually rerun outside the public source directory with a separately held GeneralUser bank. All seven stems rendered. Master WAV/MP3 duration: 18 seconds, stereo 48kHz, WAV 24-bit. Measured WAV: -14.10 LUFS / -1.19 dBTP; MP3: -14.10 LUFS / -1.13 dBTP. These readings describe that local run, not a promise for changed banks/settings.
- Source inventory heuristic audit excludes restricted model/media files and checks common credential patterns and private paths. This is not a security/legal guarantee. GitHub Advanced Security scanning was unavailable for the new repository; no claim of a completed GitHub secret scan is made.

No new full MP4 render, native Safari/device performance measurement, screenshot-based visual QA, or listening/subjective music acceptance was performed for this public-source release. The reference-assets substitutions intentionally change the earlier private examples' pixels.

## Reproduce

Run root `npm test` and `npm run test:browser` after the setup in README. Browser tests use Playwright's bundled Chromium by default or `CHROMIUM_PATH` when supplied. Device builds and MIDI rendering are optional per-example setup, not secretly downloaded by the default test suite. GitHub CI runs only the source and dependency-free browser suite; a first successful remote run must be verified separately.
