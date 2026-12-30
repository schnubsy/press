## 2026-12-30 — bookshelf

Work order — bookshelf: Barb's Bookshelf, a visual page for the annual book lists

Repo: schnubsy/press
HOME: github:schnubsy/press
LANE: Full (extras: db, auth, tenant)
BRANCH: arc/bookshelf
PUBLISH TARGETS: none (press-native page — the merge publishes it; the council registry + catalog rows are STAGED patches)
DATA: none (no teach / score / tune path)
SLICES: 4 · SINGLE-SLICE JUSTIFICATION: none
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
    (proof-exempt files only) → push → PR → STOP with the PR open. A red gauntlet ⇒ fix + its specs + a new reviewer
    round + the gauntlet again (each full run counted in `test time:`); no round left (`--next-round` exit 1) ⇒ DRAFT
    PR, STOP for Mark. Post-merge steps belong to whoever runs after the merge (the chat at
    verify): reconcile (origin/main == the merge SHA) → any STAGED publish / deploy / cross-repo write (dispatch.md → "Cross-repo writes"; verify.md §3a) with SHIP PROOF
    (control-files.md → "Verify the artifact"). A publish before the merge is a RED close.
    Report: commits · PR + reviewed head · evidence · ship proof · `test time:` · `parallel: <which ran together>`
    (slices / reviews run as parallel sub-agents, or `none — <why>`) · the CLOSE-OUT MANIFEST · the sync
    canary (council only — handoff.md → "Canary") — posted as the PR's FINAL COMMENT and returned to the dispatcher;
    its last line is `Chat: run verify`.
    A RED gate, or a 🔴 that cannot be fixed in-arc: stop at the last green slice, push, open the PR as DRAFT, report.
(5) Publishing and deploying are part of the close, strictly after the merge; a Builder STAGES them (it stops before
    the merge). Every release names its rollback path before it ships (snag.md → "Rollback").
(6) Never claim "deployed" / "published" / "live" from an exit code, a success line or a version number — ship proof.

ORIENT FIRST
Read CLAUDE.md, HANDOFF.md, ARC.md, docs/spec.md → Tenants; + one Explore sub-agent over lessons + history (Full lane).

CONTEXT (decided by Mark in the chat, 2026-12-30)
- The page is for his wife Barb: browse the annual best-book lists, say what she wants, see where each book stands at the library.
- Design = "Lamplight" with Magazine's marks. THE APPROVED DESIGN IS `docs/specs/bookshelf/design.dc.html` (committed on this branch):
  a design-canvas component. Port its markup, CSS, copy and behaviour to a plain single-file page; do not redesign.
  `sc-for` / `sc-if` / `{{ }}` / `DCLogic` / the Tune levers belong to the canvas and do not ship (use the lever defaults, dark).
- Mark confirmed twice: Want / Not for me / Read sit under EVERY book on the main page (underlined words, solid fill when chosen);
  tapping a cover opens the detail pop-up exactly as in the design.
- Goodreads books show Winner / Finalist / Opening round, never a number.
- Main devices: iPhone and laptop. Family Wing sign-in (emailed code).
- Barb alone sets marks. Mark sees them read-only.
- Library status is refreshed only when Mark runs an update with Claude in chat. The page never talks to Libby.
- Book data = `bookshelf-assets/books.json` (committed on this branch; 189 books, 2025 + 2026; public list facts + original blurbs).
  Cover URL = coverBase + book.cover + coverSuffix (all 189 loaded 2026-12-30, no referrer).

=== SLICE 1 — database (db, auth) ===
Status: done dac3e64
Files in play: db/20261230_bookshelf.sql (new), db/20261230_bookshelf_rollback.sql (new), test/bookshelf-sql.test.mjs (new)
Implementation, all in one idempotent migration, modelled on db/20261021_catalog_access.sql:
 a. press_access_apps row ('bookshelf.html', "Barb's Bookshelf", gated true).
 b. Access is restricted (library activity is personal): the one active admin on; every other person on record gets an
    active=false grant row (`on conflict do nothing`); an insert trigger keeps people added later off. Abort unless exactly 1 active
    admin. No address or person is named in the file: the chat switches Barb on after the apply.
 c. table press_bookshelf_marks: book_id text primary key · mark text null check (mark in ('want','no','read')) ·
    updated_by text · updated_at timestamptz · applied_mark text null (same check) · applied_at timestamptz null.
    A cleared mark is mark = null (the row stays), so clearing is a change the update run can see.
 d. table press_bookshelf_library: book_id text primary key · state text check (state in ('hold','available','loan','none')) ·
    pos int · wait text · library text · due date · checked_at timestamptz not null default now().
 e. RLS on both. Select: authenticated with press_access_has('bookshelf.html'). Marks insert + update: the same AND the caller is not
    an admin (a security definer helper, search_path '', execute revoked from public and anon). A client can never write applied_mark
    or applied_at (column-level grants), and updated_by / updated_at are set by a trigger from the JWT, never trusted from the client.
    No delete for authenticated. The library table has no client write at all.
 f. Grants in the same file: authenticated only what (e) needs; service_role select, insert, update, delete; anon nothing.
