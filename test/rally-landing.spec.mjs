// rally.html — arc/rally-landing: the Twelve Days landing (code gate) + the title band on team home / judge overview.
// Look only: the same hermetic fakes as rally.spec.mjs (PLACEHOLDER rows, fake codes — never the real game); the art
// slots assets/rally/{hero,title}.webp are 404 unless a test serves a generated gradient PNG (no real photos).
import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const HTML = readFileSync(fileURLToPath(new URL('../rally.html', import.meta.url)));
let server, base;
test.beforeAll(async () => {
  server = createServer((req, res) => {
    if (/^\/rally\.html/.test(req.url)) { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(HTML); }
    res.writeHead(404); res.end();
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = 'http://127.0.0.1:' + server.address().port + '/rally.html';
});
test.afterAll(() => server && server.close());

function art(w, h) {                       // a synthetic red→green→navy gradient standing in for Mark's render
  const p = new PNG({ width: w, height: h });
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4, t = y / h;
    p.data[i] = Math.round(200 * (1 - t) + 20 * t); p.data[i + 1] = Math.round(60 + 120 * Math.sin(Math.PI * t)); p.data[i + 2] = Math.round(60 + 90 * (x / w)); p.data[i + 3] = 255;
  }
  return PNG.sync.write(p);
}
const HERO = art(108, 192), TITLE = art(192, 82);

const T1 = 'teamtest11', J = 'judgetest99', G = 'TST', GAME = 'rally:g:test';
function seed() {
  const rows = [
    [GAME, G + '.cfg', { title: 'config', extras: { title: 'Placeholder game', fullCarol: 50, latePerMin: 2, flairCap: 30, rules: ['Lorem rule'],
      days: { '1': 'Lorem gift' }, media: { bucket: 'rallytest', prefix: 'test' },
      zones: [{ code: 'ZA', name: 'Zone Alpha', note: 'Lorem note alpha', parking: 'Lorem lot A' }, { code: 'ZB', name: 'Zone Beta', note: 'Lorem note beta', parking: 'Lorem lot B' }] } }],
    [GAME, G + '.m.1_1', { title: 'Lorem single', category: '1', week: 'ZA', position: 1, extras: { num: '1.1', text: 'Lorem photo of a thing.', proof: 'Photo', pts: 10 } }],
    [GAME, G + '.m.2_1', { title: 'Lorem judged', category: '2', week: 'ZB', position: 2, extras: { num: '2.1', text: 'Lorem judged text.', judged: 20, base: 5, answer: 'any' } }],
    ['rally:t:' + T1, G + '.t.' + T1 + '.meta', { title: 'Team Alpha', extras: { role: 'team', game: GAME, G, name: 'Team Alpha' } }],
    ['rally:j:' + J, G + '.j.meta', { title: 'judges', extras: { role: 'judge', game: GAME, G, name: 'Judges', teams: [{ code: T1, name: 'Team Alpha', sync: 'rally:t:' + T1 }] } }],
  ];
  return new Map(rows.map(([sid, id, r]) => [id, { item_id: id, sync_id: sid, status: null, category: null, week: null, position: null, updated_at: '2026-12-21T23:00:00Z', ...r }]));
}
const likeRe = p => new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
async function rig(page, { withArt = false, hang = false } = {}) {
  const st = { db: seed(), errors: [], art: [] };
  page.on('pageerror', e => st.errors.push(String(e)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => hang ? undefined : r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.route('**/assets/rally/*.webp', r => {
    const u = r.request().url(); st.art.push(u.split('/').pop());
    if (hang) return undefined;
    if (!withArt) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, contentType: 'image/png', body: /hero/.test(u) ? HERO : TITLE });
  });
  await page.route('**/rest/v1/press_tasks**', async route => {
    const req = route.request(), sid = req.headers()['x-plan-id'], u = new URL(req.url());
    if (req.method() === 'POST') return route.fulfill({ status: 201, body: '' });
    const like = likeRe(decodeURIComponent(u.searchParams.get('item_id').replace(/^like\./, '')));
    const rows = [...st.db.values()].filter(r => r.sync_id === sid && like.test(r.item_id)).sort((a, b) => (a.position ?? 1e9) - (b.position ?? 1e9));
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rows) });
  });
  await page.route('**/storage/v1/object/**', r => r.fulfill({ status: 200, contentType: 'image/png', body: TITLE }));
  return st;
}
const noHScroll = async page => expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
const smallTargets = page => page.evaluate(() => [...document.querySelectorAll('#app button, #app input, #app select, #app textarea')]
  .filter(e => e.offsetParent !== null).map(e => e.getBoundingClientRect()).filter(r => r.width < 44 || r.height < 44).length);
