// rally.html v2 (arc/rally-v2) — team app + judges' control room. Hermetic: the page is served from 127.0.0.1;
// press_tasks (REST, RLS by the x-plan-id header) and Supabase Storage are in-memory fakes holding PLACEHOLDER rows only
// (lorem text, fake codes like teamtest11 — never the real game); Google Fonts is answered with an empty sheet.
import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync, openSync, ftruncateSync, closeSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';

const HTML = readFileSync(fileURLToPath(new URL('../rally.html', import.meta.url)));
let server, base;
test.beforeAll(async () => {
  server = createServer((req, res) => { res.writeHead(200, { 'content-type': 'text/html' }); res.end(HTML); });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = 'http://127.0.0.1:' + server.address().port + '/rally.html';
});
test.afterAll(() => server && server.close());

const T1 = 'teamtest11', T2 = 'teamtest12', J = 'judgetest99', G = 'TST', GAME = 'rally:g:test';
function png(w, h) {
  const p = new PNG({ width: w, height: h });
  for (let i = 0; i < p.data.length; i += 4) { p.data[i] = (i / 4) % 255; p.data[i + 1] = 90; p.data[i + 2] = 160; p.data[i + 3] = 255; }
  return PNG.sync.write(p);
}
const TINY = png(4, 4);
function seed() {
  const rows = [
    [GAME, G + '.cfg', { title: 'config', extras: { title: 'Placeholder game', fullCarol: 50, latePerMin: 2, flairCap: 30, rules: ['Lorem rule'],
      days: { '1': 'Lorem gift', '2': 'Ipsum gift' }, media: { bucket: 'rallytest', prefix: 'test' },
      zones: [{ code: 'ZA', name: 'Zone Alpha', note: 'Lorem note alpha', parking: 'Lorem lot A' }, { code: 'ZB', name: 'Zone Beta', note: 'Lorem note beta', parking: 'Lorem lot B' },
        { code: 'ZC', name: 'Zone Gamma', note: '', parking: '' }] } }],
    [GAME, G + '.m.1_1', { title: 'Lorem single', category: '1', week: 'ZA', position: 1, extras: { num: '1.1', text: 'Lorem photo of a thing.', proof: 'Photo', pts: 10 } }],
    [GAME, G + '.m.1_2', { title: 'Lorem counter', category: '1', week: 'ZA', position: 2, extras: { num: '1.2', text: 'Count lorem.', answer: 'photo', each: 2, max: 3, bonus: 5 } }],
    [GAME, G + '.m.S1', { title: 'Lorem info', category: 'S', week: 'ZA', position: 3, extras: { num: 'S1', text: 'Info only.', info: true } }],
    [GAME, G + '.m.2_1', { title: 'Lorem judged', category: '2', week: 'ZB', position: 4, extras: { num: '2.1', text: 'Lorem judged text.', judged: 20, base: 5, answer: 'any' } }],
    [GAME, G + '.m.2_2', { title: 'Lorem mystery', category: '2', week: 'ZB', position: 5, extras: { num: '2.2', text: 'Lorem riddle.', hidden: 15, answer: 'text' } }],
    [GAME, G + '.m.3_1', { title: 'Lorem held', category: null, week: 'ZB', position: 6, extras: { num: '3.1', locked: true, judged: 10 } }],
    [GAME, G + '.m.4_1', { title: 'Ipsum kite', category: null, week: 'ZC', position: 7, extras: { num: '4.1', text: 'Find the ipsum kite.', answer: 'video', pts: 5 } }],
    [GAME, G + '.m.9_9', { title: 'Draft lorem', category: '1', week: 'ZA', position: 8, extras: { num: '9.9', text: 'Draft.', pts: 99, draft: true } }],
    ['rally:t:' + T1, G + '.t.' + T1 + '.meta', { title: 'Team Alpha', extras: { role: 'team', game: GAME, G, name: 'Team Alpha' } }],
    ['rally:t:' + T2, G + '.t.' + T2 + '.meta', { title: 'Team Beta', extras: { role: 'team', game: GAME, G, name: 'Team Beta' } }],
    ['rally:t:' + T2, G + '.t.' + T2 + '.a.1_1', { status: 'done', extras: { text: '', items: [{ id: 'b1', kind: 'photo', path: 'test/' + T2 + '/1_1/b1.jpg', thumb: 'test/' + T2 + '/1_1/b1-t.jpg', bytes: 9, at: '2026-12-21T23:10:00Z' }], n: 0, updated: '2026-12-21T23:10:00Z' } }],
    ['rally:j:' + J, G + '.j.meta', { title: 'judges', extras: { role: 'judge', game: GAME, G, name: 'Judges',
      teams: [{ code: T1, name: 'Team Alpha', sync: 'rally:t:' + T1 }, { code: T2, name: 'Team Beta', sync: 'rally:t:' + T2 }] } }],
    ['rally:j:' + J, G + '.j.calls', { extras: { '3_1': 'Lorem held-back call text.' } }],
  ];
  return new Map(rows.map(([sid, id, r]) => [id, { item_id: id, sync_id: sid, status: null, category: null, week: null, position: null, updated_at: '2026-12-21T23:00:00Z', ...r }]));
}
const likeRe = p => new RegExp('^' + p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');

// One backend shared by every page in a test: st.down = the network is gone; st.hold = a promise uploads wait on.
function backend() { return { db: seed(), objects: new Map(), posts: [], uploads: [], deletes: [], down: false, hold: null, errors: [] }; }
async function rig(page, st) {
  page.on('pageerror', e => st.errors.push(String(e)));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: 'text/css', body: '' }));
  await page.route('**/rest/v1/press_tasks**', async route => {
    if (st.down) return route.abort('internetdisconnected');
    const req = route.request(), sid = req.headers()['x-plan-id'], u = new URL(req.url());
    if (req.method() === 'POST') {
      const row = JSON.parse(req.postData()); st.posts.push({ row, sid });
      if (row.sync_id !== sid) return route.fulfill({ status: 403, body: '' });
      st.db.set(row.item_id, { ...(st.db.get(row.item_id) || {}), ...row });
      return route.fulfill({ status: 201, body: '' });
    }
    const like = likeRe(decodeURIComponent(u.searchParams.get('item_id').replace(/^like\./, '')));
    const rows = [...st.db.values()].filter(r => r.sync_id === sid && like.test(r.item_id)).sort((a, b) => (a.position ?? 1e9) - (b.position ?? 1e9));
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rows) });
  });
  await page.route('**/storage/v1/object/**', async route => {
    const req = route.request(), u = new URL(req.url());
    if (req.method() === 'GET') return route.fulfill({ status: 200, contentType: 'image/png', body: TINY });
    if (st.down) return route.abort('internetdisconnected');
    const path = decodeURIComponent(u.pathname.replace(/^\/storage\/v1\/object\//, ''));
    if (req.method() === 'DELETE') { st.deletes.push(path); st.objects.delete(path); return route.fulfill({ status: 200, body: '{}' }); }
    if (st.hold) await st.hold;
    const body = req.postDataBuffer() || Buffer.alloc(0);
    if (st.refuse && st.refuse(req)) { st.refused = (st.refused || 0) + 1; return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify(st.refuse(req)) }); }
    st.uploads.push({ path, type: req.headers()['content-type'], upsert: req.headers()['x-upsert'], bytes: body.length, body });
    st.objects.set(path, body);
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ Key: path }) });
  });
}
async function signIn(page, code) {
  await page.goto(base);
  await page.fill('#code', code); await page.click('#go');
}
const ansRow = (st, team, key) => st.db.get(G + '.t.' + team + '.a.' + key);
async function noHScroll(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}
async function smallTargets(page) {
  return page.evaluate(() => [...document.querySelectorAll('#app button, #app label.btn, #app input:not([type=file]), #app select, #app textarea')]
    .filter(e => e.offsetParent !== null)
    .map(e => { const r = e.getBoundingClientRect(); return { t: (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 30), w: r.width, h: r.height }; })
    .filter(r => r.w < 44 || r.h < 44));
}
const poll = page => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

