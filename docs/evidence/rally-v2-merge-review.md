# rally-v2 — merge review (D1)
Lane: Standard

| Round | Reviewed head | Result |
|---|---|---|
| 1 | 62d07d5 | 🔴 1 (a poll redraw while the iOS photo/video sheet is open drops the pick) · 🟡 5 · 🟢 7 — fixed in 963e1d9 |
| 2 | 963e1d9 | no 🔴 · 🟡 6 · 🟢 6 — 🟡s filed as Issue #75 (at the Standard cap) |
| post-cap fix | 8cb1404 | NOT reviewed (budget spent): close gauntlet run 1 RED → card status repaint after a queued write lands (3 lines in `flushQ`) + two designed wraps named in test/ui-audit.config.mjs. Specs re-run; gauntlet run 2 GREEN on 8cb1404. |

Gates on the final code head 8cb1404: gauntlet GREEN (unit · inline check · iphone-webkit · desktop 158 passed, 0 flaky ·
ui-audit rally + rally-plan 11 states × 5 widths × 2 schemes, 0 defects) — docs/evidence/rally-v2-close-gauntlet.txt.
Run 1 (RED, on 963e1d9): desktop 1 flaky (card stuck on "Saving…") + ui-audit 22 wrap (zone card, feed row). Sentry: secrets scan of the diff 0 hits; real-code /
real-sync-id scan 0 hits.
Exemption inventory: ui-audit designed wraps 4 of 4 named (.row .line, .todo .ttext, .zcard .zname/.znote, .feed .fx).
The picker-hold guard (round-1 🔴 fix) is verified by reading only — Playwright cannot reproduce the iOS detach.

Reviewed head: 963e1d9
Verdict: no 🔴