Done-criteria: SQL tests on the file (RLS on, no anon grant, no address in the file, column grants, trigger); the file parses and runs
twice cleanly on a local Postgres when one is available, else say so; the header carries the read-back queries. The live apply is STAGED:
docs/evidence/bookshelf-staged-deploy.md, applied by the chat with the Supabase connector BEFORE the merge publishes the page
(the access row must exist before the gate ships).

=== SLICE 2 — the page ===
Status: done 57cedc4
Files in play: bookshelf.html (new), bookshelf-assets/ (fonts), docs/specs/bookshelf/design.dc.html (read only)
Implementation:
 - Single file, no framework. Inline src/family-gate.js byte-for-byte; boot after FamilyGate.require('bookshelf.html'). Nothing about
   marks or library status is in the repo or rendered before the gate resolves.
 - Fonts: self-host Lora (400, 500, 400 italic) and Atkinson Hyperlegible (400, 700), latin woff2, from npm @fontsource, with OFL files
   in bookshelf-assets/fonts/. font-display swap. No Google Fonts request.
 - Covers: lazy, fixed 192/294 box, referrerpolicy no-referrer, decoding async; on error show a plain card with title and author.
 - Behaviour as the design: the sentence filter (kind, year, list, status), counts per choice, Hide read, Hide not for me, "library news
   first" order with no list chosen, each list's own order and numbers when one is chosen, groups by genre and year, the lamp shortcut,
   "changes for Mark" panel with undo, keyboard keys, focus return, reduced motion, a marked book lingers until the next filter.
 - A "change" = mark differs from applied_mark (null = none). Marks save at once: optimistic, upsert to press_bookshelf_marks, then
   re-read on focus so phone and laptop agree. A failed save reverts that book and says so in plain words with Try again; no silent loss.
   Offline: say so, never pretend it saved.
 - When FamilyGate's person is the admin (the write is refused / a small RPC says so) the marks are shown but not tappable, with one
   line: "Barb's choices. Only she can change them."
 - 2025 books have no library row: Want says "Saved. Mark will see this at his next update."
 - "Read" on a held book says the hold ends at Mark's next update (as the design).
 - One quiet line by the count: "Library checked Dec 29" from max(checked_at); nothing when there are no library rows.
 - Remember the last filters per device (localStorage in try/catch).
 - Escape all text; no innerHTML from the database without escaping. Targets at least 44 px. Text contrast AA in dark.
 - iPhone: safe-area padding; the pop-up is a bottom sheet and the page behind does not scroll.
Done-criteria: Playwright specs on iphone-webkit + desktop with a mocked gate and REST: each filter, NYT order 1 to 5, Goodreads words,
mark / change / undo / clear, failed save reverts, admin read-only, sheet open and close, empty state, cover fallback, 189 books render,
no request to any host except the page's own, Supabase and the cover host. Screenshots at 390 and 1280 beside the design in evidence.

=== SLICE 3 — on the Marquee ===
Status: done 921d5aa
Files in play: pages.json, spaces.json (family), tenants.json (repo null), index.html (LABELS + ICONS), test/card-labels.spec.mjs and the
fixtures that list family pages, docs/spec.md → Tenants (one short entry)
Implementation: title "Barb's Bookshelf", kicker "Best books of the year", icon key 'book-open' (Feather glyph, new in ICONS).
Done-criteria: tenants-check T1, T3, T7, T9, T10 pass for the page; card and wing specs green; T8 passes with the staged council row applied to a
sibling clone.

=== SLICE 4 — the update runbook and staged council rows ===
Status: done 107c356
Files in play: docs/runbooks/bookshelf-update.md (new), docs/evidence/bookshelf-staged-council.patch (new)
Implementation:
 - The runbook a chat follows when Mark says "update Barb's bookshelf": (1) read marks where mark is distinct from applied_mark;
   (2) turn them into hold changes: want + no hold = place · no or read + hold = release · want on a full card set = queue, using slots freed
   by releases first · 2025 books: no library action for now, report only; (3) show Mark the list and get ONE yes before touching Libby; (4) act in Libby,
   Kindle ebooks only, fastest library of the cards available, no duplicate holds; (5) read back positions, waits, due dates;
   (6) upsert press_bookshelf_library; (7) set applied_mark + applied_at only for the marks really carried out; (8) report.
   Card numbers and Libby links are never written to the repo, the page or the tables.
 - Also: adding a year = append to books.json, checked against the note, shipped as a Quick page publish.
 - Staged council patch: snag-registry row {id "bookshelf", kind "web", repo "schnubsy/press", page "bookshelf.html", tier "family"} in the
   registry's own shape, the ecosystem-catalog entry, and a one-line MANUAL note; version bump per council rules.
Done-criteria: `git apply --check` on a fresh council clone; the runbook's SQL is copy-ready.

ROLLBACK: revert the merge (removes page + card); the rollback SQL sets the app row's grants off and drops nothing without Mark's go.

RETURN POINTS: arc-complete, or genuinely blocked.
