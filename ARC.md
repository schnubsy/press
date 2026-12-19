## 2026-12-19 — Rally rebrand: The Midnight Programme

Work order — Rally rebrand: The Midnight Programme (look only)

Repo: schnubsy/press
HOME: github:schnubsy/press
DEPLOYS: none (page-only; GitHub Pages serves main after Mark's merge)
ACTIONS: none (no workflow touched)
LANE: Standard (Mark's launch tap 2026-12-19)
BRANCH: arc/rally-midnight
PUBLISH TARGETS: none (rally.html lives in press itself — the merge is the publish; the chat takes ship proof at verify)
DATA: none (no press_tasks rows, missions, codes or config touched)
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

ORIENT FIRST
Read CLAUDE.md, HANDOFF.md, ARC.md, docs/spec.md; lessons and history lines for rally.html only.
Mark authorised this edit of the source page rally.html (CLAUDE.md "Do NOT modify source pages" is lifted for this file only, this arc).

PRIVACY (hard): this repo is PUBLIC. No game codes, sync ids, real mission text, team rosters or Supabase rows go into
any commit, evidence file, screenshot or PR text. Screens behind a code are NOT screenshotted by the Builder — the
chat runs the private smoke test (rally-smoke.py, sandbox game) and screenshots at verify.

=== SLICE 1 — Midnight Programme reskin of rally.html ===
Status: done d7096c5
Scope: visual only. Every flow, element id, data call, poll, offline queue, scoring and judge action stays byte-for-byte
in behaviour. Allowed JS: display-only formatting (e.g. "Day the Fourth" chapter headings from the existing Day number;
Day "S" keeps its current label). No new requests, storage keys or ids.
Files in play: rally.html only (+ docs/evidence, docs/history, ARC.md, HANDOFF.md).
Implementation (exact values):
- Tokens (:root): --bg #0D1230 (velvet) · --surface #161C40 (deep) · --raise #1D2450 · --ink #F5EFE3 (ivory) ·
  --muted #A9AEC8 (mist) · --line #333A70 (rule) · --gold #E8D3A2 (champagne accent) · --ink-on-gold #0D1230 ·
  keep --red / --green semantic but retune for the navy: red #E98A80, green #8FD6AE (each ≥4.5:1 on #0D1230).
- Type: display "Bodoni Moda" (Google Fonts, opsz 6..96, 500/600 + italic 400) with Georgia fallback; body "Work Sans"
  400/500/600 with the current system stack as fallback. Didone only at ≥18px; everything smaller is Work Sans.
  One Google Fonts <link> with display=swap; the page must still work if fonts fail.
- Code-entry screen: candlelit bokeh hero (pure CSS radial-gradients of champagne/ivory dots on a #2A2F63→#0D1230
  ellipse, ~300–360px tall, fading to --bg), title "The Twelve Days" with "Days" in italic champagne, a 44×3px
  champagne ribbon rule as the only ornament, underline-style code field (2px champagne bottom border, ≥56px tall),
  full-width champagne button (radius 2px, ≥54px).
- Team view: sticky header on --bg — team name in Bodoni 28px, time left in champagne tabular figures, points and
  "n of N claimed", 3px champagne progress ribbon on #262C5A.
- Days as chapters: "Day the <em>Fourth</em>" in Bodoni ~30px, zone underneath in italic mist.
- Missions as museum wall labels, not boxed cards: no card background; 3px left rule in --line (champagne when
  claimed/ok), "No. 11" italic champagne kicker, Bodoni 20px title, Work Sans body, points/meta in mist; claimed state
  as italic champagne line with time. Buttons: primary champagne fill, secondary 1.5px #3A4180 outline, radius 2px,
  ≥48px tall; counters keep their steppers at ≥52px.
- Judge view: "The Judges' Table" title treatment; audit rows with 56px thumb, ✓/✕ 48px square toggles (active =
  champagne fill); sealed-scores panel on --surface with a champagne wax-seal disc; reveal rows with italic Roman
  numerals in champagne.
- Favicon: keep exactly one rel="icon"; recolour the existing flag glyph to champagne on #0D1230 (update its
  docs/favicons.md row). Title and page-title unchanged.
- All tap targets ≥44px; text contrast ≥4.5:1 (ivory on velvet ~16:1, champagne ~12:1, mist ~8:1); respect
  prefers-reduced-motion; no horizontal scroll at 360px.
Done-criteria:
- `git diff` of rally.html touches CSS, static markup classes/text and display-only formatting; a reviewer can confirm
  no change to fetch/Supabase calls, item_id/sync_id handling, scoring, polling or the offline queue.
- Gate screen screenshot at 390px (no code typed) in docs/evidence/rally-midnight-slice-1-gate.png.
- A contrast table (computed) in docs/evidence/rally-midnight-slice-1-contrast.md.
- grep -c 'rel="icon"' rally.html == 1.

RETURN POINTS: arc-complete, or genuinely blocked.
Verify (chat): run the private rally-smoke.py against a local serve of the branch with the sandbox game, screenshot
gate/team/judge/reveal for Mark, then the merge button; after merge, ship proof (blob hash == live, live 200).
Rollback: previous live blob 8514374 (commit 5740509).
