## 2026-12-20 — Rally v2: zones-first app, photo/video answers, judges' control room, print sheets

Work order — Rally v2: zones-first team app with photo/video answers, judges' control room, plan + printable team sheets

Repo: schnubsy/press
HOME: github:schnubsy/press
DEPLOYS: none (page-only; GitHub Pages serves main after Mark's merge)
ACTIONS: none (no workflow touched)
LANE: Standard (Mark's launch tap 2026-12-20 22:40 CT; he wants it verified and mergeable when he wakes)
BRANCH: arc/rally-v2
PUBLISH TARGETS: none (rally.html + rally-plan.html live in press itself — the merge is the publish; the chat takes ship proof at verify)
DATA: none for the Builder — the chat already created the new game rows, the Storage bucket and its policies tonight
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
Read CLAUDE.md, HANDOFF.md, ARC.md, docs/spec.md, the rally history files, rally.html and rally-plan.html in full, and
the rally fixtures in test/ui-audit.config.mjs + test/rally*.spec.mjs. Mark authorised rewriting rally.html and
rally-plan.html (and their tests, fixtures, docs) for this arc.

PRIORITIES (Mark's words, in order): stability and performance, then ease of use — "simple and easy, no thinking about
the app". Two teams, one phone each, outdoors at night with patchy signal. Privacy/security are a minimal concern.
The fallback on the night is photos in the phone's camera roll and paper mission sheets, so the app must never lose
work it has accepted and must never block a team: any failure shows a short plain message and a Retry.

PRIVACY (hard, still): the repo is PUBLIC. No codes, team-specific sync ids, mission text, plan text or real
Supabase rows in any commit, fixture, screenshot or PR text. Fixtures: obviously fake placeholder text and fake codes.

=== DATA CONTRACT (already in Supabase; the pages adapt to it) ===
Table press_tasks, page='rally', same REST + publishable key as today. RLS: a request sees/writes only rows whose
sync_id equals its x-plan-id header. Upserts: on_conflict=page,item_id, Prefer resolution=merge-duplicates.
- CODES: any lowercase word+digits (trim, lowercase what's typed). Resolve by trying, in parallel:
  header `rally:t:<code>` → row `<G>.t.<code>.meta` (role team), and `rally:j:<code>` → row `<G>.j.meta` (role judge);
  query by `item_id=like.*.meta` within that header. meta.extras = {role, game (the game sync id), G (item prefix),
  name}; judge meta also has teams:[{code,name,sync}]. Neither found → "That code isn't right — check with Mark".
  Remember the code on the device (as today); "Lock" clears it. No start-time lock at all: missions are visible
  as soon as a code is entered (cfg.open is true; remove the countdown/closed state entirely).
- GAME rows (header = meta.game):
  `<G>.cfg` extras: title, start, end, days{"1".."12": name}, zones:[{code,name,note,parking,bonus?}] (ORDER = array
  order), rules[], fullCarol, latePerMin, flairCap, media:{bucket,prefix}, reveal?.
  `<G>.m.<key>` (key = num with . → _): title, category = Day ("1"–"12", "S", or null), week = zone code, position;
  extras: num, text, proof, answer ('photo'|'video'|'text'|'any', default 'any'), one scoring shape —
  pts | each+max(+bonus) | judged (max; plus base = points on upload, default 5) | hidden (max) | info;
  flags: locked (held back until a judge releases it), window, draft (ignore in UI).
- TEAM rows (header = rally:t:<code>; judges use the team's sync from j.meta.teams to read AND write them):
  `<G>.t.<code>.meta` (above).
  `<G>.t.<code>.a.<key>` — the team's answer for a mission: status 'done'|'none'; extras {text, items:[{id, kind
  'photo'|'video', path, thumb?, w?, h?, bytes, at}], n?, updated}. Written by the team app.
  `<G>.t.<code>.s.<key>` — the judges' score for that mission: extras {pts (number, overrides the automatic
  value), ok (true|false|null), note}. Written ONLY by the judges' view; teams read it.
  `<G>.t.<code>.x` — judges' team-level extras: {joker (mission key), flair, late}. Judges write, team reads.
