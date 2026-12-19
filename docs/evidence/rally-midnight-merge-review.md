# rally-midnight — merge review (D1)

Lane: Standard

| Round | Head | Reviewer | 🔴 | 🟡 | Outcome |
|---|---|---|---|---|---|
| 1 | c2aee25 | fresh-context sub-agent (diff + ARC block 82bc133 + committed evidence; re-ran nothing) | 0 | 7 | no 🔴 — then the close gauntlet on c2aee25 was RED (ui-audit 320px overflow/clip/wrap on the rally views; card-labels.spec missing rally.html) → fix f7fcdcd |
| 2 | f7fcdcd | NEW fresh-context sub-agent (commit f7fcdcd only; re-ran nothing) | 0 | 3 | no 🔴 — close gauntlet on f7fcdcd still RED: ui-audit `clip` ×10, `label.btn.photo` 100px content in a 97px box (the hidden file input's default WebKit margin; fix `.photo input{margin:0}`) |


Non-🔴 findings (10 across both rounds) → Issue #71 (one entry each). Exemption inventory: the behaviour guard covers the
whole page script except 5 render functions + the display-only block (missionCard, renderTeam, renderJudge, renderGate,
sumHtml) — those were read line-by-line by both reviewers instead.
Gates on the final code head f7fcdcd: gauntlet RED — unit 🟢 · build 🟢 · iphone-webkit 🟢 · desktop 🟢 · ui-audit (rally) 🔴
clip ×10 (`label.btn.photo`, 3 px). Review cap reached (`review-budget.mjs --next-round` exit 1) ⇒ DRAFT PR, stop for Mark.

Verdict: no 🔴
Reviewed head: f7fcdcd
