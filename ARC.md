## 2026-12-21 — Rally landing page + title header (2026 Gubb Family Christmas Rally)

Work order — Rally landing page + title header ("2026 Gubb Family Christmas Rally")

Repo: schnubsy/press
HOME: github:schnubsy/press
DEPLOYS: none (page-only; GitHub Pages serves main after Mark's merge)
ACTIONS: none
LANE: Standard (Mark's launch tap 2026-12-21 ~14:00 CT; the rally starts 17:00 — return as soon as the PR is green)
BRANCH: arc/rally-landing
PUBLISH TARGETS: none (rally.html lives in press itself — the merge is the publish)
DATA: none
/goal close-out manifest all DONE/N/A/STAGED, gauntlet + sentry green, verify evidence committed

STANDING RULES (verbatim in every order)
(1) Batch every question up front, then run every slice back-to-back. Return only at arc-complete or a real blocker.
(2) Branch arc/<slug>. `git add` by name only; never `rm -rf` (CLAUDE.md → "Project rules").
(3) PER SLICE: extend the tests → build/lint clean → SCOPED checks only (testing.md → "Test budget") → done-proof
    citing that run in docs/evidence/<arc>-slice-<N>-<name>.<ext> → commit `feat: slice <N> — <summary>` → tick the slice
    `Status: done <sha>` in ARC.md and commit (tick + commit only — handoff.md STEP 4).
(4) ARC-COMPLETE CLOSE — ONE full test run per arc: FULL CLOSE FIRST, so it ships in the PR: /council:handoff
    (handoff.md) → push → the D1 review round(s) on that code head ("Merge policy (D1)"; a fix re-runs ONLY its specs)
    → the gates ONCE, on the final code head (gauntlet + sentry at the lane's stages) → the proof + verdict commit
    (proof-exempt files only) → push → PR → STOP with the PR open. Post-merge steps belong to the chat at verify.
    A RED gate, or a 🔴 that cannot be fixed in-arc: stop at the last green slice, push, open the PR as DRAFT, report.
(5) Publishing and deploying are part of the close, strictly after the merge; a Builder STAGES them (it stops before
    the merge). Every release names its rollback path before it ships (snag.md → "Rollback").
(6) Never claim "deployed" / "published" / "live" from an exit code, a success line or a version number — ship proof.

HARD LIMITS (the game is tonight): touch ONLY the gate/landing screen and the title header of rally.html (markup, CSS,
inline SVG, image slots). No change to data calls, codes, uploads/outbox, scoring, polling, judge view logic, mission
cards or element ids. Performance: first paint of the gate < 1 s on a phone; total added weight < 600 KB excluding the two
optional images; animations GPU-cheap (transform/opacity only), paused under prefers-reduced-motion and when the tab is
hidden. PUBLIC repo: no codes, mission text or real-person photos.

=== SLICE 1 — Themed landing (the code gate) ===
Status: done 632b600
Mark: "a more graphical, elaborate themed landing page and title section… colourful, graphical, themed to the 12 Days of
Christmas, densely populated with graphics and references to the themes and teenagers having fun in the rally…
sparkle glows in the background… a professional, fun entertainment website." Title: "2026 Gubb Family Christmas Rally".
- Full-screen landing behind the code field: deep festive night background with layered SPARKLE GLOWS (soft radial
  bokeh + twinkling 4-point stars, CSS/SVG, ~40 elements max, staggered twinkle), a hero image slot
  `assets/rally/hero.webp` (portrait, object-fit cover, fades in when loaded; if missing or it errors, the drawn
  artwork below carries the page alone — never a broken image).
- Densely illustrated DRAWN fallback/overlay (inline SVG, original art, no characters or brands): the twelve gifts as
  small icons ringing the title (partridge in a pear tree, two turtle doves, three French hens, four calling birds,
  five gold rings, six geese, seven swans, eight milk pails, nine dancers, ten leaping lords, eleven pipes, twelve
  drums), plus rally motifs (map pins, a phone camera, a stopwatch, a car, footprints, a trophy, confetti). Colourful:
  reds, greens, golds, ice blue on the night sky.
- Title lock-up: "2026 Gubb Family Christmas Rally" in a festive display face (Google Font, non-blocking, with a
  fallback), a sub-line "The Twelve Days Rally · 5 to 8 pm", gold glow. Code field + Start button stay exactly as they
  work today (same ids), on a frosted panel, ≥44 px targets, readable contrast.
Done-criteria: gate screenshots at 360/390/768 px (with and without hero.webp), no horizontal scroll, Lighthouse-style
check that LCP text paints without waiting for fonts/images, reduced-motion screenshot, existing gate tests unchanged and
green.

=== SLICE 2 — Title header on the team and judge screens ===
Status: done 6444e89
- A compact illustrated header band at the top of the team home and judge overview: image slot
  `assets/rally/title.webp` (wide banner, cover, ~120–160 px tall on a phone) with the same sparkle layer and the title;
  drawn fallback when the image is missing. Must not push the score/zone cards below the fold on a 390×844 phone by more
  than 160 px; on zone pages and while typing it collapses to the current slim bar.
Done-criteria: screenshots team home + judge overview at 390 px with and without title.webp; ui-audit clean; all existing
rally specs green.

IMAGES: Mark is generating `hero.webp` (portrait ~1080×1920) and `title.webp` (wide ~1920×820) on his Mac with the
Council render tool and pushing them to branch `rally-art` under `assets/rally/`. Do not wait for them. Build with the
slots + fallbacks; the chat merges the images in at verify.

RETURN POINTS: arc-complete, or genuinely blocked.
Verify (chat): bring in assets/rally/*.webp from branch rally-art, real-phone-size screenshots of gate + headers with the
real codes, live smoke unchanged, then the merge button.
Rollback: revert the merge commit (previous live rally.html = blob dd46440).
