// arc/marquee-wings-monitor slice 1 — the marquee owns card naming (RULE, Mark 2026-10-12).
// Hermetic. Serves the REAL index.html with the REAL pages.json + spaces.json and proves, on every
// surface a card shows (public landing, unlocked private wing, signed-in family wing):
//   • each card's pink kicker (.k) + white title (h3) come from the LABELS map — the eleven renamed pairs
//     render exactly, and pages.json titles (tab titles) never override them;
//   • the filename line is gone (no .fn anywhere);
//   • every served page wears its own glyph (no two cards share an icon).
// PRESS_SHOT_DIR=<dir> also writes landing/private/family screenshots at 1280 + 390 (slice evidence).
import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const INDEX = readFileSync(join(ROOT, 'index.html'), 'utf8');
const PAGES = JSON.parse(readFileSync(join(ROOT, 'pages.json'), 'utf8'));
const SPACES = JSON.parse(readFileSync(join(ROOT, 'spaces.json'), 'utf8'));

// The ten renamed cards (Mark, 2026-10-12) — kicker / title — plus the four kept as they were.
const WANT = {
  'optimo.html':        ['Day planner', 'Optimo'],
  'app-lab.html':       ['Prototypes', 'App Lab'],
  'catalog.html':       ['Everything Mark runs', 'Ecosystem catalog'],
  'rebate-radar.html':  ['cashback',                        'Rebate Radar'],
  'perth.html':         ['Moving to Perth', 'Brandon’s List'],
  'halvsies.html':      ['Splitting the Bill', 'Halvsies'],
  'cardsharp.html':     ['Gift Card Tracker', 'Cardsharp'],
  'thrift-shop.html':   ['Deals', 'Thrift Shop'],          // thrift-shop rename (2026-10-14)
  'access.html':        ['User Access Management', 'Family Wing Access'],
  'retirement.html':    ['Financial Planning', 'Retirement Projector'],
  'giving.html':        ['Charitable Donations', 'Giving Tracker'],
  'fsa.html':           ['Medical Expenses', 'FSA Claims Tracker'],
  'council-guide.html': ['Agentic Capabilities Prospectus', 'The Council'],
  'remit.html':         ['Family Transfers', 'Remit'],
  'kayley.html':        ['Checklist', 'Kayley · 2-Week Upskilling Plan'],
  'eagle-path.html':    ['Checklist', "Brandon's Eagle Path · Saturday Check-In"],
  'agent-health.html':  ['System Health', 'Agent Monitor'],
  'steward.html':       ['Environment Reports', 'Steward'],   // arc/steward-report (2026-10-12)
  'thrift-shop-redesign.html': ['Design review', 'Thrift Shop Redesign'],   // arc/thrift-shop-redesign-card-label (2026-10-22)
  'pnw-loop.html':      ['Family Trip · Nov 2026', 'Pacific Northwest Loop'],
  'rally.html':         ['Family Game · Dec 2026', 'Christmas Rally'],   // published 2026-12-19 (5740509) with no row here — red on main; added in arc/rally-midnight   // the served page had no row here (red on press main a9dcc88; fixed in the cardsharp own-origin patch)
  'rally-plan.html':    ['Family Game · Dec 2026', 'Rally Plan'],   // arc/rally-plan (2026-12-19)
  'rally-album.html':   ['Family Game · Dec 2026', 'Rally Album'],   // arc/rally-album (2026-12-22)
};
const personal = SPACES.personal || [], family = SPACES.family || [];
// a pages.json entry with `parent` (e.g. a prototype → app-lab.html) gets NO card on any surface (optimo had one,
// 2026-10-14 → 2026-11-28)
const carded = (fs) => fs.filter((f) => !(PAGES[f] && PAGES[f].parent));
const PUBLIC = carded(Object.keys(PAGES).filter((f) => !personal.includes(f) && !family.includes(f)));

const now = Date.now();
const VAULT = { keyring: { v: 1, apps: {} }, unlockedAt: now, expiresAt: now + 7 * 864e5, vaultId: 'labels-probe' };
const FAM = { access_token: 'header.payload.sig', refresh_token: 'refresh-xyz', expires_at: now + 3600e3, email: 'brandon@family.test', name: 'Brandon' };

let server, base;
test.beforeAll(async () => {
  server = createServer((req, res) => {
    if (req.url === '/' || req.url.startsWith('/index.html') || req.url.startsWith('/?')) { res.writeHead(200, { 'content-type': 'text/html' }); res.end(INDEX); return; }
    res.writeHead(404); res.end('not found');
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://localhost:${server.address().port}`;
});
test.afterAll(async () => { await new Promise((r) => server.close(r)); });

async function routes(context) {
  await context.route('https://api.github.com/**', (route) => {
    if (route.request().url().includes('/contents/archive')) return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    const body = [...Object.keys(PAGES), 'index.html'].map((name) => ({ type: 'file', name }));
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });
  await context.route('https://raw.githubusercontent.com/**', (route) => {
    const u = route.request().url();
    if (u.endsWith('/spaces.json')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(SPACES) });
    if (u.endsWith('/pages.json')) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(PAGES) });
    route.fulfill({ status: 404, body: 'nf' });
  });
  await context.route('**/rest/v1/**', (r) => r.fulfill({ status: r.request().method() === 'GET' ? 200 : 201, contentType: 'application/json', body: '[]' }));
  await context.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  await context.addInitScript(([v, f]) => {
    try { localStorage.setItem('press:vault:v1', v); localStorage.setItem('press:vault:enrolled', '1'); localStorage.setItem('press:family:v1', f); } catch (e) {}
  }, [JSON.stringify(VAULT), JSON.stringify(FAM)]);
}

