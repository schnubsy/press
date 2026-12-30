# bookshelf — STAGED deploys (the chat completes them at verify)

## A. The database — BEFORE the merge

Nothing below has been applied by the Builder. **Order matters:** the access row must exist before the merge publishes
the page. Without step 1 the live page tells everyone, Mark included, that they have no access; without step 2, everyone but
Mark (it fails closed, no leak).

Project `eepjhpyziczrxvirczio`. No Edge Function, no secret, no destructive statement.

| # | What | Proof the chat records |
|---|---|---|
| 1 | Apply `db/20261230_bookshelf.sql` from the PR head with the Supabase connector (`apply_migration`, name `bookshelf`). It grants `delete` to `service_role`, so the connector may show its confirm pop-up; nothing is deleted. | the read-back queries at the foot of the file, each with its expected value |
| 2 | Switch Barb on (Mark's go is in the order: "the chat switches Barb on after the apply"). `<reader>` = her address in `press_access_people`; never write it to the repo. | the statement returns exactly 1 row |
| 3 | Security advisor | `anon_security_definer_function_executable` lists no `press_bookshelf_*` function |
| 4 | Mark's merge button → GitHub Pages publishes | live 200 and `git hash-object bookshelf.html` == the blob on main |
| 5 | Optional first library fill: `docs/runbooks/bookshelf-update.md` | — |

Step 2 (replace `<reader>` when running, not in the file):

```sql
update public.press_access_grants set active = true, revoked_at = null
 where page = 'bookshelf.html' and email = '<reader>' returning page, active;
```

## B. Council — after the press merge

Apply `docs/evidence/bookshelf-staged-council.patch` (its header has the steps), merge council, then two deployer requests:

| # | What | Proof |
|---|---|---|
| 6 | `press-content.sql` → the ecosystem catalog row (council `catalog.md` → Upkeep) | receipt `ok: true` + the body hash equals the file's `Read-back` line |
| 7 | Edge Function `snag-inlet`: its bundled registry copy gained the bookshelf row, so a snag about the page finds press | receipt `ok: true`, `ezbr_sha256` changed, `verify_jwt` false as allowlisted |

## Rollback
Revert the merge (removes the page and its card), then run `db/20261230_bookshelf_rollback.sql`: it switches the page off
for everyone and removes nothing.
