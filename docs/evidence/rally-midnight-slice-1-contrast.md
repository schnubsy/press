# rally-midnight slice 1 — contrast table (computed)

WCAG 2.x relative-luminance contrast, computed by node from the :root tokens in rally.html (sRGB, no rounding before the ratio).
Threshold: 4.5:1 for all text (the order asks ≥4.5:1 everywhere, including large Didone text).

| Text \ ground | bg #0D1230 | surface #161C40 | raise #1D2450 |
|---|---|---|---|
| ink (ivory) #F5EFE3 | 16.00:1 ✅ | 14.39:1 ✅ | 12.91:1 ✅ |
| gold (champagne) #E8D3A2 | 12.45:1 ✅ | 11.20:1 ✅ | 10.05:1 ✅ |
| muted (mist) #A9AEC8 | 8.35:1 ✅ | 7.51:1 ✅ | 6.74:1 ✅ |
| red #E98A80 | 7.34:1 ✅ | 6.60:1 ✅ | 5.92:1 ✅ |
| green #8FD6AE | 10.82:1 ✅ | 9.73:1 ✅ | 8.73:1 ✅ |

| Pair | Ratio |
|---|---|
| ink-on-gold #0D1230 on gold #E8D3A2 (primary buttons, pressed chips, active ✓/✕) | 12.45:1 ✅ |
| muted placeholder #A9AEC8 on bg #0D1230 (code field) | 8.35:1 ✅ |
| red #E98A80 on bg — #err, Waiting for signal | 7.34:1 ✅ |
| green #8FD6AE on bg — Saved | 10.82:1 ✅ |

Non-text: the 3px progress ribbon (gold on track #262C5A) = 8.97:1; button outline #3A4180 on bg = 1.96:1 (decorative edge — every outlined button also carries ivory text ≥ 4.5:1).

**Lowest text pair: 5.92:1 — every text pair passes 4.5:1.**
