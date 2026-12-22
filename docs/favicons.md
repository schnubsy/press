# press — favicon register

Every page published to the Marquee carries an icon. No page ships with the browser's
default grey globe. The rule lives in the council press instrument
(`skills/hand/references/press.md` → **Favicon**); this file is the register.

## House standard

A 64x64 SVG, inlined as a `data:image/svg+xml;base64,...` in `<link rel="icon">`,
placed immediately after `<meta name="page-title">` (or after `</title>` when the page
has no page-title meta). No external asset — the single-file rule holds.

```
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs><linearGradient id="g" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="{ACCENT-A}"/><stop offset="1" stop-color="{ACCENT-B}"/>
  </linearGradient></defs>
  <rect width="64" height="64" rx="14" fill="{GROUND}"/>
  <g transform="translate(8 8) scale(2)" fill="none" stroke="url(#g)"
     stroke-width="{2.6-3.4}" stroke-linecap="round" stroke-linejoin="round">
    {GLYPH — authored in a 24x24 Feather box}
  </g>
</svg>
```

- **Ground** = the page's own dark background colour. **Accents** = the page's own two
  brand colours, as a `userSpaceOnUse` gradient running corner to corner.
- **Glyph** = one idea, Feather/Lucide grade, legible at 16px. Three strokes or fewer
  wherever possible. Reuse the portal's ICON REGISTRY glyph (`index.html`) when one fits;
  simplify it if it turns to mush at 16px.
- **`<meta name="theme-color">`** is set alongside, to the page's *real* background —
  light pages get their light value, not the icon ground.
- **Assets lane:** a page that already ships a purpose-built PWA icon set
  (`<name>-assets/icon.svg` + `icon-192.png` + `icon-180.png` + manifest) keeps it.
  Never overwrite a bespoke set with the inline standard. Reference: `giving.html`.

## Register

| File | Page | Ground | Accents | Glyph | Lane |
|---|---|---|---|---|---|
| `index.html` | The Marquee | `#100C1E` | `#B7A8FF → #E7A6C7` | gradient **M** chevron | inline |
| `agent-health.html` | Agent Health | `#100C1E` | `#57C79A → #B7A8FF` | activity / pulse line | inline |
| `council-guide.html` | The Council | `#0B0D11` | `#E0C271 → #C6A24B` | crown | inline |
| `eagle-path.html` | Brandon's Eagle Path | `#15181C` | `#5AA9F0 → #8FC6A8` | summit / mountain | inline |
| `giving.html` | Giving Tracker | `#14110F` | `ember ramp #F0B072 → #D98A4E` | flame on a ledger line | **assets** (`giving-assets/`, PWA set) |
| `halvsies.html` | Halvsies | `#0E1114` | `#7C5CFF → #FF6B5E` | circle split in half | inline |
| `kayley.html` | Kayley · Upskilling Plan | `#100C1E` | `#8E7BE8 → #E7A6C7` | three ascending bars | inline |
| `retirement.html` | Retirement Projection | `#0F1618` | `#7BC0AC → #E0BD8F` | rising line | inline |
| `fsa.html` | FSA Claims | `#14161A` | `#00A3E0` (cyan) + `#E6E9ED` needle | gauge dial + needle | inline (flat, no gradient — Apparatus Gauge) |
| `thrift-shop.html` | Thrift Shop | `#0E1220` | `#4FC38A → #E0BD8F` | shopping bag + price-drop chevron | inline |
| `cardsharp.html` | Cardsharp | `#12132A` | `#2EC5E8` (cyan) + `#F4F6FB` chip | gift card: stripe + chip | inline (flat, rounded-square ground) |
| `perth.html` | Brandon · Australia | `#1A1D1E` | `#4FB08C → #D9A857` | tick | inline |
| `steward.html` | Steward | `#0F1513` | `#7BC8A4 → #E0C271` | wrench (Feather "tool") | inline |
| `pnw-loop.html` | Pacific Northwest Loop | `#11181B` | `#7CC2AD → #E7A26F` (the page's moss → cedar day colours) | compass (Feather "compass") | inline |
| `rally.html` | Christmas Rally | `#0D1230` | `#E8D3A2` (champagne, flat — the Midnight Programme accent; arc/rally-midnight) | flag (Feather "flag") | inline |
| `rally-plan.html` | Rally plan | `#0D1230` | `#E8D3A2` (champagne, flat — the Midnight Programme accent; arc/rally-plan) | clipboard (Feather "clipboard") | inline |
| `rally-album.html` | Rally Album | `#0D1230` | `#E8D3A2` (champagne, flat; arc/rally-album) | image (Feather "image") | inline |
| `rebate-radar.html` | Rebate Radar | `#100C1E` | `#FF7A5C → #E7A6C7` (the extension's coral → marquee rose) | price tag (Feather "tag") | inline (source `rebate-radar:web/favicon.svg`) |

## Glyph paths (24x24 box)

| File | Path | Stroke |
|---|---|---|
| `index.html` | `<path d="M3.5 19.5V4.5l8.5 9.5 8.5-9.5v15"/>` | 3.4 |
| `agent-health.html` | `<polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/>` | 2.6 |
| `council-guide.html` | `<path d="M3 19 4.6 7.2l4.7 4.6L12 4.5l2.7 7.3 4.7-4.6L21 19z"/>` | 2.6 |
| `eagle-path.html` | `<path d="M2.5 19.5 9.5 6.5l4.2 7 2.6-4 5.2 10z"/>` | 2.6 |
| `halvsies.html` | `<circle cx="12" cy="12" r="9"/><line x1="12" y1="3" x2="12" y2="21"/>` | 2.6 |
| `kayley.html` | `<line x1="5" y1="19" x2="5" y2="15"/><line x1="12" y1="19" x2="12" y2="11"/><line x1="19" y1="19" x2="19" y2="6"/>` | 3.0 |
| `retirement.html` | `<polyline points="3 18 9.5 11.5 13.5 15.5 21 6"/>` | 2.8 |
| `thrift-shop.html` | `<path d="M24 23v-3a8 8 0 0 1 16 0v3"/><path d="M15 23h34l-2.5 28h-29z"/><path d="M25 34l7 7 7-7"/>` (64 viewBox) | 5 |
| `cardsharp.html` | `<rect x="9" y="17" width="46" height="30" rx="5"/>` (filled; 64 viewBox) | fill |
| `perth.html` | `<path d="M17 33.5 27.5 44 47 21"/>` | 7.5 |
| `steward.html` | `<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>` | 2.8 |
| `pnw-loop.html` | `<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>` | 2.6 |
| `rally.html` | `<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>` | 2.8 |
| `rally-plan.html` | `<path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/>` | 2.8 |
| `rally-album.html` | `<rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/>` | 2.8 |
| `rebate-radar.html` | `<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>` | 3.0 |

## Verify before publish

1. `grep -c 'rel="icon"' <file>` returns exactly `1`.
2. The data URI base64-decodes to well-formed SVG.
3. Render at **16x16** and look at it. Never judge the 64px version — detail that reads
   at 64 disappears at 16.
