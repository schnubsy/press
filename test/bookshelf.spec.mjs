// test/bookshelf.spec.mjs — arc bookshelf: the edges behind test/outcomes/bookshelf-outcomes.spec.mjs (that file proves
// each promised behaviour; this one the ways it could quietly go wrong). Hermetic: gate, REST and covers are mocked.
import { test, expect } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, extname, normalize } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.woff2': 'font/woff2' };
let server, base;
test.beforeAll(async () => {
  server = createServer((req, res) => {
    const f = join(ROOT, normalize(new URL(req.url, 'http://x').pathname));
    if (!f.startsWith(ROOT) || !existsSync(f)) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.afterAll(() => new Promise((r) => server.close(r)));

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
const NOW = '2026-12-29T18:00:00Z';
async function open(page, context, o = {}) {
  const st = { marks: { ...(o.marks || {}) }, library: o.library || [], canMark: o.canMark !== false, posts: [], hold: null, status: 201, readStatus: 200, answer: null };
  const json = (r, body, status = 200) => r.fulfill({ status, headers: CORS, contentType: 'application/json', body: JSON.stringify(body) });
  const rows = () => Object.entries(st.marks).map(([book_id, m]) => ({ book_id, mark: m.mark, applied_mark: m.applied ?? null }));
  await context.route('https://i.gr-assets.com/**', (r) => r.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="294"/>' }));
  await context.route('**/auth/v1/**', (r) => json(r, {}));
  await context.route('**/rest/v1/**', async (r) => {
    const q = r.request(), u = q.url();
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    if (!/^Bearer h\.p\.s$/.test(q.headers().authorization || '')) return json(r, {}, 401);
    if (/press_access_has/.test(u)) return json(r, true);
    if (/can_mark/.test(u)) return json(r, st.canMark, st.readStatus);
    if (/press_bookshelf_library/.test(u)) return json(r, st.library);
    if (/press_bookshelf_marks/.test(u) && q.method() === 'GET') { const snap = rows(); if (st.holdRead) await st.holdRead; return json(r, snap, st.readStatus); }
    if (/press_bookshelf_marks/.test(u)) {
      const b = JSON.parse(q.postData()); st.posts.push({ ...b, prefer: q.headers().prefer });
      if (st.hold) await st.hold;
      if (st.status >= 400) return json(r, { message: 'no' }, st.status);
      if (st.answer) return json(r, st.answer, 201);
      st.marks[b.book_id] = { ...(st.marks[b.book_id] || {}), mark: b.mark };
      return json(r, [{ book_id: b.book_id, mark: b.mark, applied_mark: st.marks[b.book_id].applied ?? null }], 201);
    }
    return json(r, []);
  });
  await context.addInitScript(() => localStorage.setItem('press:family:v1', JSON.stringify({ access_token: 'h.p.s', refresh_token: 'r', expires_at: Date.now() + 36e5, email: 'reader@family.test', name: 'R' })));
  await page.goto(base + '/bookshelf.html');
  await expect(page.locator('.cell')).toHaveCount(189);
  return st;
}
const cell = (page, id) => page.locator(`.cell[data-id="${id}"]`);
const mk = (page, id, name) => cell(page, id).locator('.marks').getByRole('button', { name, exact: true });
const gate = () => { let go; const p = new Promise((r) => { go = r; }); return { p, go }; };

test('only (book_id, mark) is ever sent, as an upsert', async ({ page, context }) => {
  const st = await open(page, context);
  await mk(page, 'switzy', 'Want').click();
  await expect(cell(page, 'switzy').locator('.note')).toHaveText('Saved');
  expect(st.posts).toEqual([{ book_id: 'switzy', mark: 'want', prefer: 'resolution=merge-duplicates,return=representation' }]);
});

test('nothing reads "Saved" until the table answers; the last of several quick taps wins', async ({ page, context }) => {
  const st = await open(page, context), h = gate(); st.hold = h.p;
  await mk(page, 'switzy', 'Want').click();
  await expect(cell(page, 'switzy').locator('.note')).toHaveText('Saving…');
  await mk(page, 'switzy', 'Not for me').click();
  await mk(page, 'switzy', 'Read').click();
  expect(st.posts.length).toBe(1);
  st.hold = null; h.go();
  await expect(cell(page, 'switzy').locator('.note')).toHaveText('Saved');
  expect(st.posts.map((p) => p.mark)).toEqual(['want', 'read']);
  await expect(mk(page, 'switzy', 'Read')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#changes')).toHaveText('1 change for Mark');
});

test('a 200 that did not store the row is a failure, not a save', async ({ page, context }) => {
  const st = await open(page, context); st.answer = [];
  await mk(page, 'switzy', 'Want').click();
  await expect(cell(page, 'switzy').locator('.note')).toContainText('That didn’t save.');
  await expect(mk(page, 'switzy', 'Want')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('#changes')).toBeHidden();
});

test('a failed change goes back to the mark it had, not to nothing', async ({ page, context }) => {
  const st = await open(page, context, { marks: { switzy: { mark: 'read', applied: 'read' } } }); st.status = 500;
  await mk(page, 'switzy', 'Want').click();
  await expect(cell(page, 'switzy').locator('.note')).toContainText('That didn’t save.');
  await expect(mk(page, 'switzy', 'Read')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#changes')).toBeHidden();
});

test('a failed Undo stays in the panel, says so, and can be tried again', async ({ page, context }) => {
  const st = await open(page, context, { marks: { switzy: { mark: null, applied: 'want' } } });
  await page.locator('#changes').click();
  await expect(page.locator('.chg')).toContainText('Mark removed.');
  st.status = 500;
  await page.getByRole('button', { name: 'Undo change to Switzy' }).click();
  await expect(page.locator('.chg')).toContainText('The undo didn’t save.');
  st.status = 201;
  await page.locator('#sheet').getByRole('button', { name: 'Try again: Switzy' }).click();
  await expect(page.locator('#sheet')).toContainText('Nothing is waiting now.');
  expect(st.marks.switzy.mark).toBe('want');
  await page.keyboard.press('Escape');
  await expect(page.locator('#w-genre')).toBeFocused();                                // its opener is gone: focus still lands somewhere
});

test('a slow re-read never overwrites a newer save', async ({ page, context }) => {
  const st = await open(page, context), h = gate(); st.holdRead = h.p;
  await page.waitForTimeout(2100);
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.waitForTimeout(200);
  await mk(page, 'switzy', 'Want').click();
  await expect(cell(page, 'switzy').locator('.note')).toContainText('Saved');
  st.holdRead = null; h.go();
  await page.waitForTimeout(400);
  await expect(mk(page, 'switzy', 'Want')).toHaveAttribute('aria-pressed', 'true');
});

test('text from the tables is shown, never run', async ({ page, context }) => {
  const x = '<img src=x onerror="window.__pwned=1">';
  await open(page, context, { library: [{ book_id: 'switzy', state: 'available', library: x, checked_at: NOW }, { book_id: 'cool-machine', state: 'hold', pos: 2, wait: x, library: x, checked_at: NOW }] });
  await expect(cell(page, 'switzy').locator('.tag')).toContainText(x);
  await cell(page, 'cool-machine').locator('.book').click();
  await expect(page.locator('#sheet .says')).toContainText('2nd in line');
  expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
});

test('a library row with gaps still reads as a sentence', async ({ page, context }) => {
  await open(page, context, { library: [{ book_id: 'switzy', state: 'hold', pos: null, wait: null, library: null, due: null, checked_at: NOW }, { book_id: 'cool-machine', state: 'loan', library: null, due: null, checked_at: NOW }] });
  await expect(cell(page, 'switzy').locator('.tag b')).toHaveText('On hold');
  await cell(page, 'switzy').locator('.book').click();
  await expect(page.locator('#sheet .says')).toHaveText('You have a hold.');
  await expect(page.locator('body')).not.toContainText(/null|undefined|NaN|Invalid/);
});

test('keyboard: W / N / R on a book, a number on a word, arrows between books, Escape shuts the tray', async ({ page, context }) => {
  await open(page, context);
  const first = page.locator('.cell').first(), b = first.locator('.book');
  await b.focus(); await page.keyboard.press('w');
  await expect(first.getByRole('button', { name: 'Want', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(b).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.cell').nth(1).locator('.book')).toBeFocused();
  await page.locator('#w-year').focus(); await page.keyboard.press('3');
  await expect(page.locator('#w-year')).toHaveText('2025');
  await expect(page.locator('#w-year')).toBeFocused();
  await expect(page.locator('.cell')).toHaveCount(69);
  await page.locator('#w-list').click();
  await page.locator('.choice').first().focus(); await page.keyboard.press('Escape');
  await expect(page.locator('#tray')).toBeHidden();
  await expect(page.locator('#w-list')).toBeFocused();
});

test('the admin: marks are inert in the pop-up, by keyboard, and in the changes panel', async ({ page, context }) => {
  const st = await open(page, context, { canMark: false, marks: { switzy: { mark: 'want' } } });
  await expect(page.locator('#viewer')).toHaveText('Barb’s choices. Only she can change them.');
  await cell(page, 'cool-machine').locator('.book').focus(); await page.keyboard.press('w');
  await cell(page, 'cool-machine').locator('.book').click();
  for (const n of ['Want', 'Not for me', 'Read']) await expect(page.locator('#sheet').getByRole('button', { name: n, exact: true })).toBeDisabled();
  await page.keyboard.press('Escape');
  await page.locator('#changes').click();
  await expect(page.locator('.chg')).toHaveCount(1);
  await expect(page.locator('#sheet').getByRole('button', { name: /Undo/ })).toHaveCount(0);
  expect(st.posts).toEqual([]);
});

test('a failed load says so and Try again opens it — never an empty shelf', async ({ page, context }) => {
  const st = await open(page, context);
  await expect(page.locator('.cell')).toHaveCount(189);
  st.readStatus = 500;
  await page.reload();
  await expect(page.getByText('The bookshelf didn’t open.')).toBeVisible();
  await expect(page.locator('.cell')).toHaveCount(0);
  st.readStatus = 200;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('.cell')).toHaveCount(189);
});

test('a stale sign-in with no signal says so and Try again recovers — never a blank page', async ({ page, context }) => {
  await open(page, context);
  await context.addInitScript(() => { const k = 'press:family:v1', s = JSON.parse(localStorage.getItem(k)); s.expires_at = 1; localStorage.setItem(k, JSON.stringify(s)); });
  let down = true;
  await context.route('**/auth/v1/token**', (r) => down ? r.abort() : r.fulfill({ status: 200, headers: CORS, contentType: 'application/json', body: JSON.stringify({ access_token: 'h.p.s', refresh_token: 'r2', expires_in: 3600, user: { email: 'reader@family.test' } }) }));
  await page.reload();
  await expect(page.getByText('The bookshelf didn’t open.')).toBeVisible();
  down = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('.cell')).toHaveCount(189);
});

test('a Want carried out before: ready says Mark will get it; a hold that ended makes no promise of a new one', async ({ page, context }) => {
  const done = { mark: 'want', applied: 'want' };
  await open(page, context, { marks: { switzy: done, 'cool-machine': done }, library: [{ book_id: 'switzy', state: 'available', library: 'Riverside', checked_at: NOW }, { book_id: 'cool-machine', state: 'none', checked_at: NOW }] });
  await cell(page, 'switzy').locator('.book').click();
  await expect(page.locator('.reply')).toHaveText('It isn’t borrowed yet; Mark will get it at his next update.');
  await page.keyboard.press('Escape');
  await cell(page, 'cool-machine').locator('.book').click();
  await expect(page.locator('.reply')).toHaveText('It isn’t on hold now; Mark will look at it at his next update.');
});

test('a book ready to borrow is still her hold: the lines under it match what the update will do', async ({ page, context }) => {
  await open(page, context, { library: [{ book_id: 'switzy', state: 'available', library: 'Riverside', checked_at: NOW }] });
  await mk(page, 'switzy', 'Want').click();
  await expect(cell(page, 'switzy').locator('.note')).toHaveText('Saved');
  await mk(page, 'switzy', 'Read').click();
  await expect(cell(page, 'switzy').locator('.note')).toHaveText('Saved. Hold ends next update.');
});

test('covers ask for no referrer and load lazily; no Google Fonts; the page-level gate targets are 44px', () => {
  const src = readFileSync(join(ROOT, 'bookshelf.html'), 'utf8');
  expect(src).toContain("img.referrerPolicy='no-referrer'");
  expect(src).toContain("img.loading='lazy'");
  expect(src).not.toMatch(/fonts\.g(oogleapis|static)\.com/);
  expect(src).toMatch(/html #family-gate \.fg-back\{[^}]*min-height:44px/);
  expect(src).not.toMatch(/\{\{|sc-for|sc-if|DCLogic/);
  const app = src.slice(src.lastIndexOf('<script>'));
  expect(app).not.toMatch(/innerHTML|insertAdjacentHTML|outerHTML|document\.write/);
});

test('"Saved" shows for a moment, then goes; the choice and the change count stay', async ({ page, context }) => {
  await open(page, context, { library: [{ book_id: 'switzy', state: 'hold', pos: 3, wait: 'About 4 weeks', library: 'Riverside', checked_at: NOW }] });
  await mk(page, 'switzy', 'Not for me').click();
  await expect(cell(page, 'switzy').locator('.note')).toHaveText('Saved. Hold ends next update.');
  await expect(cell(page, 'switzy').locator('.note')).toBeHidden({ timeout: 6000 });
  await expect(mk(page, 'switzy', 'Not for me')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#changes')).toHaveText('1 change for Mark');
  await cell(page, 'switzy').locator('.book').click();
  await expect(page.locator('.reply')).toHaveText('Your hold will be released at Mark’s next update, not before.');
});

test('a book at neither library says so on its cover, sorts last, and a Want makes no promise of a hold', async ({ page, context }) => {
  await open(page, context, { library: [{ book_id: 'the-traveler', state: 'none', wait: 'Not at your libraries', library: null, checked_at: NOW }, { book_id: 'switzy', state: 'none', wait: null, checked_at: NOW }] });
  await expect(cell(page, 'the-traveler').locator('.tag')).toHaveText('Not at your libraries');
  await expect(cell(page, 'switzy').locator('.tag')).toBeHidden();
  await expect(page.locator('.cell').last()).toHaveAttribute('data-id', 'the-traveler');
  await cell(page, 'the-traveler').locator('.book').click();
  await page.locator('#sheet').getByRole('button', { name: 'Want' }).click();
  await expect(page.locator('.reply')).toContainText('Your libraries don’t have it yet');
});

test('sort buttons re-order at once; a list starts in its own order and offers it back; the choice is remembered', async ({ page, context }) => {
  await open(page, context);
  const sort = (n) => page.locator('#sorts').getByRole('button', { name: n }), titles = () => page.locator('.t').allTextContents();
  await expect(sort('Availability')).toHaveAttribute('aria-pressed', 'true');
  await expect(sort('List order')).toBeHidden();
  await sort('A to Z').click();
  const t = (await titles()).map((x) => x.replace(/^(the|an?) /i, ''));
  expect(t).toEqual([...t].sort((a, b) => a.localeCompare(b, 'en')));
  await sort('Newest').click();
  const pub = Object.fromEntries(JSON.parse(readFileSync(join(ROOT, 'bookshelf-assets/books.json'), 'utf8')).books.map((b) => [b.id, b.published || '']));
  const d = (await page.locator('.cell').evaluateAll((els) => els.map((e) => e.dataset.id))).map((i) => pub[i]);
  expect(d).toEqual([...d].sort().reverse());
  await page.locator('#w-list').click(); await page.locator('.choice', { hasText: 'NYT 10 Best' }).click();
  await expect(sort('List order')).toHaveAttribute('aria-pressed', 'true');
  expect((await page.locator('.num').allTextContents()).slice(0, 5)).toEqual(['1', '2', '3', '4', '5']);
  await sort('A to Z').click();
  await expect(page.locator('.group')).toHaveCount(0);
  await page.reload(); await expect(page.locator('.cell')).toHaveCount(20);
  await expect(sort('A to Z')).toHaveAttribute('aria-pressed', 'true');
});

test('the pop-up names the genre and the publication date, with no keyboard help; the page links back to the Family Wing', async ({ page, context }) => {
  await open(page, context);
  await expect(page.getByRole('link', { name: 'Family Wing' })).toHaveAttribute('href', 'index.html?view=family');
  await cell(page, 'the-disappearers').locator('.book').click();
  await expect(page.locator('.kind')).toHaveText(['Fiction', 'Historical Fiction']);
  await expect(page.locator('#sheet')).toContainText('Published Sep 3, 2026');
  await expect(page.locator('#sheet')).not.toContainText('Keyboard');
});

test('the pop-up tells more than the card: every book has a full paragraph, and that is what opens', async ({ page, context }) => {
  const books = JSON.parse(readFileSync(join(ROOT, 'bookshelf-assets/books.json'), 'utf8')).books;
  for (const b of books) {
    const words = (b.about || '').split(/\s+/).length;
    expect(words, b.id).toBeGreaterThanOrEqual(40); expect(words, b.id).toBeLessThanOrEqual(125);
  }
  await open(page, context);
  const b = books.find((x) => x.id === 'cool-machine');
  await expect(cell(page, b.id).locator('.blurb')).toHaveText(b.blurb);
  await cell(page, b.id).locator('.book').click();
  await expect(page.locator('#sheet .about')).toHaveText(b.about);
  await expect(page.locator('#sheet')).not.toContainText(b.blurb);
});