test('rally gate: one field + Start; wrong code refused; the code is remembered and Lock clears it', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  const st = backend(); await rig(page, st);
  await page.goto(base);
  await expect(page.locator('#go')).toHaveText('Start');
  await expect(page.locator('#app input')).toHaveCount(1);
  expect(await page.locator('#code').getAttribute('capture')).toBeNull();
  await noHScroll(page); expect(await smallTargets(page)).toEqual([]);
  await page.fill('#code', 'nope123'); await page.click('#go');
  await expect(page.locator('#err')).toHaveText("That code isn't right — check with Mark");
  await page.fill('#code', '  TeamTest11 '); await page.click('#go');               // trimmed + lowercased
  await expect(page.locator('.team')).toHaveText('Team Alpha');
  expect(await page.evaluate(() => localStorage.getItem('press:rally:code'))).toBe('"teamtest11"');
  await page.reload();
  await expect(page.locator('.team')).toHaveText('Team Alpha');                      // remembered
  await page.click('button[data-act="lock"]');
  await expect(page.locator('#code')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('press:rally:code'))).toBeNull();
  st.down = true;
  await page.fill('#code', T1); await page.click('#go');
  await expect(page.locator('#err')).toContainText('No signal');
  await expect(page.locator('#go')).toHaveText('Retry');
  st.down = false; await page.click('#go');
  await expect(page.locator('.team')).toHaveText('Team Alpha');
  expect(st.errors).toEqual([]);
});

