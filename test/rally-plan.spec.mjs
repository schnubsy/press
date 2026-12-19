// rally-plan.html — the judges' plan (arc/rally-plan). Hermetic: the page is served from 127.0.0.1, Supabase is an
// in-memory fake holding PLACEHOLDER rows only (lorem text, fake code TEST-99 — never the real game), and Google Fonts is
// answered with an empty sheet so the fallback stack is what renders.
import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const HTML = readFileSync(fileURLToPath(new URL('../rally-plan.html', import.meta.url)));
let server, base;
test.beforeAll(async () => {
  server = createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/html' }); res.end(HTML); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = 'http://127.0.0.1:' + server.address().port + '/rally-plan.html';
});
test.afterAll(() => server && server.close());

const PLAN = {
  v: 1, title: 'Placeholder plan', date: 'Monday placeholder', story: 'Lorem ipsum story line.',
  glance: ['Glance one', 'Glance two', '<img src=x onerror="window.__x=1">'],
  tonight: [{ t: '4:30 pm', what: 'Lorem arrive', us: true }, { t: '5:00 pm', what: 'Lorem start', call: true },
    { t: '6:00', what: 'Lorem middle' }, { t: '7:00 pm', what: 'Lorem end' }],
  calls: 'Lorem calls note.',
  route: { zones: [{ name: 'Zone Alpha', has: 'Lorem shops', check: 'Lorem check' }, { name: 'Zone Beta', has: 'Lorem park', check: 'Lorem check two' }],
    parking: 'Lorem parking', bounds: 'Lorem bounds' },
  stations: [
    { name: 'Station One', day: '1', where: 'Lorem where', open: '5–6', game: 'Lorem game', score: 'Lorem score', snack: 'Lorem snack', also: 'Lorem also' },
    { name: 'Station Two', day: '2', where: 'Lorem where two', open: '6–7', game: 'Lorem game two', score: 'Lorem score two', snack: 'Lorem snack two', also: '' }],
  stationNotes: ['Lorem station note'], scoring: ['Lorem score line one', 'Lorem score line two'],
  rules: ['Lorem rule one', 'Lorem rule two'], roles: 'Lorem roles.',
  judgeNotes: { riddles: ['Lorem riddle answer'], spares: 'Lorem spares' },
  todo: [{ id: 'a1', when: 'Saturday', text: 'Lorem todo one' }, { id: 'a2', when: 'Saturday', text: 'Lorem todo two' },
    { id: 'b1', when: 'Sunday night', text: 'Lorem todo three' }, { id: 'c1', when: 'Monday', text: 'Lorem todo four' }],
  done: { c1: true },
};
function seed() {
  const g = 'rally:TEST', t = 'rally:TEST:t:11', j = 'rally:TEST:j:99';
  const rows = [
    [g, 'TEST.cfg', { title: 'config', extras: { title: 'Placeholder game', start: '2026-12-21T17:00:00-06:00', end: '2026-12-21T19:00:00-06:00',
      days: { '1': 'Placeholder gift one', '2': 'Placeholder gift two' }, zones: { AA: 'Zone Alpha', BB: 'Zone Beta', ANY: 'Anywhere' } } }],
    [g, 'TEST.m.1_1', { title: 'Placeholder single', category: '1', week: 'AA', position: 1, extras: { num: '1.1', text: 'Lorem text.', proof: 'Photo', pts: 15 } }],
    [g, 'TEST.m.1_2', { title: 'Placeholder counter', category: '1', week: 'BB', position: 2, extras: { num: '1.2', text: 'Count lorem.', each: 10, max: 3, bonus: 25, window: '5:30–6:00' } }],
    [g, 'TEST.m.2_1', { title: 'Placeholder judged', category: '2', week: 'AA', position: 3, extras: { num: '2.1', judged: 60 } }],
    [g, 'TEST.m.2_2', { title: 'Placeholder held', category: '2', week: 'ANY', position: 4, extras: { num: '2.2', locked: true, hidden: 40 } }],
    [g, 'TEST.m.S1', { title: 'Placeholder info', category: 'S', week: 'ANY', position: 5, extras: { num: 'S1', info: true, text: 'Info only.' } }],
    [t, 'TEST.t.11.meta', { title: 'Team Placeholder', status: 'team', extras: {} }],
    [j, 'TEST.j.meta', { title: 'judges', status: 'judge', extras: { teams: [{ pin: '11', name: 'Team Placeholder' }] } }],
    [j, 'TEST.j.calls', { title: 'calls', status: 'calls', extras: { '2_2': 'Placeholder held-back text.' } }],
    [j, 'TEST.j.plan', { title: 'plan', status: 'plan', extras: PLAN }],
    [j, 'TEST.j.todo.a2', { title: 'a2', status: 'done', extras: {} }],
  ];
  return new Map(rows.map(([sid, id, r]) => [id, { item_id: id, sync_id: sid, status: null, category: null, week: null, position: null, updated_at: '2026-12-19T12:00:00Z', ...r }]));
}
const likeRe = p => new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');

