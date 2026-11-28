# Motion controls

Open `motion-controls.html` without dependencies. Includes WheelPicker, RollingNumber, SegmentedControl and RulerPicker.

Original library: `motion-components.css` + `motion-components.js`. Global API: `MotionControls`. No React, Three.js, external fonts, audio or runtime dependencies.

```html
<link rel="stylesheet" href="motion-components.css">
<div id="picker"></div>
<script src="motion-components.js"></script>
<script>
const picker = new MotionControls.WheelPicker(document.querySelector('#picker'), {
  items: ['Think','Research','Write','Create','Review','Launch','Send'],
  value: 3, label: 'Action',
  onChange(text, index) { console.log(text,index); },
  onInteract() { /* pause any external demo timeline */ }
});
picker.setValue(5);                    // interactive spring
picker.setValue(3, {animate:false});  // immediate
picker.renderAt(3.45);                // fractional position, NOT seconds
// picker.destroy();
</script>
```

All classes have `setValue(value,{animate})`, `renderAt(value)`, `position` and `destroy()`. WheelPicker also exposes selected `value`. Do not drive a live spring and an offline timeline simultaneously.

```js
new MotionControls.RollingNumber(el,{value:247,digits:3});
new MotionControls.SegmentedControl(el,{items:['Text','Audio','Video'],value:0});
new MotionControls.RulerPicker(el,{value:60,min:0,max:120,unit:'fps'});
```

Number limits are nonnegative integers up to `10**digits-1`; fractional inputs animate between them. Wheel lists are finite: two tilted rows on each side in the middle, fewer at list ends. The wheel is projected CSS planes, not a 3D device model. Ruler inputs have scale 14px/unit; wheel row height is 58px and cylindrical radius 145px. If changing geometry, change both CSS and drawing math.

## Video

Calculate position from frame/fps; call `renderAt` directly.

```js
const u = Math.max(0,Math.min(1,(frame/fps - .4)/1.1));
const smooth = u*u*u*(u*(u*6-15)+10);
picker.renderAt(3+3*smooth);
```

The standalone demo wrapper accepts seconds: `MotionDemo.select('wheel'|'number'|'segments'|'ruler')`, `MotionDemo.renderAt(seconds)`, `play()`, `pause()`, `state`, `component`. It runs for six seconds, stops on direct manipulation or hidden tabs, and has a scrubber. No audio clock.

Theme tokens: `--mc-ink`, `--mc-muted`, `--mc-accent`, `--mc-track`, `--mc-window`, `--mc-line`, `--mc-font`, `--stage`. Demo supports light/dark.

Pointer capture, 1:1 drag, release-velocity projection, boundary resistance, keyboard, wheel delta modes and focus are supported. Reduced motion makes programmatic changes immediate; direct manipulation remains direct. `destroy()` cancels animations and listeners. No native UIKit or haptic guarantee.

Rebuild: `python3 build.py`. Run browser tests from the repository root after installing Playwright: `node examples/controls/test.cjs`. Set `CHROMIUM_PATH` for a system browser.