test('rally team home: score, zones in cfg order with notes/parking/counts, by day, search, drafts + held-back hidden', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  const st = backend(); await rig(page, st);
  await signIn(page, T1);
  await expect(page.locator('#score')).toContainText('0');
  await expect(page.locator('.zcard .zname')).toHaveText(['Zone Alpha', 'Zone Beta', 'Zone Gamma']);
  await expect(page.locator('.zcard').first()).toContainText('Lorem lot A');
  await expect(page.locator('.zcard').first()).toContainText('Done 0 / 2');
  await expect(page.locator('#donec')).toContainText('of 6 done');
  await expect(page.locator('.znav .zall')).toHaveAttribute('aria-pressed', 'true');
  await noHScroll(page); expect(await smallTargets(page)).toEqual([]);
  await page.click('button[data-by="day"]');
  await expect(page.locator('.dayh').first()).toHaveText('Day 1 · Lorem gift');
  await expect(page.locator('#app')).not.toContainText('Draft lorem');
  await expect(page.locator('#m-3_1')).toContainText("Held back — we'll text you");
  await expect(page.locator('#m-3_1 .answer')).toHaveCount(0);
  await expect(page.locator('#app')).not.toContainText('Lorem held-back call text.');
  await page.fill('#q', 'kite');
  await expect(page.locator('#list .mcard')).toHaveCount(1);
  await expect(page.locator('#list .mcard .mtitle')).toHaveText('Ipsum kite');
  await page.fill('#q', '');
  await page.click('button[data-by="zone"]');
  await page.click('.zcard[data-zone="ZB"]');
  await expect(page.locator('.zhead h2')).toHaveText('Zone Beta');
  await expect(page.locator('.zhead')).toContainText('Lorem lot B');
  await expect(page.locator('.mcard .num')).toHaveText(['No. 2.1', 'No. 2.2', 'No. 3.1']);
  const gap = await page.evaluate(() => { const c = [...document.querySelectorAll('.mcard')]; return c[1].getBoundingClientRect().top - c[0].getBoundingClientRect().bottom; });
  expect(gap).toBeGreaterThanOrEqual(12);                                              // clearly separated cards
  await expect(page.locator('#m-2_2 [data-kind]')).toHaveCount(0);
  await page.screenshot({ path: 'docs/evidence/rally-v2-slice-1-zone.png' });                    // text-only answer: no media buttons
  await noHScroll(page); expect(await smallTargets(page)).toEqual([]);
  await page.click('button[data-act="home"]');
  await expect(page.locator('.zcard')).toHaveCount(3);
});

