# Deterministic rendering

Separate an authoring player from an offline composition. A player can advance a timeline with RAF; the render composition must not depend on wall-clock scheduling.

```js
function paint(seconds) {
  // Derive EVERY state from seconds: no accumulating transforms or random seeds.
  drawCamera(seconds);
  drawUI(seconds);
  drawCursor(seconds);
  drawShader(seconds);
}
```

For arbitrary seek, derive data state too: selected items, route progress, counters, hover/pressed state and captions. Avoid state that assumes the previous frame was visited. Seed procedural layout once or compute deterministically.

## HyperFrames / GSAP

The Relay example pins the historical working versions in its lockfile. Check current documentation before upgrading; don't claim an old tested version is the latest.

- Define composition ID, start, duration, width, height, and fps on the root.
- Load actual fonts and decode images, measure, then register the paused timeline.
- Animate a numeric clock with a setter that calls `paint(t)`, not only an onUpdate callback. `seek(t, true)` can suppress callbacks.
- Register under `window.__timelines[id]`.
- Keep all capture-time assets local. Remove independent RAF, autoplay and uncontrolled shader time from the composition.
- Keep preview player chrome outside the captured stage.

Use `examples/relay/scripts/hyperframes-clock.js` as a minimal bridge. Test forward, reverse, arbitrary seek and identical repeated times. Compare semantics after fonts and cursor substitutions; the public example is not claimed pixel-identical to private prototypes.

## Export

For a requested MP4, perform the actual render and decode test. Inspect ffprobe duration, dimensions, frame count, fps, and audio presence. Capture DOM overlays and WebGL together; exporting only a device canvas loses the type layer. Do not label HTML, a command, or a render plan as an existing video.

A successful render is not a visual review. A numeric audio report is not listening. Record the checks actually performed.