// The fake: GET filters by x-plan-id (as RLS does); POST upserts (403 if the row's sync_id is not the header's).
// rig.down = true makes every request fail at the network; rig.failWrites = true makes POSTs answer 500.
async function rig(page) {
  const st = { db: seed(), posts: [], gets: 0, down: false, failWrites: false, errors: [] };
  page.on('console', m => { if (m.type() === 'error') st.errors.push(m.text()); });
  page.on('pageerror', e => st.errors.push(String(e)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.route('**/rest/v1/press_tasks**', async route => {
    if (st.down) return route.abort('internetdisconnected');
    const req = route.request(), sid = req.headers()['x-plan-id'], u = new URL(req.url());
    if (req.method() === 'POST') {
      const row = JSON.parse(req.postData()); st.posts.push({ row, url: req.url(), prefer: req.headers()['prefer'], sid });
      if (st.failWrites) return route.fulfill({ status: 500, body: '' });
      if (row.sync_id !== sid) return route.fulfill({ status: 403, body: '' });
      st.db.set(row.item_id, { ...(st.db.get(row.item_id) || {}), ...row });
      return route.fulfill({ status: 201, body: '' });
    }
    st.gets++;
    const like = likeRe(decodeURIComponent(u.searchParams.get('item_id').replace(/^like\./, '')));
    const rows = [...st.db.values()].filter(r => r.sync_id === sid && like.test(r.item_id)).sort((a, b) => (a.position ?? 1e9) - (b.position ?? 1e9));
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rows) });
  });
  return st;
}
async function signIn(page, code = 'TEST-99') {
  await page.fill('#code', code); await page.click('#go');
}
async function noHScroll(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}
async function smallTargets(page) {
  return page.evaluate(() => [...document.querySelectorAll('#app button, #app a[href], #app input')]
    .filter(e => e.offsetParent !== null)
    .map(e => { const r = e.getBoundingClientRect(); return { t: (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 30), w: r.width, h: r.height }; })
    .filter(r => r.w < 44 || r.h < 44));
}
const TABS = [['tonight', 'Tonight', 'Lorem arrive'], ['missions', 'Missions', 'Placeholder counter'], ['route', 'Route', 'Lorem parking'],
  ['stations', 'Stations', 'Lorem snack two'], ['scoring', 'Scoring', 'Lorem score line two'], ['rules', 'Rules', 'Lorem roles.'], ['todo', 'To-do', 'Lorem todo four']];

for (const width of [360, 390, 768, 1280]) {
  test(`rally-plan at ${width}px: sign in, every tab by tap, no horizontal scroll, 44px targets, no console errors`, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    const st = await rig(page);
    await page.goto(base);
    await expect(page.locator('h1')).toHaveText('The Plan');
    await noHScroll(page);
    await signIn(page);
    await expect(page.locator('#view')).toHaveAttribute('data-tab', 'tonight');
    expect(page.url()).not.toContain('TEST');                                    // the code never enters the URL
    for (const [id, label, text] of TABS) {
      await page.click(`.tabbar a[href="#${id}"]`);
      await expect(page.locator('#view')).toHaveAttribute('data-tab', id);
      await expect(page.locator(`.tab[aria-current="page"]`)).toHaveText(label);
      await expect(page.locator('#view')).toContainText(text);
      expect(new URL(page.url()).hash).toBe('#' + id);
      await noHScroll(page);
      expect(await smallTargets(page)).toEqual([]);
    }
    expect(await page.locator('.tabbar').evaluate(e => getComputedStyle(e.closest('.top')).position)).toBe('sticky');
    expect(st.errors).toEqual([]);
  });
}

test('rally-plan: each tab opens by hash; a remembered code skips the gate; Lock clears it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await rig(page);
  await page.goto(base);
  await signIn(page);
  await page.waitForSelector('#view');
  expect(await page.evaluate(() => localStorage.getItem('press:rally-plan:code'))).toBe('"TEST-99"');
  for (const [id, , text] of TABS) {
    await page.goto(base + '#' + id);
    await expect(page.locator('#view')).toHaveAttribute('data-tab', id);
    await expect(page.locator('#view')).toContainText(text);
  }
  await page.evaluate(() => { location.hash = 'route'; });
  await expect(page.locator('#view')).toHaveAttribute('data-tab', 'route');
  await page.click('button[data-act="lock"]');
  await expect(page.locator('#code')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('press:rally-plan:code'))).toBeNull();
});