test('rally team: add photo (resized to 2560 + 480 thumb), text saves after idle, remove item, score follows', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const st = backend(); await rig(page, st);
  await signIn(page, T1);
  await page.click('.zcard[data-zone="ZA"]');
  await page.setInputFiles('#m-1_1 input[data-kind="photo"]', { name: 'big.png', mimeType: 'image/png', buffer: png(3000, 2000) });
  await expect(page.locator('#m-1_1 [data-status]')).toContainText('Saved ✓');
  const up = st.uploads.filter(u => u.path.startsWith('rallytest/test/' + T1 + '/1_1/'));
  expect(up.length).toBe(2);
  const main = up.find(u => !u.path.endsWith('-t.jpg')), thumb = up.find(u => u.path.endsWith('-t.jpg'));
  expect(main.type).toBe('image/jpeg'); expect(main.upsert).toBe('true'); expect(thumb.type).toBe('image/jpeg');
  if (main.body.length) expect(main.body.subarray(0, 2).toString('hex')).toBe('ffd8');   // a JPEG, not the PNG (WebKit's route hides XHR blob bodies)
  const row = ansRow(st, T1, '1_1');
  expect(row.status).toBe('done');
  expect(row.extras.items).toHaveLength(1);
  expect(row.extras.items[0]).toMatchObject({ kind: 'photo', w: 2560, h: 1707 });
  expect(row.extras.items[0].path).toMatch(/^test\/teamtest11\/1_1\/[a-z0-9]+\.jpg$/);
  expect(row.extras.items[0].thumb).toMatch(/-t\.jpg$/);
  await expect(page.locator('#score')).toContainText('10');
  await expect(page.locator('#m-1_1 .tile img')).toHaveCount(1);
  // a done card keeps its stacked layout (regression: the header's done-counter class once leaked onto .mcard.done)
  expect(await page.locator('#m-1_1').evaluate(e => [e.classList.contains('done'), getComputedStyle(e).display])).toEqual([true, 'block']);
  // text: saves on idle
  await page.fill('#m-1_1 textarea', 'Lorem typed answer');
  await expect.poll(() => ansRow(st, T1, '1_1').extras.text, { timeout: 4000 }).toBe('Lorem typed answer');
  // remove: inline confirm, then the item leaves the row and the storage objects are deleted
  await page.click('#m-1_1 .tile .x');
  await page.click('#m-1_1 .sure .yes');
  await expect.poll(() => ansRow(st, T1, '1_1').extras.items.length).toBe(0);
  await expect.poll(() => st.deletes.length).toBe(2);
  // each/max counts items: 3 photos → 3×2 + 5 bonus
  await page.setInputFiles('#m-1_2 input[data-kind="photo"]', [1, 2, 3].map(i => ({ name: 'p' + i + '.png', mimeType: 'image/png', buffer: png(40, 30) })));
  await expect.poll(() => (ansRow(st, T1, '1_2') || { extras: { items: [] } }).extras.items.length, { timeout: 8000 }).toBe(3);
  await expect(page.locator('#score')).toContainText('21');
  await page.locator('#m-1_2').screenshot({ path: 'docs/evidence/rally-v2-slice-1-card.png' });                          // 10 (text still answers 1.1) + 11
  await noHScroll(page);
  // full-screen viewer
  await page.click('#m-1_2 .tile .open >> nth=0');
  await expect(page.locator('.viewer[aria-modal="true"] img')).toBeVisible();
  await page.click('button[data-vw="close"]');
  await expect(page.locator('.viewer')).toHaveCount(0);
  expect(st.errors).toEqual([]);
});

