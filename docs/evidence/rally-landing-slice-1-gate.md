# rally-landing — slice 1 (themed landing / code gate) — done-proof
Run cited: docs/evidence/rally-landing-slice-runs.txt (iphone-webkit, test/rally.spec.mjs + test/rally-landing.spec.mjs: 14 passed) · unit: node --test test/rally.test.mjs — pass 10, fail 0.
- Gate at 360/390/768 with + without hero.webp: rally-landing-slice-1-gate-{360,390,768}[-art].png — no horizontal scroll, no target < 44 px, one input (#code) + #go unchanged, sign-in still works (spec "the Twelve Days gate…").
- hero.webp missing/broken: no <img> is ever drawn (probe-then-draw); drawn art carries the page.
- First paint: fonts + hero held open forever → h1 + #code visible < 1 s (spec "the title paints at once").
- Motion: only transform/opacity in @keyframes; paused on a hidden tab; none under reduced motion (rally-landing-slice-1-gate-reduced-motion.png).
- Weight: rally.html +19525 bytes (inline SVG + CSS + JS), far under the 600 KB cap; one extra Google Font family on the existing non-blocking sheet.
- Existing rally specs unchanged and green (test/rally.spec.mjs not edited).