- JUDGE rows (header = rally:j:<code>): `<G>.j.meta`, `<G>.j.calls` ({key: text of held-back missions}),
  `<G>.j.plan` (plan content, as today), `<G>.j.todo.<id>` (plan to-do ticks, as today).
  Releasing a held-back call = judges write that call text into the mission row's extras.text and clear locked
  (game header). Reveal = cfg.reveal true/false (game header).
- MEDIA: Supabase Storage, public bucket cfg.media.bucket; anon may insert/select/update/delete under
  `<cfg.media.prefix>/…` only; 50 MB per file. Path: `<prefix>/<teamcode>/<key>/<id>.<ext>` (+ `…-t.jpg` thumbnail).
  Public URL: <supabase>/storage/v1/object/public/<bucket>/<path>. Upload with POST (x-upsert true), delete with DELETE.

SCORING (shown live to teams and judges; one pure function, unit-tested)
- Automatic per mission from the answer: pts → pts when done; each+max(+bonus) → min(n,max)×each (+bonus at max),
  where n = number of media items (or the n stepper for non-media counts); judged → base on upload (judges then set
  the final); hidden → 0 until judges score; info → 0.
- A judges' score row (.s.<key>.pts) REPLACES the automatic value; ok=false scores minus the automatic value (as
  today's "rejected claim"). Then + joker (doubles one mission) + flair (capped) + Full Carol (positive score in all
  twelve Days, only if any mission has a Day) − late × latePerMin. Team view shows its own running total; judges
  see both.

=== SLICE 1 — Team app (rally.html) ===
Status: done 4443c18
- Gate: one field, the code, big "Start" button. Midnight Programme look kept (current tokens + fonts, non-blocking).
- Home: team name + RUNNING SCORE (big) + "n of N done"; a zone list as big tap cards in cfg.zones order, each
  showing name, note, parking, "done x / y" and its points so far; plus two small toggles "By zone | By day" and a
  search field at the top.
