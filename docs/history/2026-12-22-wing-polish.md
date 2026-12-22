- **2026-12-22 · quick/wing-polish (Quick):** marquee cards compressed (79 → 56 px, gaps 14 → 8, archive card and loading
  placeholder to match; the two wing doors unchanged) · the Family Wing title inside the wing keeps its door's teal
  (`h2.tw-title.fam`; private wing stays violet → rose) · App Lab: "← Family Wing" link top left + compact cards (buttons on
  the title row, ~310 → ~170 px). App Lab source = vantage `quick/app-lab-compact` (`web/press/app-lab.template.html`);
  only `app-lab.html` re-rendered here, no prototype touched. Proof: 230 unit, 40 desktop, 11 iPhone WebKit; App Lab spec
  13/13 in vantage. Rollback: revert the merge (previous blobs: see `git log` on index.html / app-lab.html).
