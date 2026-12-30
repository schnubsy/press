# bookshelf — merge review (D1)
Lane: Full

| Round | Reviewed head | Result |
|---|---|---|
| 1 | 799f873 | 🔴 1 (a Want already carried out was never read again, so a hold that came ready would not be borrowed though the page promises it) · 🟡 4 · 🟢 3 |
| 2 | 32ebfc7 | no 🔴 · 🟡 4 · 🟢 2 — then close gauntlet run 1 RED (ui-audit: "One book is ready for you" and "Opening round" wrapped at 320 px; plus the tenant gate) |
| 3 | 2fe7448 | no 🔴 · 🟡 2 · 🟢 3 — runbook items filed as Issue #93; the other 🟡 is the branch-history note below |

Reviewers: a fresh sub-agent per round; none wrote the change.

Gates on the final code head 2fe7448 — docs/evidence/bookshelf-close-gauntlet.txt (full run 2; run 1 on 32ebfc7 was RED on two 320px wraps):
- 🟢 unit 242/242 (0 skipped, incl. the live SQL half on local Postgres) · inline check · iphone-webkit 77 · desktop 172, 0 flaky · ui-audit bookshelf 80 surfaces, 0 defects
- 🟡 db read-back PARTIAL: the migration is staged, so there is nothing live to read back yet (bookshelf-staged-deploy.md, A)
- 🔴 tenant (tenants-check) RED, with exactly main's 28 FAILs and none for bookshelf.html: 27 are the nine tenant repos, outside this session's GitHub scope (T2–T4); 1 is rally-album.html, which has no council registry row (T8). BLOCKED here, so the PR is a draft.
- Sentry: secrets scan of the diff, 0 hits; every address in it is a made-up test one; the only key is the publishable one already in the shared gate.

Exemption inventory: ui-audit, one group of this page's selectors is exempt from the wrap check only (.book .t / .a / .blurb / .plain / .tag span: book copy meant to wrap). axe is not in press's gauntlet; a one-off run at 390 + 1280 is in bookshelf-slice-2-page.txt. Real covers were never loaded here (cover host not reachable), nor was a real iPhone used.

Branch history: earlier commits on this public branch (57cedc4 to 799f873) carry two example library names, "Houston" and "Harris County", in test and runbook samples. Gone from the final files; a merge keeps them in history.

Reviewed head: 2fe74486033dde1e6ed6c87414baee68b77d9033
Verdict: no 🔴
