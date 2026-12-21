# rally-landing — merge review (D1)
Lane: Standard
Reviewed head: 11ff032

| Round | Reviewer | Head | Result |
|---|---|---|---|
| 1 | fresh sub-agent (diff + order + evidence only) | 1a56a6f | 🔴 gate sub-line hard-coded "5 to 8 pm"; the game's data ends 19:00 (late points after 7) — teams could read it as 8 pm |
| fix | builder | 11ff032 | sub-line → "The Twelve Days Rally · Christmas 2026" (no clock time — times stay data); re-ran ONLY test/rally-landing.spec.mjs: 6 passed (docs/evidence/rally-landing-fix-r1.txt) |
| 2 | new fresh sub-agent | 11ff032 | fix confirmed; no 🔴 |

Standing 🟡 (cosmetic, not blocking tonight):
- The title band (and its twinkle) is rebuilt on each 20 s poll like the rest of #app — animations restart; no layout shift.
- Order said the band "collapses while typing"; built instead to scroll away under the sticky slim bar (hiding on focus made taps miss by ~150 px — caught by the existing spec). Mark's call whether that is acceptable.
- Gate uses backdrop-filter over a fixed animated layer — possible jank on older iPhones while the keyboard is open.
- Sub-line no longer states a time (order text was "5 to 8 pm") — Mark's call.

Gates on the final code head 11ff032: gauntlet LANE=standard PRIMARY=iphone-webkit VIEWS=rally — GREEN, exit 0
(docs/evidence/rally-landing-close-gauntlet.txt: unit, build, 165 specs iphone-webkit, desktop smoke, ui-audit rally).
Sentry: secrets scan of the diff (key/token patterns) — 0 hits. No dependency or data-flow change.

Verdict: no 🔴
