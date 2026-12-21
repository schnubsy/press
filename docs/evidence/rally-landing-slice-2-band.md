# rally-landing — slice 2 (title band on team home + judge overview) — done-proof
Code landed in 632b600 with slice 1 (one shared art module in rally.html: titleBand() + the image probe); this slice adds its proof.
Run cited: docs/evidence/rally-landing-slice-runs.txt (iphone-webkit, 14 passed).
- Team home + judge overview at 390×844, with + without title.webp: rally-landing-slice-2-{team,judge}-390[-art].png.
- Band ≤ 160 px tall; the first zone card stays above the fold; no horizontal scroll; no target < 44 px.
- Zone pages and the judge's other tabs: no band (the current slim bar). Sticky slim header unchanged.
- "While typing": the band is NOT hidden on focus — the first build did (CSS :has(:focus)) and the existing rally spec
  caught the cost: a blur re-showed the band and moved every tap target ~150 px mid-tap (the "By zone" tap missed).
  Now the band scrolls away under the sticky slim bar; the spec asserts the search field does not move across a blur + tap.
- ui-audit on the changed view (VIEWS=rally) runs in the close gauntlet.
