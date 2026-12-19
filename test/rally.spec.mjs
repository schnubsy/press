// rally.html — Midnight Programme reskin (arc/rally-midnight). Hermetic: the page is served from 127.0.0.1, Supabase is
// an in-memory fake holding INVENTED rows (never the real game), and Google Fonts is blocked so the fallback stack is what
// renders — the page must work without its fonts. Screens behind a code are driven, never screenshotted here.
import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../rally.html', import.meta.url)));
let server, base;
test.beforeAll(async () => {
  server = createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/html' }); res.end(HTML); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = 'http://127.0.0.1:' + server.address().port + '/rally.html';
});
test.afterAll(() => server && server.close());

const now = Date.now(), iso = ms => new Date(ms).toISOString();
function seed() {
  const g = 'rally:TEST', t = 'rally:TEST:t:11', j = 'rally:TEST:j:22';
  const rows = [
    [g, 'TEST.cfg', { title: 'config', extras: { title: 'Test game', start: iso(now - 3600e3), end: iso(now + 3600e3), open: true,
      days: { '4': 'Four Test Birds' }, zones: { A: 'Zone A', B: 'Zone B' }, rules: ['Rule one', 'Rule two'] } }],
    [g, 'TEST.m.4_1', { title: 'Invented single', category: '4', week: 'A', position: 1, extras: { num: '4.1', text: 'Invented text.', proof: 'Photo', pts: 10 } }],
    [g, 'TEST.m.4_2', { title: 'Invented counter', category: '4', week: 'B', position: 2, extras: { num: '4.2', text: 'Count things.', each: 2, max: 5 } }],
    [g, 'TEST.m.4_3', { title: 'Invented sealed call', category: '4', week: 'ANY', position: 3, extras: { num: '4.3', locked: true, judged: 20 } }],
    [g, 'TEST.m.S1', { title: 'Invented judged', category: 'S', week: 'ANY', position: 4, extras: { num: 'S1', text: 'Judged.', judged: 20 } }],
    [t, 'TEST.t.11.meta', { title: 'Team Test', status: 'team', extras: {} }],
    [t, 'TEST.t.11.c.4_1', { title: '4.1', status: 'claimed', extras: { n: 1, at: iso(now - 600e3), photo: false } }],
    [j, 'TEST.j.meta', { title: 'judges', status: 'judge', extras: { teams: [{ pin: '11', name: 'Team Test' }] } }],
    [j, 'TEST.j.calls', { title: 'calls', status: 'calls', extras: { '4_3': 'Invented call text.' } }],
  ];
  return new Map(rows.map(([sid, id, r]) => [id, { item_id: id, sync_id: sid, status: null, category: null, week: null, position: null, updated_at: iso(now), ...r }]));
}
const likeRe = p => new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');

async function rig(page) {
  const db = seed(), posts = [];
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await page.route('**/rest/v1/press_tasks**', async route => {
    const req = route.request(), sid = req.headers()['x-plan-id'], u = new URL(req.url());
    if (req.method() === 'POST') {
      const row = JSON.parse(req.postData()); posts.push(row);
      if (row.sync_id !== sid) return route.fulfill({ status: 403, body: '' });
      db.set(row.item_id, { ...(db.get(row.item_id) || {}), ...row });
      return route.fulfill({ status: 201, body: '' });
    }
    const like = likeRe(decodeURIComponent(u.searchParams.get('item_id').replace(/^like\./, '')));
    const rows = [...db.values()].filter(r => r.sync_id === sid && like.test(r.item_id)).sort((a, b) => (a.position ?? 1e9) - (b.position ?? 1e9));
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rows) });
  });
  return { db, posts };
}
async function noHScroll(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}
async function smallTargets(page) {
  return page.evaluate(() => [...document.querySelectorAll('#app button, #app label.btn, #app input, #app select, #app summary')]
    .filter(e => e.offsetParent !== null)
    .map(e => { const r = e.getBoundingClientRect(); return { t: (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 30), w: r.width, h: r.height }; })
    .filter(r => r.w < 44 || r.h < 44));
}