const settle = page => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
const EV = 'docs/evidence/rally-landing-';

for (const withArt of [false, true]) {
  test('rally landing: the Twelve Days gate at 360 / 390 / 768 ' + (withArt ? 'with hero.webp' : 'drawn only (hero.webp missing)'), async ({ page }) => {
    const st = await rig(page, { withArt });
    for (const [w, h] of [[360, 740], [390, 844], [768, 1024]]) {
      await page.setViewportSize({ width: w, height: h });
      await page.goto(base);
      await expect(page.locator('#go')).toHaveText('Start');
      await expect(page.locator('#app input')).toHaveCount(1);                                   // the one code field, same ids
      await expect(page.locator('h1')).toHaveAttribute('aria-label', '2026 Gubb Family Christmas Rally');
      await expect(page.locator('.rsub')).toHaveText('The Twelve Days Rally · 5 to 8 pm');
      await expect(page.locator('.ring .gift')).toHaveCount(0);                               // classy pass: no clip-art ring, no motif row
      await expect(page.locator('.rmotifs, .rbg .scene')).toHaveCount(0);
      const n = await page.locator('.rbg .spk > *').count(); expect(n).toBeGreaterThan(20); expect(n).toBeLessThanOrEqual(40);
      if (withArt) { await expect(page.locator('.rbg.has-art .artimg img')).toHaveCount(1); await expect(page.locator('.rbg .artimg img')).toHaveCSS('opacity', '0.75'); }
      else { await expect.poll(() => st.art.length).toBeGreaterThan(0); await settle(page); await expect(page.locator('.artimg img')).toHaveCount(0); }   // never a broken image
      // the frosted panel and the title sit inside the viewport; the Start button is reachable without scrolling on a phone
      const go = await page.locator('#go').boundingBox(); expect(go.y + go.height).toBeLessThanOrEqual(h + (w === 360 ? 60 : 0));
      await noHScroll(page); expect(await smallTargets(page)).toBe(0);
      await page.screenshot({ path: EV + 'slice-1-gate-' + w + (withArt ? '-art' : '') + '.png' });
    }
    // the gate still signs in exactly as before
    await page.fill('#code', T1); await page.click('#go');
    await expect(page.locator('.team')).toHaveText('Team Alpha');
    expect(st.errors).toEqual([]);
  });
}

test('rally landing: the title paints at once — fonts and the hero image never block it (both held open)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const st = await rig(page, { hang: true });
  const t0 = Date.now();
  await page.goto(base, { waitUntil: 'commit' });
  await page.locator('h1 .rl').waitFor({ state: 'visible', timeout: 1000 });
  await page.locator('#code').waitFor({ state: 'visible', timeout: 1000 });
  expect(Date.now() - t0).toBeLessThan(1000);
  await expect.poll(() => st.art.length).toBeGreaterThan(0);                                   // the hero request is still open…
  await expect(page.locator('.artimg img')).toHaveCount(0);                                     // …and nothing waits on it
  expect(st.errors).toEqual([]);
});

