# press — HANDOFF

## READ FIRST — handoff (2026-12-19 08:47 CT, chat christmas-rally)
### State
- NEW 2026-12-30 16:20 CT — PR #94 merged (93e446f): `bookshelf.html` (Barb's Bookshelf, Family Wing, restricted to Mark + the reader), live == main, database applied, first library fill done (58 rows). Update routine: `docs/runbooks/bookshelf-update.md`. Evidence: `docs/evidence/verify-2026-12-30.md`. Also merged since the entries below: PR #90, #91, #92 (2026-12-22).
- Last merge unchanged: PR #70 arc/rag-dots (2026-12-02). No PR open; ARC.md empty; origin carries `main` only (the two stale branches are gone — `git ls-remote`, 2026-12-19).
- NEW 2026-12-22 13:30 CT — PR #89 merged (1031c9f), live == main; both old rally links open the album. `rally_media_*` storage policies dropped (`db/20261222_rally_media_teardown.sql`). The `rally` bucket was deleted by Mark in the dashboard (13:30 CT, verified: 0 rally buckets, rows or policies). Rally: nothing open.
- NEW 2026-12-22 13:15 CT — RALLY CLOSED on Mark's go: deleted all rally data (342 XMAS + 42 PEAR `press_tasks` rows, 178 files in bucket `rally`); arc/rally-retire turns `rally.html` + `rally-plan.html` into redirect stubs to `rally-album.html` and removes their tests/art/registrations (restore from git `9f1f1aa` or Mark's private next-year kit). Supersedes the NEXT in the entry below.
- NEW 2026-12-22 12:00 CT — PR #86 merged (737adb7): `rally-album.html` + `rally-album/` = the static archive of the 2026 rally (102 media including the six texted FLASH/MYSTERY items added 12:20 CT, no DB, no codes, noindex), live == main. Mark holds an offline copy + originals + raw data on his Mac (Pictures/Christmas Rally 2026). NEXT, on Mark's go only: delete the XMAS rows + bucket `xmas26/` (and decide on retiring rally.html / rally-plan.html, which need that data). Nothing deleted yet.
- NEW 2026-12-22 10:45 CT — PR #84 (compact Review filters, Overview Zone/Done/Pts table) + PR #85 (judges' tabs on one swipeable line) merged, live == main. Reveal banner now correct (784/702/690, re-saved by Mark). NEXT, awaiting Mark's go: archive the rally (offline copy + private hosted copy), then clear XMAS rows + bucket `xmas26/`; nothing deleted yet.
- NEW 2026-12-22 06:50 CT — PR #82 + #83 merged, live == main (Mark's direct asks): 'done' = judge-accepted (✓, or pts>0 and not ✕), or submitted and not yet judged; judges' Review gets 'Not judged yet (N)' + team filter; ✕ shows 0 in the box, ✓ restores; Overview shows points per zone + accepted/total. Note: the reveal banner (cfg.results) still holds the totals saved by Mark's stale phone (729/702/665); correct totals 784/702/690 — Mark to re-toggle Reveal on a fresh load.
- NEW 2026-12-21 21:30 CT — PR #81 merged (713c9ed): judge ✕ now scores 0, never minus (Mark, during awards); live == main. Data: Kayley X1 set ✓ 10 (third place) on Mark's word. Final totals: Brandon 784, Kayley 702, Kai 635. No other judge marks changed.
- NEW 2026-12-21 16:25 CT — PR #80 merged (8ba7826): fixes the done-card squash PR #79 caused (.done class leak → .donec; spec guards it) and drops the uploads-waiting Lock prompt. Live blob 59d39a8 == main, 200. LIVE end-to-end on real data (team brandon2008 + judges): photo +5 and text +15 auto-scored; judge override and 2 late minutes moved team total and judges overview/awards identically (69 = 69 = 69); no page errors. Then wiped: 0 answer/score/extra rows, 0 files in xmas26/.
- NEW 2026-12-21 16:00 CT — PR #79 merged (6595436): sticky zone-button strip + All zones in the team header; bigger, zone-scoped done counter. Live blob ba97029 == main, 200; live sign-in OK with all codes. Test answers cleared (0 team answer rows).
- NEW 2026-12-21 15:45 CT — PR #78 merged (22c85d3): zone notes starting 'Important' render bold. Live blob 27421a3 == main, 200; live sign-in OK with all codes.
- NEW 2026-12-21 15:40 CT — arc/rally-landing MERGED (PR #77, merge 200c5cd): rally.html landing + title header with Mark's Nano Banana Pro art (`assets/rally/hero.webp`, `title.webp`), classy Midnight pass (chat, 200ba1a) and rebrand to "2026 Twelve Days of Christmas Rally" (79bf0f7); quick gauntlet GREEN. Ship proof: live rally.html blob 5ce32e1 == main, 200; live sign-in with all 3 team codes + judges, no page errors. Mission/zone wording is data (Project handbook). Rollback: revert the merge (previous blob dd46440).
- NEW 2026-12-21 00:55 CT — arc/rally-v2 MERGED (PR #76, merge 5e56d13): rally.html v2 (zones-first team app, photo/video/text answers via Supabase Storage bucket `rally` with an IndexedDB outbox; judges' control room) + rally-plan.html (new codes, zones, print sheets). Chat fix 28305d4: final storage refusals stop retrying with a plain message; 90 s stall abort; video hint; home live while search focused. Ship proof: live blobs == main (rally dd46440, plan 7148a2e), 200/200; live login with each real code OK, no page errors. Test rows/files cleared (0 left). Open: real-iPhone pick-across-poll check by Mark; Issue #75 leftovers. Mission content = placeholders until Mark's list.
- NEW 2026-12-19 15:30 CT — arc/rally-plan MERGED (PR #74, merge dc66156): `rally-plan.html` = the simplified rally plan as a judge-code shell (content = Supabase row G.j.plan + live mission rows; to-do ticks = G.j.todo.<id> rows). Marquee card "Rally Plan". Ship proof: live blob c009a23 == main, live 200, portal live == main, pages.json entry live. Verified with the real judges' code: 7 tabs match the live content, wrong/team codes rejected, tick sync across two devices on the sandbox. Follow-ups: Issue #73 (tick race, Now-after-end). Council next step: snag-registry + catalog rows for rally.html and rally-plan.html.
- NEW 2026-12-19 11:30 CT — arc/rally-midnight MERGED (PR #72, merge 879370b): rally.html reskinned as "The Midnight Programme" (navy + champagne, Bodoni Moda + Work Sans; look only, flows unchanged). Ship proof: live blob 929e442 == main, live 200. Chat fix feeb95d (photo-button clip) after the reviewed head f7fcdcd, chat-reviewed only. Private sandbox smoke GREEN on the branch; sandbox reset clean after (claims zeroed, scores cleared, calls re-locked). Rollback: blob 8514374 (commit 5740509). 10 🟡 in Issue #71 (item 1: non-blocking Google Fonts — consider before Monday).
- NEW 2026-12-19 — `rally.html` published (commit 5740509, Lane A, press-native public; blob 8514374 == live, live 200). Card "Family Game · Dec 2026 / Christmas Rally", glyph `flag`. A family rally game for 2026-12-21: a team view and a judge view behind codes. Published straight to main on Mark's "push it now"; he has not yet seen the title or icon.
- rally data: the shared `press_tasks` shape, `page='rally'`, every row scoped by `x-plan-id` (game / team / judge sync ids) — no migration, no new policy. Two games exist: `DEMO` (sandbox, open) and the real game (Mission Book locked until 2026-12-21 17:00 CT). Codes, mission text, the seed script and the smoke test live ONLY in the claude.ai Project "Christmas Rally" (`claude/rally-handbook.md`, `claude/rally-seed.py`, `claude/rally-smoke.py`) — never in this public repo.
- rally proof: team + judge flows green in desktop Chrome at 390 px against the live DB and the live URL (claims, counters, photo, offline queue, audit, sealed scores, Joker, release, reveal). NOT yet run on a real phone or on WebKit. tenants-check: T1/T9/T10 PASS for rally; T8 FAILs until the council registry row lands.
- family-wing-invites (PR #59 e4cea28, merged 2026-11-01): live = invited_at column + access-invite function (v1, verify_jwt false) + new Access Manager; still open = the council deploy/targets.json row (STAGED patch) and Barb's live invite proof.
- Carried: on-demand AI functions record no runs ("No data") · optimo's cloud Playwright baseline RED (env) · flow `kayley.html` compare BLOCKED (flow out of scope) · Issues #28–#32.
- The shared gates still carry sub-44px controls: `src/gate.js` (`.pg-back`, `.pg-btn`) and `src/family-gate.js` (`.fg-back`, `.fg-link`) are fixed on press pages by page-level overrides only; editing the modules drifts 7 tenants (T3).
- `press_deals` anon INSERT (and TRUNCATE/REFERENCES/TRIGGER) grants: pre-existing. Steward no longer depends on them.
### Exact next steps
- [ ] Bookshelf: Issue #93 (runbook gaps) BEFORE the first "update Barb's bookshelf".
  must include: whose card each hold is on; "not for me / read, on loan" row; the pace for placing holds.
- [ ] Bookshelf: three held books are not on the page (Music Against the Night; A Bad, Bad Place; The Keeper) — add them or leave them, Mark's call.
  must include: which list in the note each one is from.
- [ ] Rally field test — Sunday 2026-12-20 evening, Mark + Barb while scouting: two real phones on mobile data with the sandbox codes.
  must include: a claim, a photo, an offline claim that syncs, and a judge audit, each seen on a real iPhone.
- [ ] Rally data finalised after the scouting (a chat, data edits only — no publish): the six Day 6 characters, the Partridge clue (call 4.2), team names, and any mission or points Mark changes.
  must include: the plan doc and `press_tasks` agreeing mission for mission (handbook → "Routine jobs").
- [ ] Council arc — snag-registry row for `rally.html` (press tenants-check T8) + its ecosystem-catalog entry + the MANUAL Steward note.
  must include: row `{id:"rally", name:"Christmas Rally", kind:"web", repo:"schnubsy/press", page:"rally.html", tier:"public", labels:["page:rally"], release:null}`; T8 PASS.
- [ ] After the rally, on Mark's go: remove the rally photo rows, then keep or retire `rally.html` (Decisions pending 3).
  must include: zero `press_tasks` rows with `page='rally'` and `item_id` like `%.p.%`, read back.
- [ ] Confirm agent-watch (and winston-mail, PR #69) were redeployed after PR #69/#70 — the PR bodies say "redeploy after merge"; no deploy proof is recorded in the repo.
  must include: `ezbr_sha256` changed vs the pre-deploy value (ship-proof rule).
- [ ] Close family-wing-invites: apply the staged council patch (deploy/targets.json row) and take the live invite proof.
  must include: `docs/evidence/family-wing-invites-staged-council.patch`; read back `auth.users` + `last_seen_at` (`docs/evidence/family-wing-invites-staged-deploy.md`).
- [ ] The carried list (from the 2026-11-01 "Exact next steps"):
  1. Tenant wave — shared-gate tap targets (one arc per tenant, or one wave): move the page-level overrides into `src/gate.js` + `src/family-gate.js` (min-height 44 on `.pg-btn`; inline-flex 44px `.pg-back` / `.fg-back` / `.fg-link`), then every tenant re-vendors (card-scout, retirement, giving, fsa, cardsharp; remit, optimo) and re-publishes; drop the overrides from index.html + steward.html; tenants-check T3 0 fail. The tenants' own safari-ui roll-outs can carry it.
  2. press-hygiene arc (HOME github:schnubsy/press · BRANCH arc/press-hygiene): ui-audit config — add the unaudited states (steward gate before enrolment, access OTP code step + "not an admin", family-gate send/verify errors) — D1 review 🟡; give access `.sw2` switches `tabindex=0` + Space/Enter (pre-existing a11y gap) · tenants.json council-guide `repoPath` → drop it (or fall back to `CODE_ROOT/council`) so T2 sees the sibling council clone · flow kayley carry-over (needs schnubsy/flow in scope) · pin auth-email-sync actions to SHAs + move off Node 20 (GitHub deprecation warning).
  3. Card Scout tenant arc (schnubsy/card-scout + press in scope): revoke anon INSERT/TRUNCATE/REFERENCES/TRIGGER on `press_deals` after confirming no browser path inserts deals; keep the `sync_id` literal default (`press_steward_capability_ok(<real key>)` must stay true); re-sync `docs/cowork-task.md`.
  4. remit arc: CLAUDE.md access contract → opt-out (`remit_has_access()` delegates to `press_access_has`).
  5. claude-environment: any Mac task that runs press tenants-check without a sibling council clone exports `COUNCIL_DIR=~/Documents/Claude/council-hub/council` (else T8 FAILs — D1 review 🟡). The carried `docs/evidence/unpin-the-mac-slice-2-press.patch` predates S2 — never re-apply it.
  6. council (mac home): release.md/press.md → the press spec "Card naming — marquee label map" + Agent Monitor registration rule; MANUAL Steward update; claude-environment `system/scheduled-tasks/` edits.
  7. Elevate Ops: brand its "Magic Link" auth email.
  must include: each item closed in its own arc.
- [ ] snag-train `kind` is still `mac-task` while its `what` now says "Cloud scheduled task" (from council's patch) — confirm where it runs and fix `kind` in a follow-up if it moved to the cloud (D1 🟡).
  must include: `kind` matching where it runs.
- [ ] FSA receipt inlet is off on the monitor until it actually reports in; switch `press_agent_expect.enabled` back on then.
  must include: the inlet reporting in before the switch.
### Waits on others
- Mark + Barb: Sunday-night scouting results — what to change in the rally missions.
- Mark: renew the `press-auth-email-sync` token before 2027-10 — make a new one (same two permissions: Auth Config RW + Project Settings RW, press only) and update the Actions secret `SUPABASE_ACCESS_TOKEN`.
- The first family-wing invite needs Mark's Invite tap in the Access Manager.
### Done outside GitHub
- 2026-12-19, this chat — DB writes on Supabase `press` (anon REST with `x-plan-id`, no DDL): `press_tasks` rows `page='rally'` for the `DEMO` and real games (38 game rows, 2 team rows, 2 judge rows each), plus sandbox test claims (zeroed) and one sandbox test photo row.
- 2026-12-19, this chat — Claude doc "Woodlands Christmas Rally: game plan" written (the rally plan); three docs written to the claude.ai Project "Christmas Rally"; one project memory file. No email sent, nothing spent, no scheduled task armed by this chat.
- Before 2026-12-19: unknown — ask Mark.
### Decisions pending
- 1. Rally theme — the Twelve Days grouping is on trial until Sunday's scouting (plan doc → Open decisions).
- 2. Rally drivers — 18 or over only, or an adult drives (Texas provisional-licence passenger limit; plan doc → Open decisions).
- 3. `rally.html` after 2026-12-21 — keep it on the marquee or retire it (`tenants.json`, `pages.json`).
- 4. `rally.html` card title and icon — published unseen; confirm or change (index.html `LABELS`).
### Handoff-exempt merges
- none

## Merge + publish
Merge and publish follow the Council (`arc.md`); press facts only here (Lane A hash-verify — CLAUDE.md).
The handoff is the READ FIRST block above (control-files.md → "HANDOFF.md"); the PR's final comment is the build's close-out report.

## On-ramp
- Home: `github:schnubsy/press`. Work happens in a cloud clone. The repo is PUBLIC and stays public.
- Agent alerting rule (Mark, 2026-10-13): nothing running is SLA-critical — one push + email only when an item has been
  down (late/failed) for 24h+, one quiet "working again" after. Contract: `docs/spec.md` → Agent Monitor · Alerting.
- Live: Edge Function `agent-watch`; migration `agent_monitor_quiet_alerts` applied; GH `agent-health-notifier` every 6 h.
- Quiet nights (Mark 2026-10-19): any agent-watch push 22:00–07:00 America/Chicago goes out at Pushover priority −1
  (delivered, no sound); email unchanged. `nightPriority` stays byte-identical with council `tools/quiet-night.mjs`.
- End check: `scripts/gauntlet.sh` (verify skill) — shape per Council `testing.md`; `tenant` extra = tenants-check.
- Cloud gauntlet stage 3: tenants-check defaults to sibling clones; with all tenant repos (9, incl. rebate-radar) + council
  attached it is GREEN. A tenant repo left out still FAILs T2 (by design) — dispatch press arcs with the tenant repos in
  scope. council-guide's `repoPath` (`~/Documents/Claude/council-hub/council`, tenants.json) SKIPs T2 in the cloud.