for (const width of [360, 390]) {
  test(`rally gate at ${width}px: Midnight Programme title, champagne field + button, no horizontal scroll, works without fonts`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await rig(page);
    await page.goto(base);
    await expect(page.locator('h1')).toHaveText('The Twelve Days');
    await expect(page.locator('h1 em')).toHaveText('Days');
    await expect(page.locator('.ribbon-rule')).toHaveCSS('width', '44px');
    expect((await page.locator('#code').boundingBox()).height).toBeGreaterThanOrEqual(56);
    expect((await page.locator('#go').boundingBox()).height).toBeGreaterThanOrEqual(54);
    await expect(page.locator('#go')).toHaveCSS('background-color', 'rgb(232, 211, 162)');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(13, 18, 48)');
    await noHScroll(page);
    expect(await smallTargets(page)).toEqual([]);
    await page.fill('#code', 'x'); await page.click('#go');
    await expect(page.locator('#err')).toHaveText('That code needs two parts, like WORD-1234.');
  });
}

test('rally team view: wall labels, Day chapters, header ribbon; claims still sync with the same row shape', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { posts } = await rig(page);
  await page.goto(base + '#TEST-11');
  await page.waitForSelector('.card');
  await expect(page.locator('.team')).toHaveText('Team Test');
  await expect(page.locator('.chapter h2').first()).toHaveText('Day the Fourth');
  await expect(page.locator('.chapter p').first()).toHaveText('Four Test Birds');
  await expect(page.locator('.chapter h2').nth(1)).toHaveText('Stocking fillers');
  await expect(page.locator('.card .num').first()).toHaveText('No. 4.1');
  await expect(page.locator('.card.done .claimed')).toHaveCount(1);
  await expect(page.locator('.stats')).toContainText('1 of 4 claimed');
  await expect(page.locator('.progress i')).toHaveAttribute('style', 'width:25%');
  await noHScroll(page);
  expect(await smallTargets(page)).toEqual([]);
  expect((await page.locator('button[data-act="inc"]').boundingBox()).height).toBeGreaterThanOrEqual(52);
  await page.click('button[data-act="inc"][data-k="4_2"]');
  await page.waitForFunction(() => document.querySelector('#sync').textContent === 'Saved');
  const p = posts.at(-1);
  expect(Object.keys(p).sort()).toEqual(['extras', 'item_id', 'page', 'status', 'sync_id', 'title', 'updated_at']);
  expect(p).toMatchObject({ page: 'rally', sync_id: 'rally:TEST:t:11', item_id: 'TEST.t.11.c.4_2', title: '4.2', status: 'claimed', extras: { n: 1, photo: false } });
  await expect(page.locator('.stats')).toContainText('2 of 4 claimed');
  await page.click('button[data-act="grp"][data-v="zone"]');
  await expect(page.locator('.chapter h2').first()).toHaveText('Zone A');
});

test("rally judge view: The Judges' Table, wax-seal panel, 48px audit toggles, Roman-numeral reveal", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const { posts } = await rig(page);
  await page.goto(base + '#TEST-22');
  await page.waitForSelector('.tabs');
  await expect(page.locator('.team')).toHaveText("The Judges' Table");
  await page.click('.tabs .chip:nth-child(1)');
  await page.waitForSelector('#jsum');
  await expect(page.locator('.seal')).toHaveCount(1);
  expect(await page.locator('.seal').evaluate(e => getComputedStyle(e, '::before').borderRadius)).toBe('50%');
  const yn = await page.locator('.yn button').first().boundingBox();
  expect(Math.round(yn.width)).toBe(48); expect(Math.round(yn.height)).toBe(48);
  expect((await page.locator('.thumb').first().boundingBox()).width).toBe(56);
  await noHScroll(page);
  expect(await smallTargets(page)).toEqual([]);
  await page.click('button[data-aud="ok"][data-k="4_1"]');
  await expect(page.locator('button[data-aud="ok"][data-k="4_1"]')).toHaveCSS('background-color', 'rgb(232, 211, 162)');
  expect(posts.at(-1)).toMatchObject({ sync_id: 'rally:TEST:t:11', item_id: 'TEST.t.11.c.4_1', status: 'ok' });
  await page.click('.tabs .chip:nth-child(3)');
  await expect(page.locator('.res .rn').first()).toHaveText('I');
  await expect(page.locator('.res .big').first()).toHaveText('10');
  await noHScroll(page);
});