- Zone page: back button, zone header (name, parking, note), then that zone's missions as clearly separated CARDS
  (own surface, margin between cards), sorted by position: num, title, Day label if any, points rule, text, proof,
  window, then the ANSWER AREA on the card itself:
  • "Add photo" / "Add video" big buttons (whichever answer allows; 'any' shows both) using <input type=file
    accept=image/* or video/*> WITHOUT the capture attribute (so camera OR library works on iOS and Android);
  • a text box ("Type your answer") that saves on blur and after 800 ms idle;
  • the item strip: thumbnails/video tiles; tap = full screen viewer; each has a ✕ remove (confirm inline, no
    dialogs); for each/max missions the count = items;
  • status line: "Saved ✓" / "Uploading 42%…" / "Waiting for signal — will retry" / judge note + judged points.
- By day: same cards grouped by Day. Search: typing filters ALL missions instantly by title/text/num (any zone).
- Held-back missions (locked) show "Held back — we'll text you" with no answer area until released.
- Everything editable: text, remove/replace media, any time.
- Upload pipeline (the stability core):
  • Photos: decode with createImageBitmap (imageOrientation from-image), downscale to max 2560 px long edge, JPEG
    q0.85 (≈0.8–1.5 MB, zoomable for judging) + a 480 px thumbnail; HEIC that the browser can't decode → upload
    the original file as is.
  • Videos: upload the original file (no transcoding — too slow/unreliable on phones); files > 50 MB are refused
    up front with "Too big to upload — it's still on your phone. Try a shorter clip (under ~30 s)". Show progress
    (XHR upload progress). A video tile shows a ▶ badge (no poster generation).
  • Every accepted file goes into a persistent outbox (IndexedDB: blob + metadata) BEFORE the first network try;
    the answer row is updated only after the upload succeeds; retries with backoff on failure and on 'online' /
    visibilitychange; survives page reload; outbox count shown in the header ("2 waiting to upload"). Never more
    than 2 uploads at once. If IndexedDB is unavailable, fall back to in-memory with a warning line.
  • Text/answer row writes: debounced upserts, queued offline the same way (small, localStorage is fine).
- Polling: refresh scores/calls every 20 s and on visibilitychange; never re-render a card the user is typing in.
- Performance: render only the current zone; lazy-load thumbnails (loading=lazy); no layout jump; first paint of
  the gate < 1 s on a phone; no third-party JS.
Done-criteria (fixtures + mocked network): add photo (resized, thumb), add video (progress, > 50 MB refused),
remove item, edit text, offline → outbox → reconnect → uploaded, reload mid-queue → still uploads, score total
matches the scoring function for each shape, search and by-day work, held-back hidden; no horizontal scroll at
360 px; ui-audit clean.

=== SLICE 2 — Judges' view (same page, judge code) ===
Status: done 4443c18
- Overview: both teams side by side — total, per-zone done counts, outbox-agnostic "last activity" time, and a
  newest-first feed of uploads (thumb, team, mission, time) — tap opens the review.
- Review by mission: pick zone (or search), each mission card shows BOTH teams' answers (text + media strips);
  full-screen viewer with pinch-zoom for photos and native controls for video; per team: ✓ / ✕ toggles, a points
  field (prefilled with the automatic value; editing writes .s.<key>.pts; clear = back to automatic), a note.
  Judged missions highlighted as "needs your score".
- Calls: list held-back missions with "Release" (writes text + unlocks); released show as such.
- Extras per team: Joker (pick mission), flair (number, capped), late minutes.
- Awards / Reveal: final totals with a per-team breakdown (automatic, judge overrides, joker, flair, Full Carol,
  late), a "Reveal to teams" switch (cfg.reveal) — when on, team home shows both teams' final totals and the
  winner; off hides it again.
- Done-criteria: override updates the team's running total on the team view after a poll; release shows the
  mission to teams; reveal toggles; works with two teams from j.meta.

=== SLICE 3 — Plan page (rally-plan.html) + printable team sheets ===
Status: done 1f3d5da
- Adopt the new code resolution (judge codes only, same as above).
- Missions tab: By zone (default, cfg.zones order, with parking) / By day toggle + search, cards as in the app.
- Route tab → "Zones": cfg.zones (name, note, parking), replacing plan.route.zones; keep plan.route.parking/bounds if
  present.
- Print: a "Print team sheet" button (+ "Print judge sheet"). Print CSS (@media print): white paper, black text,
  A4/Letter friendly, zone headings, each mission as a box with num, title, points, text, proof and two ruled
  write-in lines + a ☐ done box; held-back missions printed as "Held back — we'll text you"; team name blank line
  at the top; page breaks between zones where sensible. Judge sheet = same plus both teams' columns for points.
  Uses window.print() inside a click handler (works on iPhone Safari and desktop).
- Done-criteria: print preview screenshot (fixture) of the team sheet in evidence; tabs/ticks still work.

=== SLICE 4 — Clean-up ===
Status: done 3c6ed19
Remove all sandbox/demo paths and the old GAME-PIN code parsing from both pages, the countdown/closed states, and
dead CSS/JS. Update docs (spec Tenants line for rally pages, history file), ui-audit states for: gate, home, zone
page, judge overview, judge review, plan zones, plan print.

RETURN POINTS: arc-complete, or genuinely blocked.
Verify (chat): with the real codes on a local serve of the branch: both team flows (photo, video, text, remove),
judge override → team total, release, reveal, plan + print preview; then clear every test answer row and test file
from the real game and the bucket; screenshots for Mark; then the merge button; after merge, ship proof.
Rollback: revert the merge commit (previous live rally.html = blob 929e442; rally-plan.html = c009a23).