test('rally team: video shows upload progress; over 50 MB is refused up front with the plain message', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const st = backend(); await rig(page, st);
  await signIn(page, T1);
  await page.click('.zcard[data-zone="ZC"]');
  let release; st.hold = new Promise(r => { release = r; });
  await page.setInputFiles('#m-4_1 input[data-kind="video"]', { name: 'clip.mov', mimeType: 'video/quicktime', buffer: Buffer.alloc(300000, 7) });
  await expect(page.locator('#m-4_1 [data-status]')).toContainText(/Uploading \d+%…/);
  await expect(page.locator('#sync')).toHaveText('1 waiting to upload');
  release(); st.hold = null;
  await expect(page.locator('#m-4_1 [data-status]')).toContainText('Saved ✓');
  expect(ansRow(st, T1, '4_1').extras.items[0]).toMatchObject({ kind: 'video', bytes: 300000 });
  expect(ansRow(st, T1, '4_1').extras.items[0].path).toMatch(/\.mov$/);
  await expect(page.locator('#m-4_1 .tile .vid')).toHaveText('▶');
  const dir = mkdtempSync(join(tmpdir(), 'rally-')), big = join(dir, 'long.mp4');
  const fd = openSync(big, 'w'); ftruncateSync(fd, 50 * 1024 * 1024 + 1); closeSync(fd);
  const before = st.uploads.length;
  await page.setInputFiles('#m-4_1 input[data-kind="video"]', big);
  await expect(page.locator('#m-4_1 [data-status]')).toContainText("This video is too big to send. It's saved on your phone. Trim it in Photos");
  await expect(page.locator('#m-4_1 .vhint')).toHaveText('Keep videos under 30 seconds.');
  expect(st.uploads.length).toBe(before);
});

test('rally team: an upload the server refuses (wrong type, too large, storage full) stops retrying and says what to do', async ({ page }) => {
  test.setTimeout(60000);
  await page.setViewportSize({ width: 390, height: 844 });
  const st = backend(); await rig(page, st);
  await signIn(page, T1);
  await page.click('.zcard[data-zone="ZC"]');
  st.refuse = req => /\.mkv$/.test(req.url()) ? { statusCode: '415', error: 'invalid_mime_type', message: 'mime type video/x-matroska is not supported' }
    : /\.mp4$/.test(req.url()) ? { statusCode: '413', error: 'Payload too large', message: 'The object exceeded the maximum allowed size' } : null;
  await page.setInputFiles('#m-4_1 input[data-kind="video"]', { name: 'clip.mkv', mimeType: 'video/x-matroska', buffer: Buffer.alloc(2000, 1) });
  await expect(page.locator('#m-4_1 [data-status]')).toContainText("Not sent: This file type can't be sent.", { timeout: 10000 });
  await expect(page.locator('#sync')).toHaveText('1 not sent — see the mission', { timeout: 10000 });
  const tries = st.refused;
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await page.waitForTimeout(1500);
  expect(st.refused).toBe(tries);                                   // final: never retried
  await page.setInputFiles('#m-4_1 input[data-kind="video"]', { name: 'clip.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(2000, 2) });
  await expect(page.locator('#m-4_1 [data-status]')).toContainText('This video is too big to send.');
  expect(st.uploads.length).toBe(0);
});

test('rally team: a pick through the file chooser across a poll still lands (the iOS detach itself is not reproducible here); a slow poll never brings back an older row', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const st = backend(); await rig(page, st);
  await signIn(page, T1);
  await page.click('.zcard[data-zone="ZA"]');
  const chooser = page.waitForEvent('filechooser');
  await page.click('#m-1_1 label.pick:has(input[data-kind="photo"])');
  const fc = await chooser;
  st.db.get(G + '.cfg').extras.rules = ['Lorem rule changed while picking'];          // the next poll sees new data
  await poll(page);
  await page.waitForTimeout(300);
  await fc.setFiles({ name: 'pick.png', mimeType: 'image/png', buffer: png(50, 40) });
  await expect.poll(() => (ansRow(st, T1, '1_1') || { extras: { items: [] } }).extras.items.length, { timeout: 8000 }).toBe(1);
  // the server copy goes stale (older updated stamp): a poll must keep the newer local answer
  const row = ansRow(st, T1, '1_1');
  st.db.set(row.item_id, { ...row, extras: { ...row.extras, items: [], updated: '2026-01-01T00:00:00Z' } });
  await poll(page);
  await page.waitForTimeout(300);
  await page.fill('#m-1_1 textarea', 'Lorem after stale poll');
  await expect.poll(() => ansRow(st, T1, '1_1').extras.text, { timeout: 4000 }).toBe('Lorem after stale poll');
  expect(ansRow(st, T1, '1_1').extras.items).toHaveLength(1);
  expect(st.errors).toEqual([]);
});

test('rally team: offline → outbox → reload mid-queue → reconnect → uploaded, nothing lost', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const st = backend(); await rig(page, st);
  await signIn(page, T1);
  await page.click('.zcard[data-zone="ZA"]');
  st.down = true;
  await page.setInputFiles('#m-1_1 input[data-kind="photo"]', { name: 'a.png', mimeType: 'image/png', buffer: png(60, 40) });
  await expect(page.locator('#sync')).toHaveText('1 waiting to upload');
  await expect(page.locator('#m-1_1 [data-status]')).toContainText('Waiting for signal — will retry');
  await page.fill('#m-1_1 textarea', 'Lorem offline text');
  await page.locator('#m-1_1 textarea').blur();
  await page.reload();                                                                  // still offline: the cached game paints
  await expect(page.locator('.team')).toHaveText('Team Alpha');
  await expect(page.locator('#sync')).toHaveText('1 waiting to upload');
  await expect(page.locator('#m-1_1 textarea')).toHaveValue('Lorem offline text');
  expect(st.uploads.length).toBe(0);
  st.down = false;
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.locator('#sync')).toHaveText('Saved ✓', { timeout: 10000 });
  const row = ansRow(st, T1, '1_1');
  expect(row.extras.items).toHaveLength(1);
  expect(row.extras.text).toBe('Lorem offline text');
  expect(st.uploads.filter(u => !u.path.endsWith('-t.jpg'))).toHaveLength(1);
  expect(st.errors).toEqual([]);
});

