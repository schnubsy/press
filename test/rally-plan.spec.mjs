// rally-plan.html — the judges' plan (arc/rally-plan, rally-v2 slice 3). Hermetic: the page is served from 127.0.0.1, Supabase
// is an in-memory fake holding PLACEHOLDER rows only (lorem text, fake codes judgetest99 / teamtest11 — never the real game), and Google Fonts is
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
// Codes: judge 'judgetest99' (typed any case / with punctuation), team 'teamtest11'. Game rows live under a fake game sync id.
const GSID = 'rally:g:gametest', JSID = 'rally:j:judgetest99', TSID = 'rally:t:teamtest11';
function seed() {
  const g = GSID, t = TSID, j = JSID;
  const rows = [
    [g, 'TEST.cfg', { title: 'config', extras: { title: 'Placeholder game', start: '2026-12-21T17:00:00-06:00', end: '2026-12-21T19:00:00-06:00',
      days: { '1': 'Placeholder gift one', '2': 'Placeholder gift two' },
      zones: [{ code: 'BB', name: 'Zone Beta', note: 'Lorem beta note', parking: 'Lorem beta parking' },
        { code: 'AA', name: 'Zone Alpha', note: 'Lorem alpha note', parking: 'Lorem alpha parking', bonus: 'Lorem bonus' },
        { code: 'ANY', name: 'Anywhere', note: 'Lorem anywhere note', parking: '' }] } }],
    [g, 'TEST.m.1_1', { title: 'Placeholder single', category: '1', week: 'AA', position: 1, extras: { num: '1.1', text: 'Lorem text.', proof: 'Photo', answer: 'photo', pts: 15 } }],
    [g, 'TEST.m.1_2', { title: 'Placeholder counter', category: '1', week: 'BB', position: 2, extras: { num: '1.2', text: 'Count lorem.', each: 10, max: 3, bonus: 25, window: '5:30–6:00' } }],
    [g, 'TEST.m.2_1', { title: 'Placeholder judged', category: '2', week: 'AA', position: 3, extras: { num: '2.1', judged: true, max: 50, base: 10 } }],
    [g, 'TEST.m.2_2', { title: 'Placeholder held', category: '2', week: 'ANY', position: 4, extras: { num: '2.2', locked: true, hidden: true, max: 40 } }],
    [g, 'TEST.m.S1', { title: 'Placeholder info', category: 'S', week: 'ANY', position: 5, extras: { num: 'S1', info: true, text: 'Info only.' } }],
    [g, 'TEST.m.3_1', { title: 'Placeholder draft', category: '1', week: 'AA', position: 6, extras: { num: '3.1', draft: true, pts: 99, text: 'Draft lorem.' } }],
    [t, 'TEST.t.1.meta', { title: 'Team Placeholder', status: 'team', extras: { role: 'team', game: g, G: 'TEST', name: 'Team Placeholder' } }],
    [j, 'TEST.j.meta', { title: 'judges', status: 'judge', extras: { role: 'judge', game: g, G: 'TEST', name: 'Judges',
      teams: [{ code: 'teamtest11', name: 'Team Placeholder', sync: t }, { code: 'teamtest12', name: 'Team Lorem', sync: 'rally:t:teamtest12' }] } }],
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
async function signIn(page, code = ' JudgeTest-99 ') {          // typed with case, spaces and punctuation → judgetest99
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
const TABS = [['tonight', 'Tonight', 'Lorem arrive'], ['missions', 'Missions', 'Placeholder counter'], ['zones', 'Zones', 'Lorem beta parking'],
  ['stations', 'Stations', 'Lorem snack two'], ['scoring', 'Scoring', 'Lorem score line two'], ['rules', 'Rules', 'Lorem roles.'], ['todo', 'To-do', 'Lorem todo four']];
const BAD = "That code isn't right — check with Mark";

for (const width of [360, 390, 768, 1280]) {
  test(`rally-plan at ${width}px: sign in, every tab by tap, no horizontal scroll, 44px targets, no console errors`, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    const st = await rig(page);
    await page.goto(base);
    await expect(page.locator('h1')).toHaveText('The Plan');
    await noHScroll(page);
    await signIn(page);
    await expect(page.locator('#view')).toHaveAttribute('data-tab', 'tonight');
    expect(page.url().toLowerCase()).not.toContain('judgetest');                  // the code never enters the URL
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

test('rally-plan: a judge code opens the plan via rally:j:<code> + the game sync id; remembered normalised; tabs by hash; Lock clears it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  const st = await rig(page);
  const sids = [];
  page.on('request', r => { if (r.url().includes('/rest/v1/press_tasks')) sids.push(r.headers()['x-plan-id']); });
  await page.goto(base);
  await expect(page.locator('#code')).toHaveAttribute('autocapitalize', 'none');
  await expect(page.locator('#code')).toHaveAttribute('placeholder', 'your code');
  await signIn(page);
  await page.waitForSelector('#view');
  expect(new Set(sids)).toEqual(new Set([JSID, 'rally:t:judgetest99', GSID]));
  expect(await page.evaluate(() => localStorage.getItem('press:rally-plan:code'))).toBe('"judgetest99"');
  for (const [id, , text] of TABS) {
    await page.goto(base + '#' + id);
    await expect(page.locator('#view')).toHaveAttribute('data-tab', id);
    await expect(page.locator('#view')).toContainText(text);
  }
  await page.goto(base + '#route');                                                   // the old hash still lands on Zones
  await expect(page.locator('#view')).toHaveAttribute('data-tab', 'zones');
  await page.click('button[data-act="lock"]');
  await expect(page.locator('#code')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('press:rally-plan:code'))).toBeNull();
  expect(st.errors).toEqual([]);
});

test('rally-plan: a team code, an unknown code and an empty code are refused with the exact message', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await rig(page);
  await page.goto(base);
  for (const code of ['TeamTest 11', 'nopetest42', '  -- ']) {
    await signIn(page, code);
    await expect(page.locator('#err')).toHaveText(BAD);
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

test('rally-plan Missions: By zone in cfg.zones order with parking + note, cards, held-back call text, drafts hidden, totals, judge notes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await rig(page);
  await page.goto(base + '#missions');
  await signIn(page);
  await expect(page.locator('.totals')).toHaveText('5 missions (4 scored) · up to 170 points on offer');
  await expect(page.locator('.chip[data-by="zone"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.ghead h2')).toHaveText(['Zone Beta', 'Zone Alpha', 'Anywhere']);
  await expect(page.locator('.ghead').first()).toContainText('Parking: Lorem beta parking');
  await expect(page.locator('.ghead').first()).toContainText('Lorem beta note');
  expect(await page.locator('.mcard .pts').allTextContents()).toEqual(['10 each, up to 3 (+25 all)', '15', '10 + up to 50, judged', 'hidden, up to 40', '—']);
  const card = page.locator('.mcard[data-key="1_1"]');
  await expect(card.locator('.num')).toHaveText('1.1');
  await expect(card.locator('.meta')).toContainText('Day 1 · Placeholder gift one');
  await expect(card.locator('.meta')).toContainText('Proof: Photo');
  await expect(card.locator('.meta')).toContainText('Answer: Photo');
  await expect(page.locator('.mcard[data-key="1_2"] .meta')).toContainText('Open 5:30–6:00');
  expect(await page.locator('.mcard').first().evaluate(e => { const c = getComputedStyle(e); return [c.backgroundColor, parseFloat(c.marginTop) > 0]; }))
    .toEqual(['rgb(22, 28, 64)', true]);                                                  // own surface, space between cards
  const held = page.locator('.mcard.locked');
  await expect(held).toHaveCount(1);
  await expect(held.locator('.tag.held')).toHaveText('Held back');
  await expect(held.locator('.mtext')).toHaveText('Placeholder held-back text.');
  await expect(page.locator('#view')).not.toContainText('Placeholder draft');            // drafts never show
  await expect(page.locator('.count')).toHaveText('5 shown');
  await expect(page.locator('#view')).toContainText('Lorem riddle answer');
  await expect(page.locator('#view')).toContainText('Lorem spares');
});

test('rally-plan Missions: By day groups and an instant search by title / text / num', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await rig(page);
  await page.goto(base + '#missions');
  await signIn(page);
  await page.click('.chip[data-by="day"]');
  await expect(page.locator('.chip[data-by="day"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.ghead h2')).toHaveText(['Day 1 · Placeholder gift one', 'Day 2 · Placeholder gift two', 'Stocking fillers']);
  expect(await page.locator('.mcard .num').allTextContents()).toEqual(['1.1', '1.2', '2.1', '2.2', 'S1']);
  await page.fill('#q', 'counter');                                                       // title
  await expect(page.locator('.mcard')).toHaveCount(1);
  await expect(page.locator('.count')).toHaveText('1 shown');
  await expect(page.locator('#q')).toBeFocused();                                          // filtering keeps the field
  await page.fill('#q', 'INFO ONLY');                                                     // text, any case
  await expect(page.locator('.mcard .num')).toHaveText(['S1']);
  await page.fill('#q', '2.1');                                                           // num
  await expect(page.locator('.mcard .num')).toHaveText(['2.1']);
  await page.fill('#q', 'draft');                                                         // drafts are not searchable
  await expect(page.locator('.mcard')).toHaveCount(0);
  await expect(page.locator('#mlist')).toContainText('No missions match.');
  await page.fill('#q', '');
  await expect(page.locator('.mcard')).toHaveCount(5);
  await page.click('.chip[data-by="zone"]');
  await expect(page.locator('.ghead h2').first()).toHaveText('Zone Beta');
});

test('rally-plan Zones + Stations: cfg.zones cards in order with note + parking, route parking/bounds; two station cards + notes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await rig(page);
  await page.goto(base + '#zones');
  await signIn(page);
  await expect(page.locator('.panel h3')).toHaveText(['Zone Beta', 'Zone Alpha', 'Anywhere']);
  await expect(page.locator('.panel').first()).toContainText('Lorem beta note');
  await expect(page.locator('.panel').first()).toContainText('Lorem beta parking');
  await expect(page.locator('.panel').nth(1)).toContainText('Lorem bonus');
  await expect(page.locator('#view')).not.toContainText('Lorem check');                  // plan.route.zones is no longer used
  await expect(page.locator('#view')).toContainText('Lorem parking');
  await expect(page.locator('#view')).toContainText('Lorem bounds');
  await page.click('.tabbar a[href="#stations"]');
  await expect(page.locator('.panel h3')).toHaveText(['Station One', 'Station Two']);
  await expect(page.locator('.panel').first().locator('dt')).toHaveText(['Day', 'Where', 'Open', 'Game', 'Score', 'Snack', 'Also']);
  await expect(page.locator('#view')).toContainText('Lorem station note');
});

const BLACK = 'rgb(0, 0, 0)', WHITE = 'rgb(255, 255, 255)';
test('rally-plan Print: team sheet + judge sheet — window.print in the tap, black on white, write-in lines, held-back text only for judges', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 820 });
  await page.addInitScript(() => { window.__prints = []; window.print = () => { window.__prints.push(document.body.getAttribute('data-print')); }; });
  const st = await rig(page);
  await page.goto(base + '#missions');
  await signIn(page);
  for (const b of await page.locator('button[data-print]').all()) {
    const r = await b.boundingBox(); expect(r.height).toBeGreaterThanOrEqual(44); expect(r.width).toBeGreaterThanOrEqual(44);
  }
  await expect(page.locator('#print')).toBeHidden();                                       // never on screen
  await page.click('button[data-print="team"]');
  expect(await page.evaluate(() => window.__prints)).toEqual(['team']);
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('#app')).toBeHidden();
  const sheet = page.locator('#print .sheet[data-sheet="team"]');
  await expect(sheet).toBeVisible();
  expect(await page.evaluate(() => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.querySelector('.sheet')).color,
    getComputedStyle(document.querySelector('.pbox')).borderTopColor, getComputedStyle(document.querySelector('.pbox')).breakInside])).toEqual([WHITE, BLACK, BLACK, 'avoid']);
  await expect(sheet.locator('.blank')).toHaveText(/^Team: _+$/);
  await expect(sheet.locator('.pzone h2')).toHaveText(['Zone Beta', 'Zone Alpha', 'Anywhere']);
  await expect(sheet.locator('.pbox')).toHaveCount(5);
  await expect(sheet.locator('.pbox[data-key="1_1"]')).toContainText('15');
  await expect(sheet.locator('.pbox[data-key="1_1"]')).toContainText('Proof: Photo');
  await expect(sheet.locator('.pbox[data-key="1_1"] .wline')).toHaveCount(2);
  await expect(sheet.locator('.pbox[data-key="1_1"] .cb')).toHaveText('☐ done');
  await expect(sheet.locator('.wline').first()).toBeVisible();
  expect(await sheet.locator('.wline').first().evaluate(e => getComputedStyle(e).borderBottomColor)).toBe(BLACK);
  await expect(sheet.locator('.pbox[data-key="2_2"]')).toContainText("Held back — we'll text you");
  await expect(sheet).not.toContainText('Placeholder held-back text.');                  // no call text on the team sheet
  await expect(sheet).not.toContainText('Placeholder draft');
  await expect(sheet.locator('.pteams')).toHaveCount(0);
  await page.screenshot({ path: 'docs/evidence/rally-v2-slice-3-print-team.png', fullPage: true });   // placeholder fixture only

  await page.emulateMedia({ media: 'screen' });
  await page.click('button[data-print="judge"]');
  expect(await page.evaluate(() => window.__prints)).toEqual(['team', 'judge']);
  await page.emulateMedia({ media: 'print' });
  const js = page.locator('#print .sheet[data-sheet="judge"]');
  await expect(js).toBeVisible();
  await expect(js.locator('.blank')).toHaveText(/^Judge: _+$/);
  await expect(js.locator('.pbox[data-key="2_2"]')).toContainText('Placeholder held-back text.');
  await expect(js.locator('.pbox[data-key="1_1"] .pteams th')).toHaveText(['Team Placeholder', 'Team Lorem']);
  await expect(js.locator('.pteams')).toHaveCount(4);                                     // every scored mission, not the info one
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(WHITE);
  await page.screenshot({ path: 'docs/evidence/rally-v2-slice-3-print-judge.png', fullPage: true });  // placeholder fixture only
  expect(st.posts).toEqual([]);                                                           // printing writes nothing
  expect(st.errors).toEqual([]);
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
  expect(w.sid).toBe(JSID);
  expect(Object.keys(w.row).sort()).toEqual(['extras', 'item_id', 'page', 'status', 'sync_id', 'title', 'updated_at']);
  expect(w.row).toMatchObject({ page: 'rally', sync_id: JSID, item_id: 'TEST.j.todo.a1', title: 'a1', status: 'done' });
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
  st.db.set('TEST.j.todo.b1', { item_id: 'TEST.j.todo.b1', sync_id: JSID, title: 'b1', status: 'done', extras: {}, position: null });
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.locator('.todo[data-todo="b1"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('.prog')).toContainText('3 of 4 done');
});