const VIEWS = [
  { name: 'landing', url: '/', files: PUBLIC },
  { name: 'private', url: '/?view=personal', files: carded(personal) },
  { name: 'family', url: '/?view=family', files: carded(family) },
];

for (const v of VIEWS) {
  test(`${v.name}: every card shows its LABELS kicker + title, no filename line`, async ({ page, context }) => {
    await routes(context);
    await page.goto(base + v.url);
    await expect(page.locator('.tw-card')).toHaveCount(v.files.length);
    for (const f of v.files) {
      const [kicker, title] = WANT[f];
      const card = page.locator(`.tw-card[data-file="${f}"]`);
      const re = new RegExp('^' + kicker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\s*new)?$');   // the newest card also carries the "new" pill
      await expect(card.locator('.k'), `${f} kicker`).toHaveText(re);
      await expect(card.locator('h3'), `${f} title`).toHaveText(title);
    }
    await expect(page.locator('.fn')).toHaveCount(0);
    await expect(page.locator('body')).not.toContainText('.html');   // no filename anywhere on the surface
  });
}

test('the eleven renamed pairs are exactly the served set, and every served page has its own icon', async ({ page, context }) => {
  await routes(context);
  expect(Object.keys(WANT).sort()).toEqual(Object.keys(PAGES).sort());   // one label per served page
  const icons = {};
  for (const v of VIEWS) {
    await page.goto(base + v.url);
    await expect(page.locator('.tw-card')).toHaveCount(v.files.length);
    for (const f of v.files) icons[f] = await page.locator(`.tw-card[data-file="${f}"] .ticon`).innerHTML();
  }
  const generic = await page.evaluate(() => ICONS['Page']);
  for (const [f, svg] of Object.entries(icons)) expect(svg, `${f} uses the generic page glyph`).not.toBe(generic);
  expect(new Set(Object.values(icons)).size, 'two cards share an icon').toBe(Object.keys(icons).length);
});

test('pages.json titles stay tab titles — they never reach a card the label map names', async ({ page, context }) => {
  await routes(context);
  await page.goto(base + '/?view=family');
  await expect(page.locator('.tw-card[data-file="app-lab.html"] h3')).toHaveText('App Lab');
  await expect(page.locator('body')).not.toContainText(PAGES['optimo.html'].title);   // "optimo · Day planner"
  await expect(page.locator('body')).not.toContainText(PAGES['perth.html'].title);    // "Brandon · Australia"
});

// optimo arc cleanup-apples-shift (2026-11-28): optimo graduated out of the App Lab — its own Family Wing card
test('family wing (signed in): optimo has its own card ("Optimo"), the App Lab card is present', async ({ page, context }) => {
  expect(PAGES['optimo.html'].parent, 'pages.json optimo.html has no parent').toBeUndefined();
  expect(family, 'optimo.html stays in spaces.json family (its gate + grant key are unchanged)').toContain('optimo.html');
  await routes(context);
  await page.goto(base + '/?view=family');
  await expect(page.locator('.tw-card[data-file="app-lab.html"]')).toHaveCount(1);
  await expect(page.locator('.tw-card[data-file="optimo.html"]')).toHaveCount(1);
  await expect(page.locator('.tw-card[data-file="optimo.html"] h3')).toHaveText('Optimo');
  await expect(page.locator('.tw-card')).toHaveCount(carded(family).length);
});

if (process.env.PRESS_SHOT_DIR) {
  for (const vp of [{ n: 'desktop', w: 1280, h: 900 }, { n: 'mobile', w: 390, h: 844 }]) {
    test(`evidence screenshots (${vp.n})`, async ({ page, context }) => {
      await routes(context);
      await page.setViewportSize({ width: vp.w, height: vp.h });
      for (const v of VIEWS) {
        await page.goto(base + v.url);
        await expect(page.locator('.tw-card')).toHaveCount(v.files.length);
        await page.waitForTimeout(400);
        await page.screenshot({ path: join(process.env.PRESS_SHOT_DIR, `marquee-wings-slice-1-${v.name}-${vp.n}.png`), fullPage: true });
      }
    });
  }
}

// snag-train-2026-11 slice 3 (#30) — the FSA card reads as MEDICAL, not "add": its glyph is the stethoscope (LABELS
// rework, 2026-10-12, replaced the 2026-09-22 medical cross). Pin it: the label names `stethoscope`, the rendered svg IS
// that glyph (a curved tube + chest-piece circle), and it is not a plus/cross made of two straight strokes.
test('#30 the FSA card glyph is the stethoscope, not a plus', async ({ page, context }) => {
  await routes(context);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base + '/?view=personal');
  const card = page.locator('.tw-card[data-file="fsa.html"]');
  await expect(card).toHaveCount(1);
  expect(await page.evaluate(() => LABELS['fsa.html'].icon)).toBe('stethoscope');
  const svg = await card.locator('.ticon').innerHTML();
  const norm = (x) => x.replace(/<(path|circle)([^>]*)\/>/g, '<$1$2></$1>');   // innerHTML serialises self-closing tags
  expect(svg).toBe(norm(await page.evaluate(() => ICONS['stethoscope'])));
  expect(svg, 'a chest-piece circle').toMatch(/<circle\b/);
  expect(svg, 'curved tubing (arc commands)').toMatch(/a\d/i);
  const plusLike = /M12 5v14|M5 12h14|M12 \d+v\d+.*M\d+ 12h\d+/;
  expect(svg, 'not a plus / cross').not.toMatch(plusLike);
  await card.screenshot({ path: join(ROOT, 'docs', 'evidence', 'snag-train-2026-11-slice-3-fsa-glyph-390.png') });
});