test('rally-plan: a team code, an unknown code and a one-part code are all refused', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await rig(page);
  await page.goto(base);
  for (const code of ['TEST-11', 'NOPE-1234', 'TEST']) {
    await signIn(page, code);
    await expect(page.locator('#err')).toHaveText("That code doesn't open the plan.");
    await expect(page.locator('#view')).toHaveCount(0);
  }
  expect(await page.evaluate(() => localStorage.getItem('press:rally-plan:code'))).toBeNull();
});

test('rally-plan: no signal shows "Can\'t reach the plan — check signal" with Retry, and Retry recovers', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  const st = await rig(page);
  await page.goto(base);
  st.down = true;
  await signIn(page);
  await expect(page.locator('#app')).toContainText("Can't reach the plan — check signal");
  await expect(page.locator('#retry')).toBeVisible();
  st.down = false;
  await page.click('#retry');
  await expect(page.locator('#view')).toContainText('Lorem arrive');
});

test.describe('the game evening (America/Chicago)', () => {
  test.use({ timezoneId: 'America/Chicago' });
  test('rally-plan Tonight: story, glance, Us / Call tags, the Now marker on the current row; markup renders as text', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 820 });
    await page.clock.setFixedTime(new Date('2026-12-21T18:10:00-06:00'));
    await rig(page);
    await page.goto(base);
    await signIn(page);
    await expect(page.locator('#view h1')).toHaveText('Placeholder plan');
    await expect(page.locator('.story')).toHaveText('Lorem ipsum story line.');
    await expect(page.locator('.tl')).toHaveCount(4);
    await expect(page.locator('.tl').nth(0).locator('.tag.us')).toHaveText('Us');
    await expect(page.locator('.tl').nth(1).locator('.tag.call')).toHaveText('Call');
    await expect(page.locator('.tl.now')).toHaveCount(1);
    await expect(page.locator('.tl.now .what')).toContainText('Lorem middle');
    await expect(page.locator('#view')).toContainText('<img src=x onerror="window.__x=1">');
    expect(await page.locator('#view img').count()).toBe(0);
    expect(await page.evaluate(() => window.__x)).toBeUndefined();
    await page.screenshot({ path: 'docs/evidence/rally-plan-tonight-390.png' });   // placeholder fixture only
  });
  test('rally-plan Tonight on another day has no Now marker', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 820 });
    await page.clock.setFixedTime(new Date('2026-12-19T18:10:00-06:00'));
    await rig(page);
    await page.goto(base);
    await signIn(page);
    await expect(page.locator('.tl')).toHaveCount(4);
    await expect(page.locator('.tl.now, .tag.now')).toHaveCount(0);
  });
});

test('rally-plan Missions: Day groups, points shapes, held-back text, zone filter + count, totals, judge notes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await rig(page);
  await page.goto(base + '#missions');
  await signIn(page);
  await expect(page.locator('.totals')).toHaveText('5 missions (4 scored) · up to 170 points on offer');
  await expect(page.locator('h2.day')).toHaveText(['Day 1 · Placeholder gift one', 'Day 2 · Placeholder gift two', 'Stocking fillers']);
  const pts = await page.locator('.mrow .pts').allTextContents();
  expect(pts).toEqual(['15', '10 each, up to 3 (+25 all)', 'up to 60, judged', 'hidden, up to 40', '—']);
  const held = page.locator('.mrow.locked');
  await expect(held).toHaveCount(1);
  await expect(held.locator('.tag.held')).toHaveText('Held back');
  await expect(held.locator('.mtext')).toHaveText('Placeholder held-back text.');
  await expect(page.locator('.mrow').nth(1).locator('.meta')).toContainText('Open 5:30–6:00');
  await expect(page.locator('.mrow').first().locator('.meta')).toContainText('Zone Alpha');
  await expect(page.locator('.mrow').first().locator('.meta')).toContainText('Proof: Photo');
  await expect(page.locator('.count')).toHaveText('5 shown');
  await page.click('.chip[data-zone="AA"]');
  await expect(page.locator('.chip[data-zone="AA"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.count')).toHaveText('2 shown');
  await expect(page.locator('.mrow')).toHaveCount(2);
  await page.click('.chip[data-zone="ALL"]');
  await expect(page.locator('.mrow')).toHaveCount(5);
  await expect(page.locator('#view')).toContainText('Lorem riddle answer');
  await expect(page.locator('#view')).toContainText('Lorem spares');
});

