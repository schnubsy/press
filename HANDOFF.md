# press — HANDOFF

## READ FIRST — handoff (2026-12-13 18:54 CT, sweep handoff-adopt-sweep)
### State
- Last merge: PR #70 arc/rag-dots (2026-12-02) — RAG dots in the agent-watch alert; before it PR #69 arc/winston-format (HTML mail). Since then only direct publish/apply commits (remit, quire, vantage, optimo). No PR open; ARC.md empty.
- The sections that stood below this block (Current state, Open / blockers, Exact next steps, Mark's manual steps — last rewritten 2026-11-01) were folded into this block on 2026-12-13.
- family-wing-invites (PR #59 e4cea28, merged 2026-11-01): live = invited_at column + access-invite function (v1, verify_jwt false) + new Access Manager; still open = the council deploy/targets.json row (STAGED patch) and Barb's live invite proof.
- Carried: on-demand AI functions record no runs ("No data") · optimo's cloud Playwright baseline RED (env) · flow `kayley.html` compare BLOCKED (flow out of scope) · Issues #28–#32.
- The shared gates still carry sub-44px controls: `src/gate.js` (`.pg-back`, `.pg-btn`) and `src/family-gate.js` (`.fg-back`, `.fg-link`) are fixed on press pages by page-level overrides only; editing the modules drifts 7 tenants (T3).
- `press_deals` anon INSERT (and TRUNCATE/REFERENCES/TRIGGER) grants: pre-existing. Steward no longer depends on them.
### Exact next steps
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
- [ ] Remote branch `claude/perth-phase-2-security-c7a88b` and merged `inbox/perth-rebuild` (if still present) safe to delete.
  must include: both gone from origin.
### Waits on others
- Mark: renew the `press-auth-email-sync` token before 2027-10 — make a new one (same two permissions: Auth Config RW + Project Settings RW, press only) and update the Actions secret `SUPABASE_ACCESS_TOKEN`.
- The first family-wing invite needs Mark's Invite tap in the Access Manager.
### Done outside GitHub
- unknown — ask Mark
### Decisions pending
- none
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
