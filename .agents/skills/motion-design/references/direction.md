# Direction and motion recipes

## Attention handoff

Write the film as a sequence of connected causes. A cursor arrives at an element, presses, the UI changes, the camera follows the changed object, the next phrase explains its value. Do not insert unrelated feature cards just because another transition is available.

For a new direction, prototype one finished shot first. Keep approved scenes stable during local changes. Different products need different narratives: do not force a route-planning story onto a messenger.

## Type and UI entrance

Measure actual words only after the used font faces finish loading. Center the composition as a group, reflowing earlier words when another arrives. Separate opacity, blur, and position. Visibility should precede the settling, and blur should clear before the interesting overshoot.

Relay's text spring starts at damping .56/frequency 11 and camera spring .72/10, then blends exactly to the terminal state. They are art-directed examples, not universal physical constants. A short overshoot is enough; preserve reading time.

A curved interface entrance needs per-strip geometry. Relay uses 28 horizontal slices on a cylindrical arc. Drive diagonal translation with one progress parameter from the first instant; avoid a disconnected vertical move followed by a horizontal one.

## Cursor and macro camera

Put cursor and UI under the same scene transform. Compute click/drag targets in their common coordinate space, then project to screen. Account for the pointer hotspot; scaling the PNG/SVG canvas is not the same as scaling its visible mark.

The public cursor uses a 128×128 SVG with tip at (2,2). At a CSS width of 56px the hotspot correction is -0.875px per axis. It is a newly drawn pointer, not an extracted operating-system cursor.

Use Bézier travel with acceleration and braking, a readable hover, compression on press, release, and an actual UI response. On drag, show pickup/tilt, travel, landing, counters, and related updates. Zoom enough to read the action on the intended viewing device.

## Composer tracking

The empty field must visibly have two rounded ends. Grow a finite field during typing; long filled content may intentionally extend beyond the frame. Place text and controls in measured regions. Keep a guard band before Send, and recompute after fonts load.

Start camera movement with typing; follow the insertion point throughout the shot, brake near Send, then perform hover/press/release. Reveal the result in a separate transition and demonstrate an action inside it. Never morph an input bar into the answer.

## Studio device

A neutral studio is not a generic colorful mesh background. Use broad reflection cards and separate glass/metal/lens materials. Normalize one rig, keep screen texture and model together, and use a calmer long-lens camera. Actual WebGL PBR is not path tracing; labels must match the renderer.

For a full launch, stage hook → device reveal → focused in-app action → result → use → brand, with pauses for reading. Use camera moves, not independently floating screen overlays.