test('rally-plan Route + Stations: zone cards with Check Sunday, parking, bounds; two station cards + notes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await rig(page);
  await page.goto(base + '#route');
  await signIn(page);
  await expect(page.locator('.panel h3')).toHaveText(['Zone Alpha', 'Zone Beta']);
  await expect(page.locator('.panel').first()).toContainText('Check Sunday');
  await expect(page.locator('#view')).toContainText('Lorem bounds');
  await page.click('.tabbar a[href="#stations"]');
  await expect(page.locator('.panel h3')).toHaveText(['Station One', 'Station Two']);
  await expect(page.locator('.panel').first().locator('dt')).toHaveText(['Day', 'Where', 'Open', 'Game', 'Score', 'Snack', 'Also']);
  await expect(page.locator('#view')).toContainText('Lorem station note');
});

test('rally-plan To-do: grouped by when, ticks from rows + plan.done, one upserted row per tick, untick writes none', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  const st = await rig(page);
  await page.goto(base + '#todo');
  await signIn(page);
  await expect(page.locator('#view h2')).toHaveText(['Saturday', 'Sunday night', 'Monday']);
  await expect(page.locator('.prog')).toContainText('2 of 4 done');                       // a2 from its row, c1 from plan.done
  await expect(page.locator('.todo[data-todo="a2"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.todo[data-todo="c1"]')).toHaveAttribute('aria-checked', 'true');
  expect((await page.locator('.todo').first().boundingBox()).height).toBeGreaterThanOrEqual(48);
  await page.click('.todo[data-todo="a1"]');
  await expect(page.locator('.todo[data-todo="a1"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.prog')).toContainText('3 of 4 done');
  await expect.poll(() => st.posts.length).toBe(1);
  const w = st.posts[0];
  expect(w.url).toContain('on_conflict=page,item_id');
  expect(w.prefer).toContain('resolution=merge-duplicates');
  expect(w.sid).toBe('rally:TEST:j:99');
  expect(Object.keys(w.row).sort()).toEqual(['extras', 'item_id', 'page', 'status', 'sync_id', 'title', 'updated_at']);
  expect(w.row).toMatchObject({ page: 'rally', sync_id: 'rally:TEST:j:99', item_id: 'TEST.j.todo.a1', title: 'a1', status: 'done' });
  await page.click('.todo[data-todo="a1"]');
  await expect.poll(() => st.posts.length).toBe(2);
  expect(st.posts[1].row).toMatchObject({ item_id: 'TEST.j.todo.a1', status: 'none' });
  await expect(page.locator('.todo[data-todo="a1"]')).toHaveAttribute('aria-checked', 'false');
  expect(st.posts.every(p => p.row.item_id.startsWith('TEST.j.todo.'))).toBe(true);    // ticks are the page's only writes
});

test('rally-plan To-do: a failed save reverts the tick and says "Couldn\'t save — tap again"; tapping again saves', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  const st = await rig(page);
  await page.goto(base + '#todo');
  await signIn(page);
  st.failWrites = true;
  await page.click('.todo[data-todo="b1"]');
  await expect(page.locator('.todo[data-todo="b1"] .tfail')).toHaveText("Couldn't save — tap again");
  await expect(page.locator('.todo[data-todo="b1"]')).toHaveAttribute('aria-checked', 'false');
  await expect(page.locator('.prog')).toContainText('2 of 4 done');
  st.failWrites = false;
  await page.click('.todo[data-todo="b1"]');
  await expect(page.locator('.todo[data-todo="b1"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.todo[data-todo="b1"] .tfail')).toHaveCount(0);
  expect(st.db.get('TEST.j.todo.b1').status).toBe('done');
});

test("rally-plan To-do: the other judge's tick appears when the page comes back into view", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  const st = await rig(page);
  await page.goto(base + '#todo');
  await signIn(page);
  await expect(page.locator('.todo[data-todo="b1"]')).toHaveAttribute('aria-checked', 'false');
  st.db.set('TEST.j.todo.b1', { item_id: 'TEST.j.todo.b1', sync_id: 'rally:TEST:j:99', title: 'b1', status: 'done', extras: {}, position: null });
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.locator('.todo[data-todo="b1"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.prog')).toContainText('3 of 4 done');
});
