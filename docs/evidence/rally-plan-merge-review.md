# arc/rally-plan — D1 merge review
Lane: Standard

| Round | Reviewed head | Reviewer | Result |
|---|---|---|---|
| 1 | 19087f9 | fresh-context sub-agent (diff + work order + committed evidence; re-ran nothing) | no 🔴 · 5 🟡 · 3 🟢 |
| 2 | 1d7aa71 | NEW fresh-context sub-agent, after the close gauntlet run 1 went RED (ui-audit wrap 10 on the to-do row text) | no 🔴 · 1 🟡 |

## Round 1 findings (🟡 → Issue, not fixed in-arc)
1. 🟡 A tick refetch that started before a write can land after it and show the old state until the next refetch.
2. 🟡 Two fast taps on one item send two POSTs with no server-side ordering guarantee.
3. 🟡 The Now marker ignores cfg.end (stays on the last row until midnight).
4. 🟡 The work-order text in the branch history (ARC.md, commit 3ec7326) names the theme example and zone keys — not codes, missions or rows; keep such examples out of public ARC text (squash-merge drops it from main's history).
5. 🟡 A tick re-renders the page, so keyboard / VoiceOver focus leaves the tapped row.
🟢 lock() keeps the zone filter · 🟢 previous-arc evidence removed on purpose · 🟢 evidence matches the done-criteria.

## Round 2 (fix 1d7aa71 — `.todo .ttext` named as a designed wrap in test/ui-audit.config.mjs)
🟢 a real designed exception: whole-row checkbox button, variable plan text that must wrap; wrapOk skips only the wrap check (touch / clip / overflow stay gated).
🟡 wrapOk is shared across pages — a future page reusing `.todo .ttext` would be exempt too; tighten to `.todo[role=checkbox] .ttext` (Issue).

## Gates on the final code head 1d7aa71
- Close gauntlet run 2: GREEN, exit 0 — docs/evidence/rally-plan-close-gauntlet.txt (unit · inline build · 153 specs on iphone-webkit + desktop, 0 flaky · ui-audit rally-plan 50 surfaces). Run 1 (19087f9) RED: docs/proof/rally-plan-gauntlet-run1-red.txt.
- Sentry: secrets scan of `git diff origin/main...1d7aa71` — no secret; only hits are the already-public publishable key (identical to rally.html's) and the word service_role in test names inside the gauntlet log.

Reviewed head: 1d7aa71
Verdict: no 🔴