test('rally landing: reduced motion stops every animation; a hidden tab pauses them', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await rig(page);
  await page.goto(base);
  await expect(page.locator('.spk b').first()).toBeAttached();
  const play = () => page.evaluate(() => [...document.querySelectorAll('.spk b, .spk i, .gift')].map(e => getComputedStyle(e).animationPlayState));
  expect(new Set(await play())).toEqual(new Set(['running']));
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
  expect(new Set(await play())).toEqual(new Set(['paused']));
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  expect(new Set(await play())).toEqual(new Set(['running']));
  // only transform / opacity are ever animated (GPU-cheap)
  const kf = await page.evaluate(() => [...document.styleSheets].filter(s => !s.href).flatMap(s => [...s.cssRules]).filter(r => r.type === 7)
    .flatMap(r => [...r.cssRules].flatMap(k => [...k.style]).filter(p => p !== 'transform' && p !== 'opacity')));
  expect(kf).toEqual([]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const names = await page.evaluate(() => [...document.querySelectorAll('.spk b, .spk i, .gift')].map(e => getComputedStyle(e).animationName));
  expect(new Set(names)).toEqual(new Set(['none']));
  await page.screenshot({ path: EV + 'slice-1-gate-reduced-motion.png' });
});

for (const withArt of [false, true]) {
  test('rally title band: team home + judge overview at 390 ' + (withArt ? 'with title.webp' : 'drawn only (title.webp missing)') + '; slim bar on zones, judge tabs and while typing', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    const st = await rig(page, { withArt });
    await page.goto(base); await page.fill('#code', T1); await page.click('#go');
    await expect(page.locator('.team')).toHaveText('Team Alpha');
    await expect(page.locator('.tband')).toHaveCount(1);
    await expect(page.locator('.tband .ttl')).toContainText('Christmas Rally');
    await expect(page.locator('.tband .tgifts')).toHaveCount(0);
    if (withArt) await expect(page.locator('.tband.has-art .artimg img')).toHaveCount(1);
    else { await expect.poll(() => st.art.filter(a => a === 'title.webp').length).toBeGreaterThan(0); await settle(page); await expect(page.locator('.artimg img')).toHaveCount(0); }
    const band = await page.locator('.tband').boundingBox(); expect(band.height).toBeLessThanOrEqual(160);
    const z = await page.locator('.zcard').first().boundingBox(); expect(z.y + z.height).toBeLessThanOrEqual(844);   // first zone card still above the fold
    await noHScroll(page); expect(await smallTargets(page)).toBe(0);
    await page.screenshot({ path: EV + 'slice-2-team-390' + (withArt ? '-art' : '') + '.png' });
    // typing: the band never collapses mid-tap (a blur would move every target) — it scrolls away; the slim bar is sticky
    expect(await page.locator('.tband').evaluate(e => getComputedStyle(e).position)).not.toBe('sticky');
    await page.fill('#q', 'lorem'); const q0 = (await page.locator('#q').boundingBox()).y;
    await page.fill('#q', ''); await page.click('button[data-by="day"]');
    await expect(page.locator('.dayh').first()).toBeVisible(); expect((await page.locator('#q').boundingBox()).y).toBe(q0);
    await page.click('button[data-by="zone"]');
    expect(await page.locator('#top').evaluate(e => getComputedStyle(e).position)).toBe('sticky');
    await page.click('.zcard[data-zone="ZA"]');
    await expect(page.locator('#m-1_1')).toBeVisible(); await expect(page.locator('.tband')).toHaveCount(0);   // zone page: the slim bar
    await page.click('button[data-act="home"]'); await expect(page.locator('.tband')).toHaveCount(1);
    // judges
    await page.click('button[data-act="lock"]'); await page.fill('#code', J); await page.click('#go');
    await expect(page.locator('.team')).toContainText("The Judges' Table");
    await expect(page.locator('.cols .panel')).toHaveCount(1);
    await expect(page.locator('.tband')).toHaveCount(1);
    if (withArt) await expect(page.locator('.tband.has-art .artimg img')).toHaveCount(1);
    await noHScroll(page); expect(await smallTargets(page)).toBe(0);
    await page.screenshot({ path: EV + 'slice-2-judge-390' + (withArt ? '-art' : '') + '.png' });
    await page.click('button[data-jt="review"]'); await expect(page.locator('.tband')).toHaveCount(0);
    expect(st.errors).toEqual([]);
    await ctx.close();
  });
}
