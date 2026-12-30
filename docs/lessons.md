# press — lessons & tag conventions

## Tag conventions

Tags on press commits follow: `chore(v<N>): <description>` for control-file work,
`feat: <description>` for new pages, `fix: <description>` for hot-patches.

Evidence slice files follow: `v<N>-slice-<seq>-<topic>.txt` (e.g. `v4-slice-9-press.txt`).

## arc/wings-polish (2026-09-24)

- **A shared-module bump desyncs every tenant's vendored copy → T3 RED.** Changing `press/src/gate.js`
  (here the 7-day vault TTL, inlined from `src/vault.js`) makes `tenants-check` T3 fail for every tenant
  whose SOURCE repo still vendors the old byte. The light fix is a **gate-file-only re-vendor** per tenant
  (`cp press/src/gate.js <repo>/src/vendor/press-gate.js`, `hash-object` assert, one-file commit, PR, merge)
  — NO rebuild, NO release; the published page keeps the old value until that app's own next release.
- **Guard every cross-repo re-vendor.** Only act on a tenant repo that is on `main`, clean, AND synced with
  origin; SKIP (don't stash/pull/touch) any dirty or behind repo and list it as a follow-up. If tenants-check
  stays RED only because of skipped repos, close the arc as a **DRAFT PR** — do not force the merge.
- **`press_access_has` opt-out shape.** A grant row now records only a REVOCATION: TRUE = active person AND
  `press_access_apps.gated` for the page AND **no** `active=false` grant. No row at all = granted. Deactivating
  a person (`people.active=false`) denies everything (the function requires `p.active`). T6's "≥1 active grant
  per family page" still holds via existing active=true rows; new people simply have no rows.
- **access.html sign-in loop:** `FamilyGate.verifyCode()` returns `{session,status,code}` — persist
  `.session`, never the wrapper, or the reload re-reads a bad record and loops. OTP codes are 6–10 digits.
- **Guard nuance — an unrelated dirty path is not a blocker.** card-scout's only dirty path was its own seeded
  `ARC.md` (a future arc's inbox). Re-vendor around it: record its `hash-object`, branch, `git add` the vendor
  file by name only, merge, assert the hash is UNCHANGED. Never commit/stash/discard another arc's inbox to
  satisfy a clean-tree guard.
- **RULE [press] (T7 `tool-cfg`):** every personal page with a vault keyring entry (`src/vault.js` →
  `emptyKeyring`) MUST have a `TOOL_CFG` entry in `index.html`, or it drops out of Connect your tools AND the
  recovery kit. Known gap: an app missing from BOTH passes — add both when adding a private tool.
- **RULE [press]:** the recovery kit prints from the live keyring, but paper doesn't update — reprint after adding
  a private tool or changing a passphrase. Never add an email reset for the private wing.
- **[cowork]** Cloud Cowork sessions linked to the Mac can't write via the Filesystem connector (outputSchema
  draft-07 rejected). Edits go through a folder connected to the session (device shell) — request
  `~/Documents` once per chat; the connector's own folder settings don't grant it.
- **Playwright gotcha:** `route.request().url` is a METHOD — `new URL(req.url())`. `new URL(req.url)` throws
  a bare "TypeError: Invalid URL" and the unfulfilled route hangs the page.

---

## Known lessons

### A gate on a per-page grant that does not exist locks everyone out (arc/family-wing-gate, 2026-09-22) [press][security]

Phase 1 gated `perth.html` "exactly like remit" — `FamilyGate.require('perth.html')`, which checks
`press_access_has('perth.html')`. But perth was a PUBLIC, open page: `press_access_grants` held ONE row
(`markgubb → remit.html`) and no perth grant. Shipping the gate as-is would have blocked EVERY signed-in
family member (Mark included) at "signed in, but no access to this page" — a page that was openable by
anyone is suddenly openable by no one. The two-tier model is the fix: the **entrance** (`requireSession`)
gates on a live SESSION (any family member), and each **tenant page** gates on a per-page GRANT — so a new
family page needs its `press_access_apps` row + a grant seeded (framework §8 step 4) BEFORE the gate ships,
or it is gated-but-locked. **RULE:** before gating a page on `require(page)`, verify a grant exists for the
intended users (query `press_access_grants`); a gate without a matching grant is a regression, not a lock.
Corollary: read the access DB (grants/apps/people) at the START of an access arc — the count of real users
changes what "lock everyone out" means (here: one admin user, so the blast radius was Mark himself).

### Re-vendor EVERY inlined copy of a shared module; the test harness dictates inline vs script-src (arc/family-wing-gate, 2026-09-22) [press][test]

Adding `requireSession()` to `src/family-gate.js` changed its bytes, so every INLINED consumer drifted.
`remit.html`/`perth.html`/`index.html` inline the gate (byte-proven `sha1 b5ff2b65…` == src); `access.html`
uses `<script src="src/family-gate.js">` and tracks src automatically — the two vendoring styles need
different proofs (a byte-compare vs a live 200 of the referenced file). **The press test harnesses serve
ONLY `index.html` and 404 everything else**, so `index.html` MUST inline the gate (a `<script src>` would
404 under test and leave `window.FamilyGate` undefined) — the harness, not taste, forces the choice.
**RULE:** when a shared vendored module changes, re-vendor and sha1-prove every inlined copy in the SAME
commit set, and pick inline over script-src for any file a hermetic spec loads whole.

### A test encodes a CONTRACT; when the contract inverts, rewrite the test — don't route around it (arc/family-wing-gate, 2026-09-22) [press][test]

`family-lobby.spec.mjs` asserted the family wing was "a directory that links straight to the page, zero
auth calls" — the pre-gate contract. Phase 1 INVERTED that contract (the door is now gated), so the assertion
"the remit card is visible on `?view=family`" was no longer a truth to preserve but a spec of the old
behaviour. It was rewritten to the new contract (gate overlay up, no tool card leaks, still zero auth until
the user acts), and the deep-link smoke test added to `marquee.spec.mjs` too. **RULE:** a failing test after
a deliberate behaviour change is a signal to update the CONTRACT the test encodes, not to weaken the
assertion; keep the pinned selectors/tokens other tests depend on (`.tw-secure`, `.tw-family`, the counts)
untouched while you do.

### A JSONB round-trip check must compare keys order-insensitively (arc/perth-runway, 2026-09-21) [supabase]

Verifying a PostgREST seed by re-GETting the rows and comparing `extras` field-for-field, the perth seed
"failed" on `t029.extras` — every value (`due`/`flag`/`note`/`link`/`assignees`/`log`) matched; only the
**key order** differed (`{due,flag,note,…}` in vs `{due,log,flag,…}` out). Postgres `jsonb` stores keys
in its own order and does NOT preserve insertion order, so a naive `JSON.stringify(a)===JSON.stringify(b)`
reports a false mismatch on data that survived intact. **RULE:** compare JSONB round-trips with a
canonical, order-insensitive deep-equal (recursively sort object keys before serializing); reserve
order-sensitive compares for arrays, where order IS the data. Corollary: a UTF-8 "check a row with an en
dash" spot-check only bites if the payload actually contains non-ASCII — the perth seed was pure ASCII,
so that probe was a no-op; scan for the char class you mean to test before asserting it survived.

### Reverting code does not revert the data it already wrote (arc/align-retirement follow-up, 2026-09-19) [press]

The passkey-only `protectTool()` sealed a per-tool `data_key` + version marker `v` into the vault
keyring's `retirement.html` entry. STEP 1 removed the Protect source, but the sealed fields stayed
live (`{ sync_id, pass, data_key, v }`) — nothing read them, so hygiene not a fault, but exactly the
variance the align arc existed to remove. **RULE:** when abandoning a design, enumerate what it
PERSISTED (keyring entries here, plus any localStorage/DB rows) and clean it up too — a green revert
of the source is not a complete revert. The prune is surgical + re-sealed under the user's active
credential via `PressVault.updateKeyring`, proven by a before/after of FIELD NAMES only (never the
values). Runs on an unlocked tool page (the wing does not expose `PressVault`). **Constraint:** re-sealing calls `updateKeyring` → `navigator.credentials.get({userVerification:'required'})` unless the in-memory `_live` key was warmed by a passkey unlock this page-load (a restored 8h session does NOT warm it — see gate.js:369). WebAuthn `get()` needs transient user activation, so a bare console paste hangs (`Promise {<pending>}`); the re-seal must be triggered from a CLICK. Note too that the wing's Reconnect MERGES (`Object.assign({}, apps[f], {sync_id,pass})`, index.html:1319), so it re-verifies + preserves extra fields — it does NOT prune residue, and there is no built-in "disconnect" that clears an entry.

### Revert a wrong design but keep its incidental real fixes; verify a premise against the code (arc/align-retirement, 2026-09-19) [press]

The passkey-only arc built a bespoke local-`data_key` design on the premise that retirement was
architecturally different from the other cloud tools. It never was — its `vaultCreds()`/`loadSyncCfg()`
already adopted `{sync_id,pass}` from the private-wing vault session exactly as giving does; retirement
was simply never connected. align-retirement reverted `index.html` to `f054714` verbatim but KEPT
`src/gate.testkit.mjs`'s standard-ArrayBuffer-PRF-at-create shim — a real create-time PRF gap (YubiKey /
iCloud Keychain) that neither the 1Password shim nor the CDP virtual authenticator exercised, and which
is independent of the abandoned design. **RULE:** when reverting a design, separate the wrong premise
from any incidental fix that stands on its own merit, and keep the latter. **Also:** the work order's
"extend press's `inline:check` to guard the vendored copy, as it does fsa's" was false twice over —
`tools/inline-vault.mjs` only syncs `vault.js` into press's own `index.html` + `src/gate.js`; it never
reached fsa (or any sibling) and there was no path list to extend, and fsa's vendored `press-gate.js`
had already DRIFTED from `src/gate.js`. The real per-app enforcement is each app's own `tools/publish-
checks` (gate-present + a byte-compare of its vendored gate vs this repo's `src/gate.js`). Grep the
mechanism a work order cites before extending it.

### Client-side key material is the user's data too (arc/passkey-only, 2026-09-19)

Never delete the only copy of a key before its replacement has been proven to decrypt. The
passkey-only arc guarded the SERVER-SIDE ciphertext (byte-identical before/after) but not the
CLIENT-SIDE key material: it made `migrateCredsOffDisk()` unconditional on boot, so opening the app
deleted the on-disk `sync_id`/passphrase before the vault keyring held them — and the wing's enrol
had only ever sealed an EMPTY keyring, so there was nothing to fall back to. A key is as much the
user's data as the ciphertext is. The purge now lives INSIDE the decrypt success path (proven
replacement) and never runs on boot.

Corollaries surfaced the same day:
- A misdiagnosis multiplier: the gate reused ONE error string ("Could not open the personal space")
  for two different states — a failed decrypt (bad key) and a decrypted-but-EMPTY keyring (no creds
  for this tool). Conflating them sent two diagnoses toward crypto/header "drift" that did not exist.
  Distinct states get distinct messages; add a test for each.
- The vault keyring is populated by an explicit, VERIFIED "Connect your tools" step in the wing
  (fetch+decrypt the app's real row before sealing), not silently at enrol. Enrol/add-device carry
  the populated keyring and re-seal; they never regenerate an empty one.
- A sync_id is a SECRET capability (it gates the row via `x-plan-id`), so it is never baked into the
  public marquee source — it is pasted by the user, kept in their password manager.

### Lane A / B hash-verify rule

All publish operations through the press instrument must verify the content hash of
the page file before committing. Lane A is the normal path: hash the source file,
copy to press repo, verify hash matches, then commit. Lane B (emergency hot-patch)
bypasses the source project but must document the patch in `docs/evidence/` with
a brief description of why Lane A was bypassed.

Reason: a mismatch between the authored version and what gets published is invisible
once GitHub Pages deploys. The hash step is the only safety net.

### pages.json must stay in sync

The portal (`index.html`) renders entirely from `pages.json`. If a page is published
without updating `pages.json`, it will not appear on the portal. Always update
`pages.json` as part of the publish commit — never in a separate commit.

### Single-file page constraint

Pages must be self-contained. External CDN dependencies that break due to CORS or
CSP will silently degrade the published page. Prefer inlining or use well-known
CDNs (cdnjs.cloudflare.com, cdn.jsdelivr.net/npm).

### [supabase] Obscurity is not access control — the sibling of size-as-sensitivity

A value's *size* standing in for "is this sensitive?" has a sibling: a table's *obscurity*
standing in for access control. `press_deals` shipped with `press_deals_anon_all` /
`press_deals_auth_all` (`qual=true, with_check=true`) — anon could read AND write every row —
on the tacit assumption that nobody would find the table. The two-space arc closed it by moving
`press_deals` onto the same header-gated RLS as `press_fsa` (`x-plan-id = sync_id`), additive-then-
cleanup so the live page never broke. Rule: every table anon can reach needs an explicit gate; "no
one knows the name" is not one.

### [press] spaces.json is repo-owned; the split never rides on press_portal

The public/personal split lives in a repo-owned `spaces.json` (`{v, personal[]}`), NEVER written by
a release script (they only read it, as the fail-closed publish gate). It must not depend on
`press_portal` — that table is anon read/write, so an anonymous write must never be able to move a
card between spaces. A page in neither list is treated as public (fail-open for visibility, fail-
closed for publishing).

### [crypto] HKDF for PRF output, PBKDF2 for passphrases

The vault derives its AES-256-GCM key from the 32-byte WebAuthn PRF output via HKDF-SHA-256 — NOT the
PBKDF2 the apps use for their document crypto. HKDF is correct for high-entropy input (the PRF output);
PBKDF2's work factor only matters for low-entropy passphrases. Using the wrong one is either insecure
(PBKDF2-less on a passphrase) or pointless overhead (PBKDF2 on high-entropy bytes).

### [robustness] (2026-09-19) A probe must return null, not throw — or it kills the caller's fallback

This arc's passkey-enrol crash bit TWICE, same shape both times. `enrol()` is written to recover:
`var prf = prfResult(cred); if (!prf) prf = await prfViaGet(cred.rawId);` — if the PRF is not readable
at credential-creation time, fall through to the assertion path (which is exactly how 1Password
delivers it). But `prfResult()` called the normaliser `asBytes()` **unguarded**, and `asBytes` THROWS
on an unrecognised shape. So when 1Password returned the PRF as a base64url string (hotfix 1), then as
an unreadable object (hotfix 2), the throw escaped `prfResult` and **the `if (!prf)` fallback never
ran** — the very recovery path the code already had was skipped by an exception thrown one call deeper.

Rule: a **probe/normalisation helper that a fallback depends on must be TOTAL** — return `null`/absent
for anything it can't read, never throw. Reserve throwing for a genuinely exceptional, actionable
condition (here: a value that converted cleanly but is the wrong length — a real authenticator fault),
and even then only from a shape you *know* is a real container, not from a speculative recovery. A unit
test must assert the probe **does not throw** for every junk input, and an integration test must prove
the fallback path actually executes. The CDP virtual authenticator returned tidy `ArrayBuffer`s, so the
smoke was green while production threw — test the messy shapes the real shim produces, not the clean one.

### [press][supabase] (2026-09-19) A header-gated RLS 200 with ZERO rows means WRONG KEY, not success

`press_deals` is gated on `x-plan-id = sync_id`. A wrong key does **not** error — PostgREST returns
HTTP 200 with an empty array (RLS filtered every row). Reading that empty-200 as "connected / OK" is
exactly what let Card Scout's feed go silently empty when it lost its sync key: the app kept a stored,
wrong key and showed nothing rather than failing loudly.

Rule: any verify-before-store probe against a **header-gated** table must treat **≥1 row as the ONLY
success**; a 200 with zero rows is a FAILURE (wrong key), surfaced in plain language ("that sync id
doesn't open …"), never a raw status code, and the key is sealed only after it verifies. Keep the
verdict as a pure function (`PressVault.dealsVerdict(ok, rows)`) so the 200-with-zero-rows = FAILURE
case is unit-tested without a network. Card Scout also proved the keyring shape can be app-specific: a
sync-id-only app carries `{ sync_id }` with **no** `pass` key — never write an empty passphrase.

### [supabase][security] Revoking a role never removes Postgres's default PUBLIC EXECUTE grant (arc/family-wing, 2026-09-21)

`20260921_press_access.sql` ended with `revoke all on function public.press_access_before_user_created(jsonb)
from anon, authenticated;` and considered the hook locked down. It was not. Postgres grants **EXECUTE to
PUBLIC by default** on every function, and both `anon` and `authenticated` inherit PUBLIC — so revoking
the two roles individually left the function callable. The post-apply advisor caught it:
`anon_security_definer_function_executable (WARN) ×4`. The hook is `SECURITY DEFINER`, takes arbitrary
`jsonb`, and returns `{}` for an address on the family list but a 403 object for one that is not — reachable
anonymously at `/rest/v1/rpc/press_access_before_user_created`, that is an **enumeration oracle**: anyone
holding the publishable key could test whether a given email is on the family list, one address at a time.
Cowork's fix migration `press_access_revoke_public_execute` (`db/20260921180000_…`) revokes from
`public, anon, authenticated` on every security-definer helper (`press_access_*` and `remit_private.
remit_has_access()`), then grants EXECUTE back **explicitly** — to `supabase_auth_admin` for the GoTrue
hook, to `authenticated` for the ones the RLS policies and the gate call.

**RULE:** revoking EXECUTE from `anon, authenticated` never removes the default PUBLIC grant. Always
`revoke execute … from public` first, then grant it back explicitly to exactly the roles that need it
(`supabase_auth_admin` for a Before-User-Created hook; `authenticated` for policy/gate helpers). Applies
to **every** security-definer helper in the press project — audit the older `press_*` helpers for the
same hole. Corollary: read the post-apply advisor after every DDL slice; this class of leak is silent
(a 200, not an error) and only the advisor or an explicit `\df+` of the ACLs shows it.

---

## 2026-09-22 — arc/marquee UI batch

**RULE [press]:** page icons live in `index.html`'s ICONS registry, chosen per page by the LABELS map (superseded KICKERS, 2026-10-12 — see spec → Card naming), NOT in `pages.json`.
`pages.json` is fetched at runtime and stubbed by both smoke fixtures (marquee + connect), so an `icon`
field there would be untested and silently fall back to the generic glyph. New page → add a LABELS
entry (+ a Feather-grade ICONS path if new: 24 viewBox, stroke 2, round joins).

**RULE [press]:** a hand-drawn country silhouette (e.g. Australia for perth) does NOT survive row size
(~26px) as a stroked glyph — it reads as a blob or, with a top notch, as "ears". If a place needs an icon
at nav size, prefer a generic Feather glyph (map-pin) and reserve the silhouette for hero sizes, or accept
that it reads as "a landmass". Logged as a device-check decision, not a silent choice.

**RULE [press]:** remit's SOURCE repo (`remit/src`) still vendors the PRE-`requireSession` family-gate;
Phase 1 re-vendored the current gate into `press/remit.html` directly, not into remit's source. Therefore
`remit/tools/release.js` (build → publish) REGRESSES the Phase-1 entrance gate. Until remit's source gate is
re-vendored, any remit change (e.g. the family back-link) must be applied DIRECTLY to `press/remit.html`,
preserving `requireSession` (grep-verify the count before/after). FOLLOW-UP: re-vendor family-gate.js into
remit's source so it can rebuild cleanly.

**RULE [press]:** to publish a source-app page into a press WORKTREE (not the main checkout), set
`PRESS_DIR=<worktree>` — honored by fsa-claims, giving-tracker, and retirement's release. EXCEPTIONS: remit
hardcodes `../press` (copy the built page in by hand); retirement stages the built page into a dest dir
(`argv[2]`) and never auto-copies to press (copy `<dest>/index.html` → `press/retirement.html` yourself).

**RULE [test]:** the wing-view titles/eyebrows are NOT test-pinned, but the marquee CARD h3s ARE
(`marquee.spec.mjs:109` = private card, `family-lobby.spec.mjs:72` = family door). A copy change that
touches a card hero must update those assertions in the same slice.

---

## 2026-09-22 — arc/marquee-polish

**RULE [css]:** `aspect-ratio:1/1` + a `max-height` on a grid `1fr` item makes the item derive its WIDTH
from the capped height and left-align in its track — so it stops filling the column and insets from
siblings. If a square must stay flush with full-width siblings, let width = the track (drop max-height) and
let aspect-ratio set the height; don't cap the height.

**RULE [css]:** a fixed-aspect-ratio card with `overflow:hidden` will CLIP its own content when the content
(e.g. a kicker that wraps to an extra line) is taller than the ratio allows — and it reads as a bug, not a
crop. On narrow breakpoints drop the aspect-ratio (`aspect-ratio:auto`) so the card grows to content; grid
`align-items:stretch` keeps paired cards equal height. Verify the LONGEST-copy card at the smallest width.

**RULE [press]:** a marquee app's SOURCE repo can silently drift from its published `press/<page>.html` when
the page was hand-patched in press (e.g. remit's family-gate was re-vendored into press directly, leaving
remit source on the old gate). Before trusting `tools/release.js` again, rebuild from source and DIFF against
the live page; the diff names exactly what to reconcile. remit's build is deterministic (no stamp), so
byte-identical is the achievable bar. Watch for hand-edit style drift too (CSS shorthand vs longhand, stray
comments, edits made in a dynamic template but not the static shell — or vice-versa).

**RULE [icons]:** don't hand-draw a country/complex silhouette for a row-size (26px) stroke glyph — it won't
read. Use a simple, purpose-true Feather glyph (perth's runway → a paper-plane). Judge glyphs at their ACTUAL
render size, never zoomed.

## 2026-09-22 — arc/marquee-tenancy

**RULE [git][press]:** a vendored-gate "drift" can be a STALE BASE, not real drift. This branch cut from
`f96a247`; mid-arc remit's `arc/scratchpad-rework` merged a new canonical `family-gate.js` to press main.
`tenants-check` T3 then flagged remit's vendored gate as drifted — but it was the WORKTREE's canonical that
was behind. Always `git fetch && rebase origin/main` before trusting a cross-repo byte-compare; verify with
`git hash-object` on BOTH the vendored copy and the CURRENT-main canonical, not a stale checkout. (My first
`git hash-object <abs-path>` run from the wrong repo also misreported MATCH — run it with `git -C <repo>`.)

**RULE [press]:** the marquee is a PLATFORM with TENANTS — the contract lives ONCE in `docs/spec.md` →
Tenants; `tenants.json` is the registry; `tools/tenants-check.mjs` is the audit (run `--rebuild` before any
tenant close). A tenant that FAILs is fixed in its SOURCE repo (re-vendor from `press/src`), NEVER by
editing press; a needed republish is a guarded manual step. apps pull, never push; one writer on press.

**RULE [supabase]:** the family-access tables key on the FULL page filename (`press_access_apps/grants.page`
= `'remit.html'`), NOT the `press_state` stem, and the active flag is on the GRANT
(`press_access_grants.active`), not `press_access_people.active`. A grants audit that stems the page or
filters on people.active returns empty and reads as a false "gated-but-locked". Verify the schema
(`information_schema.columns`) before trusting an audit query.

~~RULE~~ superseded by arc/safari-ui (2026-10-12) — engines live in Council `testing.md`; press fact kept: [press] [cloud] (2026-10-11): a cloud clone's Playwright must launch the image's Chromium (`PW_CHROMIUM` →
`launchOptions.executablePath`) — the pinned Playwright's own browser is not installed and cannot be downloaded, and
WebKit does not exist there. Cloud runs are Chromium-only; real-WebKit checks stay on the Mac, where any Playwright
skip is RED (`scripts/gauntlet.sh`).

**RULE [press] [supabase] (2026-10-11):** an applied migration's `db/*.sql` mirror lives on main, never only on a side
branch — the migrate §0 gate found `perth_rls_gate` applied live (2026-09-22) with its file stranded on an un-PR'd
branch. Cross-check `list_migrations` against `db/` when closing an arc that applied DDL.

**RULE [press] [cloud] (2026-10-11):** a cloud session reads only the repos in its scope; an order that needs another
repo (e.g. flow for the kayley compare) must have it added at dispatch — otherwise that step is BLOCKED, never fetched
around the scope.

## arc/steward-report (2026-10-12)

- **[supabase][security] A header-gated table's ROWS are not a secret — never prove a capability by "a row with this id
  exists".** `press_deals` lets anon INSERT any row whose `sync_id` equals its own `x-plan-id`, so any 32-hex string can be
  made to "exist". A server-side capability check must compare against something no client can write. Here that is the
  `press_deals.sync_id` COLUMN DEFAULT (read in a `security definer` RPC, execute revoked from public/anon/authenticated).
  Found by the steward-report review slice before the merge.
- **[supabase] Prove a gated Edge Function live without moving the secret: call it FROM the DB with pg_net.**
  `net.http_post(..., headers := jsonb_build_object('x-plan-id', (select <secret> ...)))`, then read `net._http_response`,
  projecting only safe fields. The capability never reaches the transcript, the shell or a commit. Cloud shells cannot reach
  `*.supabase.co` (egress 403), so this is also the only live path from a cloud Builder.
- **[supabase] A connector DELETE can time out on the confirmation step in an unattended cloud run (#94450 pattern).** Do not
  retry. If the goal is "stop showing it", make a non-destructive UPDATE that achieves it (here: moving `run_at` outside the read
  window), and give the guarded delete to Mark.
- **[press] A press-native private page with no data store of its own can borrow a tool's capability**
  (`PressGate.guard({page:'card-scout.html'})`). It needs no keyring entry (T7-exempt, like access.html) and adds no new secret
  or Mark step. Record the coupling in docs/spec.md → Tenants: rotating the borrowed key moves access with it.

## arc/marquee-wings-monitor (2026-10-12)

- **A monitor must not trust the agent's own "ok".** `last_ok_at` was refreshed by `skipped` ticks, so a dead scan
  looked healthy. Health = last REAL work (ok runs / real output) + an expected cadence; status is computed server-side.
- **Watch the watcher from outside.** agent-watch (pg_cron) alerts; a GitHub Action independently fails if agent-watch is
  stale. A notifier scoped by an env filter (`AGENT_APP: giving`) silently ignored every other app for weeks.
- **Silent state changes must be stamped notified**, or an "alert owed but undelivered" check fires forever.
- **Check-in notes are public** on agent-health.html — counts only, never amounts/names/providers.
- **Marquee owns card naming** (`LABELS`, T9). pages.json title = tab title only; never edit it to rename a card.
- **Supabase connector cancels `drop … if exists` in cloud sessions too** (pop-up auto-cancel, #94450) — write new
  objects without defensive drops.
- **Postgres checks function EXECUTE as the CALLER, even inside a definer-owned view.** A public view that calls a helper
  needs anon EXECUTE on it (and on anything it calls). Test public views as anon with `select *`, never `count(*)` —
  column pruning skips the function and hides the 401.
- **Never let per-call options replace auth headers** (`Object.assign({headers}, opts)` lets opts.headers win). Mocks must
  refuse writes without the real auth shape, or this class of bug passes every test.
- **A scoped Supabase token needs Auth Config RW + Project Settings RW** to PATCH `/config/auth`.
- **Gmail spam-files a brand-new sender** (Winston) until Mark marks Not spam + adds a contact/filter.

## arc/safari-ui (2026-10-13)

- **@playwright/test hands every browser type the running project's launchOptions** — a test that calls `webkit.launch()`
  inside a project with a chromium `executablePath` fails to launch and (if guarded) silently SKIPS. Pass
  `executablePath: webkit.executablePath()` explicitly. [tag: testing]
- **A 44px tap box need not change the look:** make the control the 44px box (`isolation:isolate`) and draw the old pill on
  `::before` with `z-index:-1`; offset with negative margins. The ui-audit measures the element box, so a pseudo-element
  hit area alone does not count. [tag: ui]
- **Never touch `src/gate.js` / `src/family-gate.js` for a press-page fix** — it drifts every tenant's vendored copy (T3 RED).
  Use a page-level `html #press-gate …` / `html #family-gate …` override; a tenant wave moves it into the module. [tag: tenants]
- **ui-audit states share one context per width×scheme** — wipe storage once per page before each state's seed, or a session
  from an earlier state leaks into a "locked" one. Playwright's LAST-registered matching route wins: register catch-alls first. [tag: testing]
- **`"${arr[@]}"` on an empty array under `set -u` dies on bash < 4.4 (macOS /bin/bash 3.2)** — use `${arr[@]+"${arr[@]}"}`. [tag: bash]

## arc/quiet-alerts (2026-10-13)

- **Alert on duration, not on transition.** A watcher that fires on every state change turns schedule drift into noise; store
  the episode start (`bad_since`) and alert once when it crosses the threshold. A failed delivery must leave the episode
  un-alerted so the next tick retries. [tag: monitoring] (2026-10-13)
- **"Skipped" is not one thing.** Card Scout logs `skipped` for every no-input tick (hash `h-811c9dc5` = empty input); only
  that exact marker means "checked, nothing to do". Opt agents in per row (`idle_is_work`), never count all skips. [tag: monitoring] (2026-10-13)
- **Patch a live view from `pg_get_viewdef`, not from a repo copy** — string-replace inside a DO block and assert the patch
  count, so later in-place fixes to the view are never reverted. [tag: supabase] (2026-10-13)
- **Scheduled-task notification channels can't be changed from a session** (update_trigger has no notifications field) — Mark
  sets them in the task's Edit dialog under the collapsed **Advanced settings**. [tag: council] (2026-10-13)
- **Compare paths a script prints about itself against `realpath`.** Node resolves the main module symlink-free, so a test built
  on `mkdtemp` passes on Linux and fails on macOS (`/var` → `/private/var`). [tag: testing] (2026-10-14)

## arc/chrome-route-press (2026-10-20)

- **A press full gauntlet needs every tenant repo + council as a sibling clone.** Without them tenants-check T2/T4/T8 report
  missing-repo FAILs that say nothing about the change; with them (8 tenants + council) it ran 76/0/24. Dispatch press arcs
  with the tenant repos attached. [tag: testing] (2026-10-20)

## arc/publish-vantage-onboarding-tour (2026-10-21)

- **Apply a big generated row as a diff, not a re-paste.** A ~100 KB `press_catalog` body went through `execute_sql` as 13
  `replace()` hunks computed from the live version's source (each anchor unique, replayed locally to the exact target), inside
  one UPDATE guarded by the stored before-sha AND the computed after-sha — a transcription slip cannot land. Probe with a
  no-op guarded UPDATE first to see whether the connector's destructive pop-up will fire. [tag: supabase] (2026-10-21)
- **A generated catalog row tracks council MAIN, not the order's commit.** When council main has moved past the order's
  `press-content.sql` commit (and `build.mjs --check` is current), apply main's version — it carries the ordered change and
  nothing stale; say the deviation in the evidence. [tag: publish] (2026-10-21)
- **Trust a staged patch over its prose.** vantage's staged-press .md named NotesEditor/TagPopover hashes that the patch (and
  a fresh rebuild) did not carry — compare the rebuild to the patch file byte-for-byte, and note stale prose in evidence.
  [tag: publish] (2026-10-22)
- **A publish that adds a page also adds its card-labels WANT pair and its own ICONS glyph** in the same press change —
  LABELS alone leaves `test/card-labels.spec.mjs` red ("exactly the served set"), and reusing a sibling's glyph trips "two
  cards share an icon". [tag: press] (2026-10-22)

## perth rebuild publish (2026-10-24)

- **A cloud session cannot see Mac files or chat attachments.** `~/Downloads` and `/mnt/user-data/uploads` were both empty;
  deliver an inbox file to a cloud press session by pushing it to a branch (or PR) and verifying the blob by `git hash-object`.
  [tag: press] (2026-10-24)
- **A page rename touches three places, not one.** pages.json (tab title), index.html LABELS (card wording) and any spec that
  pins the old title (`test/perth-title.spec.mjs`) — an order that names only pages.json leaves the portal card and a test stale.
  [tag: press] (2026-10-24)
- **Card title must differ from the tab title, and the icon must be unique.** card-labels enforces both; reusing a sibling's
  glyph or copying pages.json's title onto the card is red. access.html APP_NAMES must equal the LABELS card title
  (access-names unit) and access-admin asserts it too — a card rename touches index.html, access.html and three specs.
  [tag: press] (2026-10-24)
- **No straight apostrophe in LABELS / APP_NAMES titles.** Both parsers read single-quoted strings (`title:'…'`, and
  APP_NAMES via `'`→`"` JSON); use the typographic ’. [tag: press] (2026-10-24)

## family-wing-invites (2026-11-01)

- **`create_user:false` + no `auth.users` row ⇒ GoTrue 422 "Signups not allowed for otp".** An allow-list row
  (`press_access_people`) is not an account: a first-time person can never get a code until something creates their auth
  user. The only path is the admin-gated `access-invite` function; doc §5 used to say "add the row, then send the link" —
  wrong for anyone new. [tag: press] (2026-11-01)
- **Put the lock before the first service-role call and test that order.** `invite.mjs` verifies the JWT, then
  `press_access_is_admin()` as the caller, and only then touches the service role; the stub-fetch test asserts a
  non-admin's call log contains no service key and no admin-users request. [tag: press] (2026-11-01)
- **Stamp `invited_at` only when the mail went.** Stamping on a failed send would 429 the very retry the page offers.
  [tag: press] (2026-11-01)
- **pg_cron keeps every run forever, and nothing here can index it.** `cron.job_run_details` grew to 80k rows (one
  minutely job = 1,440/day) and the monitor view read it on every call until anon hit the 3 s timeout. It is owned by
  `supabase_admin`, so `postgres` can DELETE but cannot add an index: bound it with `cron-history-prune`
  (`db/20261115_cron_history_prune.sql`) and read it per job, never sorted whole. [tag: press] [tag: supabase] (2026-11-15)
- **A view patched by string replacement has no db/ source — capture it before rewriting it.** v3 was built from
  `pg_get_viewdef(…, true)` (md5-checked against live) with only one CTE changed, a guard refusing a drifted live view,
  and the capture kept as `db/…_rollback.sql`; the proof of "same values" was one statement comparing `to_jsonb` md5s of
  the live view and the new SELECT (one `now()`). [tag: press] [tag: supabase] (2026-11-15)

## monitor-view-runs-branch (2026-11-15)

- **An inlined CTE chain re-runs a STABLE SQL function once per textual use — and EXPLAIN never shows it.** `g → s →
  SELECT` were each referenced once, so Postgres inlined them and `press_agent_last_due()` (~2 ms) ran ~20× per calendar
  item through every `eff_due` / `status` reference. Same expressions: 113 ms inlined, 21 ms with `g AS MATERIALIZED`.
  Look for expensive functions under a CTE before blaming the scans. [tag: press] [tag: supabase] (2026-11-15)
- **Per-key LATERAL over an unindexable table multiplies seq scans.** v3 read `cron.job_run_details` once per job (7 ×
  25k rows); aggregating it once by `jobid` in a MATERIALIZED CTE and combining per item (max of maxes, sum of counts)
  is one scan. LATERAL pays only when each lookup can use an index. [tag: supabase] (2026-11-15)
- **Benchmark candidates in ONE statement on this project.** Separate EXPLAIN ANALYZE reads of the same live view swung
  317 → 1,831 ms; comparing `clock_timestamp()` around each candidate, interleaved (v3, v4, v3) in one read-only statement,
  gives a fair ratio and the md5 same-values proof in the same `now()`. Through the connector: `begin read only; …;
  commit;` returns only the last result, and a PREPAREd statement does not survive to the next call. [tag: supabase] (2026-11-15)
- **`AbortSignal.timeout()`'s timer is unref'd.** A child-process test whose only pending work is a fake hung fetch exits 13
  (unsettled top-level await) before the timeout fires; hold the loop open in the test (a real hung request keeps its
  socket). [tag: press] (2026-11-15)
- **A tier split that fails to load is an outage, not "empty".** The lobby normalised a null `spaces.json` to two empty
  wings, so a one-host network failure (raw CDN down, GitHub API up — plane Wi-Fi) painted every wing page public, and the
  bad split was then cached. Any read that decides what is hidden must validate (non-empty `personal`) and THROW to the
  error/cache path; never cache an unvalidated split. Test it by blocking only that one URL. [tag: press] (2026-11-20)
- **A reskin is proven visual-only by hashing what it must not touch.** `test/rally.test.mjs` strips only the render
  functions and a marked `display-only` block from the page script and compares the rest byte-for-byte with the
  published base — a reviewer reads one green line instead of diffing the data layer. Cloud sessions cannot reach Google
  Fonts (egress): specs block it (proving the fallback), and an evidence screenshot serves the same faces from npm
  `@fontsource` through `page.route`, outside the repo. [tag: press] (2026-12-19)
- **Store outbox files in IndexedDB as ArrayBuffers, not Blobs.** WebKit refuses Blob values in IndexedDB in ephemeral
  sessions (Playwright's contexts, Safari private tabs), so a Blob-based outbox silently loses queued photos on reload.
  `rally.html` stores `{data: ArrayBuffer, type}` and rebuilds the Blob on load. Also: Playwright's WebKit route does not
  expose XHR Blob request bodies (`postDataBuffer()` is empty) — assert uploads by headers + the written row. [tag: press] (2026-12-20)
- **Never hide content above a focused field on focus.** A `:has(:focus)` collapse re-shows on blur, so the next tap lands
  ~150 px off its target (the rally search → "By zone" tap missed in WebKit). Let decorative bands scroll away under a
  sticky bar instead. Image slots: probe with `new Image()` and draw the `<img>` only after it decodes — never a broken
  image. [tag: press] (2026-12-21)

## bookshelf (2026-12-30)

- **Adding a press-native family page touches more than the four registries.** Besides pages / spaces / tenants.json and
  LABELS + ICONS: access.html `APP_NAMES`, the carrier lists in `tools/inline-vault.mjs` and `test/family-gate.test.mjs`,
  `PHONE_SPECS` in playwright.config.mjs, the `test` list in package.json, docs/favicons.md; and in council the snag
  registry, its snag-inlet copy and the id list in `test/snag-registry.test.mjs`. [tag: press] (2026-12-30)
- **A staged council patch lands in a PUBLIC repo.** Leave the generated catalog files out (the chat rebuilds them) and cut
  the context to one line, or the patch publishes private neighbours. [tag: press] (2026-12-30)
