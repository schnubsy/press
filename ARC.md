## 2026-12-19 — Rally plan page: the simplified game plan

Work order — Rally plan page: the simplified game plan on the marquee

Repo: schnubsy/press
HOME: github:schnubsy/press
DEPLOYS: none (page-only; GitHub Pages serves main after Mark's merge)
ACTIONS: none (no workflow touched)
LANE: Standard (Mark's launch tap 2026-12-19)
BRANCH: arc/rally-plan
PUBLISH TARGETS: none (the page lives in press itself — the merge is the publish; the chat takes ship proof at verify)
DATA: none for the Builder (the chat already wrote the content rows; the Builder reads them and writes only to-do tick rows at runtime)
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
Read CLAUDE.md, HANDOFF.md, ARC.md, docs/spec.md (Tenants + page contract), and how rally.html was added
(docs/history, pages.json, index.html LABELS/ICONS, tenants.json, test/ui-audit.config.mjs rallyRows).
Mark authorised a NEW source page `rally-plan.html` plus its marquee registration (pages.json, index.html LABELS +
ICONS, tenants.json, docs) for this arc. rally.html itself is NOT changed.

PRIVACY (hard): this repo is PUBLIC. The page is a SHELL: no plan text, mission text, game codes, sync ids, names of
real teams or Supabase rows in any commit, fixture, screenshot or PR text. All content loads at runtime from
Supabase behind the judges' code. Fixtures use obviously fake placeholder text and a fake code (e.g. TEST-99).

WHAT MARK WANTS: Mark and Barb (the two judges/hosts) check and confirm the rally plan fast on their phones, light
touch. Readable, simple, quick navigation — a top tab bar to jump to any section. Not a control panel.

DATA (already written by the chat; read-only to the page except to-do ticks)
Same Supabase project, REST and publishable key as rally.html; table press_tasks, page='rally'; RLS: a request sees
only rows whose sync_id equals its x-plan-id header. Code format is rally.html's judge code: GAME-PIN, judge sync
id `rally:<G>:j:<PIN>`, game rows `rally:<G>` (copy rally.html's code parsing; accept a judge code only — a team code
or unknown code shows "That code doesn't open the plan").
- `<G>.cfg` (sync rally:<G>): extras.days {"1".."12": gift name}, extras.zones {HL,SS,MALL,WW,ANY: name}, title, start, end.
- `<G>.m.<key>` (sync rally:<G>): title, category=Day ("1"–"12" or "S"), week=zone code, position; extras num, text,
  proof + one scoring shape: pts · each+max(+bonus) · judged · hidden · info; flags locked, window.
- `<G>.j.calls` (sync judge): extras {missionKey: text} — the text of held-back (locked) missions.
- `<G>.j.plan` (sync judge): extras =
  { v, title, date, story, glance:[str], tonight:[{t, what, us?:bool, call?:bool}], calls:str,
    route:{zones:[{name, has, check}], parking, bounds},
    stations:[{name, day, where, open, game, score, snack, also}], stationNotes:[str],
    scoring:[str], rules:[str], roles:str, judgeNotes:{riddles, spares},
    todo:[{id, when, text}], done:{} }   — render every field as TEXT (textContent/escape), never markup.
- To-do ticks (the only writes): one row per item, `<G>.j.todo.<id>` (sync judge), status 'done' or 'none',
  title = the id; upsert with on_conflict=page,item_id and Prefer resolution=merge-duplicates (as rally.html does).
  One row per tick so Mark and Barb never overwrite each other. Optimistic UI; a failed write reverts the tick and
  shows a small "Couldn't save — tap again".

=== SLICE 1 — rally-plan.html: gate + tabs + read-only sections ===
Status: done 0c78c36
- One self-contained file, no build step, same look as rally.html's "Midnight Programme" (velvet #0D1230, deep
  #161C40, ivory #F5EFE3, mist #A9AEC8, rule #333A70, champagne #E8D3A2; Bodoni Moda display ≥18px + Work Sans body;
  fonts non-blocking: preload/print-swap or equivalent so text paints immediately with fallbacks).
- Code gate like rally.html (remember the code on the device the same way rally.html does; a small "Lock" link clears it;
  the code never appears in the URL).
- Sticky top tab bar, horizontally scrollable chips, ≥44px targets, current tab highlighted, hash per tab
  (#tonight #missions #route #stations #scoring #rules #todo); default #tonight. Each tab is its own short view, not
  one long scroll, so a tap = an answer.
- Tonight: title, date, the story line (italic), glance bullets, then the timeline (time in champagne tabular figures;
  `us` rows marked "Us", `call` rows marked "Call"); the calls note; a "Now" marker on the current row when today is
  the game date (cfg start/end), else none.
- Missions: grouped by Day ("Day 1 · A Partridge in a Pear Tree" from cfg.days; "S" = "Stocking fillers"), sorted by
  position; each row: num, title, zone name, points (pts → "15"; each+max+bonus → "10 each, up to 3 (+25 all)";
  judged → "up to 60, judged"; hidden → "hidden, up to 40"; info → "—"), proof, window if any; locked missions show
  the j.calls text with a "Held back" tag. Zone filter chips (All + each zone) and a count. Totals line: missions and
  max points on offer (computed). Then judge notes: riddle answers and spares.
- Route: zone cards (name, what's there, "Check Sunday"), parking, bounds.
- Stations: two cards (day, where, open, game, score, snack, also), then station notes.
- Scoring: the scoring lines. Rules: the rules, then roles.
- Done-criteria: renders from a fixture with placeholder text at 360/390/768/1280 with no horizontal scroll; every
  tab reachable by tap and by hash; no console errors; wrong code and team code rejected; offline/error shows
  "Can't reach the plan — check signal" with Retry.

=== SLICE 2 — To-do ticks + marquee registration ===
Status: done 0ae50bc
- To-do tab: grouped by `when` in order (Saturday, Sunday night, Monday), checkbox rows (≥48px), progress "n of N";
  tick state from `<G>.j.todo.*` rows; writes as above; refetch on tab focus/visibilitychange so Barb's ticks appear.
- Register the page on the marquee as a public-tier, press-native page exactly as rally.html is (pages.json title
  "Rally plan", index.html LABELS kicker/title/icon + ICONS glyph, tenants.json entry; tenants-check green), and its
  favicon per docs/favicons.md (champagne on velvet, distinct glyph from rally.html). Add rally-plan to the ui-audit
  views with a placeholder fixture (tabs: tonight, missions, todo at least).
- Done-criteria: tick → row upsert seen in a mocked network log; a write failure reverts; tenants-check T9/T11 green;
  marquee card renders.

RETURN POINTS: arc-complete, or genuinely blocked.
Verify (chat): open the branch locally with the real judges' code, check each tab against the live content, tick and
untick one to-do on the sandbox game, screenshots for Mark, then the merge button; after merge, ship proof (blob
hash == live, live 200, card on the marquee).
Rollback: revert the merge commit (a new page — nothing existing changes).