test('rally judges: overview both teams + feed; override reaches the team total; release; joker; reveal', async ({ browser }) => {
  const st = backend();
  const jc = await browser.newContext({ viewport: { width: 390, height: 844 } }), tc = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const jp = await jc.newPage(), tp = await tc.newPage();
  await rig(jp, st); await rig(tp, st);
  await signIn(tp, T1);
  await tp.click('.zcard[data-zone="ZB"]');
  await tp.fill('#m-2_1 textarea', 'Lorem judged answer');
  await expect.poll(() => (ansRow(st, T1, '2_1') || {}).status, { timeout: 4000 }).toBe('done');
  await expect(tp.locator('#score')).toContainText('5');                               // judged: base on answer
  await signIn(jp, J);
  await expect(jp.locator('.team')).toContainText("The Judges' Table");
  await expect(jp.locator('.cols .panel')).toHaveCount(2);
  await expect(jp.locator('.cols .panel').nth(0)).toContainText('Team Alpha');
  await expect(jp.locator('.cols .panel').nth(1)).toContainText('Team Beta');
  await expect(jp.locator('.cols .panel').nth(1).locator('.big')).toHaveText('10');
  await expect(jp.locator('.feed')).toHaveCount(1);
  await noHScroll(jp); expect(await smallTargets(jp)).toEqual([]);
  // review: the judged mission needs a score; override 17 for Team Alpha
  await jp.click('button[data-jt="review"]');
  // quick filters: 'Not judged yet' lists only submitted-but-unmarked missions; a team chip narrows to one team
  await jp.click('button[data-jf="todo"]');
  await expect(jp.locator('#jlist .mcard')).not.toHaveCount(0);
  await jp.click('button[data-jteam="' + T2 + '"]');
  await expect(jp.locator('#jlist .tn').filter({ hasText: 'Team Alpha' })).toHaveCount(0);
  await jp.click('button[data-jteam=""]');
  await jp.click('button[data-jf="todo"]');
  await jp.click('button[data-jz="ZB"]');
  await expect(jp.locator('#j-2_1 .need')).toHaveText('Needs your score');
  await expect(jp.locator('#j-2_1 .tblock').first()).toContainText('Lorem judged answer');
  await jp.screenshot({ path: 'docs/evidence/rally-v2-slice-2-review.png' });
  await jp.fill('#j-2_1 input[data-pts="2_1"][data-t="' + T1 + '"]', '17');
  await jp.locator('#j-2_1 input[data-pts="2_1"][data-t="' + T1 + '"]').press('Tab');
  await expect.poll(() => (st.db.get(G + '.t.' + T1 + '.s.2_1') || {}).extras).toMatchObject({ pts: 17 });
  expect(st.posts.find(p => p.row.item_id === G + '.t.' + T1 + '.s.2_1').sid).toBe('rally:t:' + T1);
  await noHScroll(jp); expect(await smallTargets(jp)).toEqual([]);
  // reject Team Beta's 1.1 photo → 0
  await jp.click('button[data-jz="ZA"]');
  await jp.click('#j-1_1 button[data-ok="0"][data-t="' + T2 + '"]');
  await expect.poll(() => (st.db.get(G + '.t.' + T2 + '.s.1_1') || {}).extras).toMatchObject({ ok: false });
  // ✕ shows 0 in the score box; ✓ brings the score back; ✕ again for the rest of the test
  const box = jp.locator('#j-1_1 input[data-pts="1_1"][data-t="' + T2 + '"]');
  await expect(box).toHaveValue('0');
  await jp.click('#j-1_1 button[data-ok="1"][data-t="' + T2 + '"]');
  await expect(box).not.toHaveValue('0');
  await jp.click('#j-1_1 button[data-ok="0"][data-t="' + T2 + '"]');
  await expect(box).toHaveValue('0');
  // team sees the override after a poll
  await poll(tp);
  await expect(tp.locator('#score')).toContainText('17');
  await expect(tp.locator('#m-2_1 [data-status]')).toContainText('Judges gave 17 pts');
  // release the held-back call
  await jp.click('button[data-jt="calls"]');
  await expect(jp.locator('#main')).toContainText('Lorem held-back call text.');
  await jp.click('button[data-rel="3_1"]');
  await expect.poll(() => st.db.get(G + '.m.3_1').extras).toMatchObject({ locked: false, text: 'Lorem held-back call text.' });
  expect(st.db.get(G + '.m.3_1').sync_id).toBe(GAME);
  await poll(tp);
  await expect(tp.locator('#m-3_1')).toContainText('Lorem held-back call text.');
  await expect(tp.locator('#m-3_1 .answer')).toHaveCount(1);
  // extras: joker on 2.1 doubles it
  await jp.click('button[data-jt="extras"]');
  await jp.selectOption('select[data-ex="joker"][data-t="' + T1 + '"]', '2_1');
  await expect.poll(() => (st.db.get(G + '.t.' + T1 + '.x') || {}).extras).toMatchObject({ joker: '2_1' });
  // awards + reveal
  await jp.click('button[data-jt="awards"]');
  await expect(jp.locator('.panel .big').first()).toHaveText('34');
  await noHScroll(jp); expect(await smallTargets(jp)).toEqual([]);
  await jp.click('button[data-act="reveal"]');
  await expect.poll(() => st.db.get(G + '.cfg').extras.reveal).toBe(true);
  await poll(tp);
  await tp.click('button[data-act="home"]');
  await expect(tp.locator('.banner .win')).toHaveText('Team Alpha win!');
  await expect(tp.locator('.banner')).toContainText('Team Beta: 0');
  await jp.click('button[data-act="reveal"]');
  await expect.poll(() => st.db.get(G + '.cfg').extras.reveal).toBe(false);
  await poll(tp);
  await expect(tp.locator('.banner .win')).toHaveCount(0);
  expect(st.errors).toEqual([]);
  await jc.close(); await tc.close();
});
