# press — HANDOFF

_Last updated: 2026-11-01. family-wing-invites — one-tap Invite built on `arc/family-wing-invites` (cloud); PR open, not merged._

## READ FIRST — handoff (2026-12-13 18:54 CT, sweep handoff-adopt-sweep)
### State
- Last merge: PR #70 arc/rag-dots (2026-12-02) — RAG dots in the agent-watch alert; before it PR #69 arc/winston-format (HTML mail). Since then only direct publish/apply commits (remit, quire, vantage, optimo). No PR open; ARC.md empty.
- The sections below this block (Current state, Open / blockers, Exact next steps) were last rewritten 2026-11-01 and are carried as-is.
### Exact next steps
- [ ] Confirm agent-watch (and winston-mail, PR #69) were redeployed after PR #69/#70 — the PR bodies say "redeploy after merge"; no deploy proof is recorded in the repo.
  must include: `ezbr_sha256` changed vs the pre-deploy value (ship-proof rule).
- [ ] Close family-wing-invites: apply the staged council patch (deploy/targets.json row) and take the live invite proof.
  must include: `docs/evidence/family-wing-invites-staged-council.patch`; read back `auth.users` + `last_seen_at` (`docs/evidence/family-wing-invites-staged-deploy.md`).
- [ ] The carried list in "Exact next steps" below (1 tenant wave — shared-gate tap targets · 2 press-hygiene arc · 3 Card Scout `press_deals` grants · 4 remit access contract · 5 claude-environment `COUNCIL_DIR` · 6 council docs · 7 Elevate Ops Magic Link branding).
### Waits on others
- Mark: renew the `press-auth-email-sync` token before 2027-10 (see "Mark's manual steps").
- The first family-wing invite needs Mark's Invite tap in the Access Manager.
### Done outside GitHub
- unknown — ask Mark
### Decisions pending
- none
### Handoff-exempt merges
- none

## Merge + publish
Merge and publish follow the Council (`arc.md`); press facts only here (Lane A hash-verify — CLAUDE.md).

## Current state

- Merge state: Merged: PR #59 e4cea28 on 2026-11-01; main checkout on main @ e4cea28. Live: invited_at column + access-invite function (v1, verify_jwt false) + new Access Manager. Still open: council deploy/targets.json row (STAGED patch docs/evidence/family-wing-invites-staged-council.patch) and Barb's live invite proof.
- Home: `github:schnubsy/press`. Work happens in a cloud clone. The repo is PUBLIC and stays public.
- Agent alerting rule (Mark, 2026-10-13): nothing running is SLA-critical — one push + email only when an item has been
  down (late/failed) for 24h+, one quiet "working again" after. Contract: `docs/spec.md` → Agent Monitor · Alerting.
- Live: Edge Function `agent-watch` (quiet nights deployed after this merge — see the PR close-out for the ezbr proof);
  migration `agent_monitor_quiet_alerts` applied; GH `agent-health-notifier` every 6 h.
- Quiet nights (Mark 2026-10-19): any agent-watch push 22:00–07:00 America/Chicago goes out at Pushover priority −1
  (delivered, no sound); email unchanged. `nightPriority` stays byte-identical with council `tools/quiet-night.mjs`.
- End check: `scripts/gauntlet.sh` (verify skill) — shape per Council `testing.md`; `tenant` extra = tenants-check.

## Shipped this arc (family-wing-invites, 2026-11-01 — on the branch, NOT yet merged or deployed)
- **Why:** Barb had a `press_access_people` row but no `auth.users` row ⇒ `create_user:false` ⇒ 422 "Signups not allowed for otp".
- **Slice 1** `db/20261101_press_access_invited_at.sql` (additive column). **Slice 2** `supabase/functions/access-invite/` +
  `_shared/invite.mjs` + `test/access-invite.test.mjs` (13 tests). **Slice 3** access.html Invite / Resend / "invited <date>",
  `test/access-admin.spec.mjs` (+8), ui-audit states `access-invite-error` / `access-invite-mail-failed`, docs (§5/§6/§8a, spec, lessons).
- **Waiting on verify (chat):** apply migration → deploy `access-invite` (verify_jwt false) → apply the council patch
  (`docs/evidence/family-wing-invites-staged-council.patch`) → Mark taps Invite for Barb → read back `auth.users` + `last_seen_at`.
  Full list + rollback: `docs/evidence/family-wing-invites-staged-deploy.md`. Brandon is NOT in this arc.

## Shipped earlier (perth rebuild + card, 2026-10-24)
- **PR #58** (1729c4b, Mark's upload on `inbox/perth-rebuild`): perth.html replaced wholesale — blob `edbb696e`, 72,910 B;
  one list, three states, "Handy to know" tab, light/dark, FamilyGate preserved. Served live (Mark confirmed raw + Pages).
- **28c789b**: pages.json perth title → "Brandon · Australia" (confirmed on GitHub main); docs/favicons.md perth rows → tick,
  `#1A1D1E`, `#4FB08C → #D9A857`, glyph `M17 33.5 27.5 44 47 21` at 7.5. spaces.json, perth.html, SQL untouched.
- **11ff790**: perth card → kicker "Moving to Perth", title "Brandon’s List", icon `send`; access.html APP_NAMES to match;
  `test/perth-card.spec.mjs` (rewrite of perth-title) + card-labels + access-admin updated.
- Gauntlet (11ff790): WebKit 26.6 · unit 152/0 · inline ✓ · Playwright 151/0 · ui-audit GREEN (200) · tenants-check 41/28/27
  (28 FAILs pre-existing: out-of-scope tenant repos + T8 no council clone). Evidence `docs/evidence/perth-card-*`.
- Close-out manifest: merge: done (PR #58 + direct push 28c789b) · publish: done · reconcile/stage stamp: N/A (on main).
- Earlier (thrift-shop-redesign-card-label, PR #57): redesign card got its own `layers` glyph + test label.

## Open / blockers
- **snag-train `kind` is still `mac-task`** while its `what` now says "Cloud scheduled task" (from council's patch) — confirm
  where it runs and fix `kind` in a follow-up if it moved to the cloud (D1 🟡).
- **FSA receipt inlet** is off on the monitor until it actually reports in; switch `press_agent_expect.enabled` back on then.
- **The shared gates still carry sub-44px controls.** `src/gate.js` (`.pg-back`, `.pg-btn`) and `src/family-gate.js`
  (`.fg-back`, `.fg-link`) are fixed on press pages by page-level overrides only; editing the modules drifts 7 tenants (T3).
- **press_deals anon INSERT (and TRUNCATE/REFERENCES/TRIGGER) grants**: pre-existing. Steward no longer depends on them.
- **Cloud gauntlet stage 3**: tenants-check defaults to sibling clones; with all tenant repos (9 now, incl. rebate-radar) + council attached it is GREEN
  (76/0/24, this arc). A tenant repo left out still FAILs T2 (by design) — dispatch press arcs with the tenant repos in scope. council-guide's `repoPath`
  (`~/Documents/Claude/council-hub/council`, tenants.json) SKIPs T2 in the cloud.
- Carried: on-demand AI functions record no runs ("No data") · optimo's cloud Playwright baseline RED (env) · flow
  `kayley.html` compare BLOCKED (flow out of scope) · Issues #28–#32 · remote branch `claude/perth-phase-2-security-c7a88b`
  and merged `inbox/perth-rebuild` (if still present) safe to delete.

## Exact next steps
1. **Tenant wave — shared-gate tap targets** (one arc per tenant, or one wave): move the page-level overrides into
   `src/gate.js` + `src/family-gate.js` (min-height 44 on `.pg-btn`; inline-flex 44px `.pg-back` / `.fg-back` / `.fg-link`),
   then every tenant re-vendors (card-scout, retirement, giving, fsa, cardsharp; remit, optimo) and re-publishes; drop the
   overrides from index.html + steward.html; tenants-check T3 0 fail. The tenants' own safari-ui roll-outs can carry it.
2. press-hygiene arc (HOME github:schnubsy/press · BRANCH arc/press-hygiene):
   - ui-audit config: add the unaudited states (steward gate before enrolment, access OTP code step + "not an admin",
     family-gate send/verify errors) — D1 review 🟡; give access `.sw2` switches `tabindex=0` + Space/Enter (pre-existing a11y gap).
   - tenants.json council-guide `repoPath` → drop it (or fall back to `CODE_ROOT/council`) so T2 sees the sibling council clone.
   - flow kayley carry-over (needs schnubsy/flow in scope).
   - pin auth-email-sync actions to SHAs + move off Node 20 (GitHub deprecation warning).
   - (done here: `.claude/settings.json` exists; the 390px private-wing pill wrap is fixed.)
3. Card Scout tenant arc (schnubsy/card-scout + press in scope): revoke anon INSERT/TRUNCATE/REFERENCES/TRIGGER on
   `press_deals` after confirming no browser path inserts deals; keep the `sync_id` literal default
   (`press_steward_capability_ok(<real key>)` must stay true); re-sync `docs/cowork-task.md`.
4. remit arc: CLAUDE.md access contract → opt-out (`remit_has_access()` delegates to `press_access_has`).
5. claude-environment: any Mac task that runs press tenants-check without a sibling council clone exports
   `COUNCIL_DIR=~/Documents/Claude/council-hub/council` (else T8 FAILs — D1 review 🟡). The carried
   `docs/evidence/unpin-the-mac-slice-2-press.patch` predates S2 — never re-apply it.
6. council (mac home): release.md/press.md → the press spec "Card naming — marquee label map" + Agent Monitor registration
   rule; MANUAL Steward update; claude-environment `system/scheduled-tasks/` edits.
7. Elevate Ops: brand its "Magic Link" auth email.

## Mark's manual steps
1. Token renewal: `press-auth-email-sync` expires 2027-10 — make a new one (same two permissions: Auth Config RW +
   Project Settings RW, press only) and update the Actions secret `SUPABASE_ACCESS_TOKEN`.
