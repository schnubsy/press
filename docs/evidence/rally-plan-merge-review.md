# arc/rally-plan — D1 merge review
Lane: Standard

| Round | Reviewed head | Reviewer | Result |
|---|---|---|---|
| 1 | 19087f9 | fresh-context sub-agent (diff + work order + committed evidence; re-ran nothing) | no 🔴 · 5 🟡 · 3 🟢 |

## Round 1 findings (🟡 → Issue, not fixed in-arc)
1. 🟡 A tick refetch that started before a write can land after it and show the old state until the next refetch.
2. 🟡 Two fast taps on one item send two POSTs with no server-side ordering guarantee.
3. 🟡 The Now marker ignores cfg.end (stays on the last row until midnight).
4. 🟡 The work-order text in the branch history (ARC.md, commit 3ec7326) names the theme example and zone keys — not codes, missions or rows; keep such examples out of public ARC text (squash-merge drops it from main's history).
5. 🟡 A tick re-renders the page, so keyboard / VoiceOver focus leaves the tapped row.
🟢 lock() keeps the zone filter · 🟢 previous-arc evidence removed on purpose · 🟢 evidence matches the done-criteria.
