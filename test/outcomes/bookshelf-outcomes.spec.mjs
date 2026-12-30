// Black-box OUTCOME tests for the Bookshelf page (/bookshelf.html), one Given/When/Then per acceptance criterion.
// Written from the rendered page only: every locator is a role or the words a reader sees. All network is faked.
import { test, expect } from '@playwright/test';
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const BOOKS = JSON.parse(readFileSync(path.join(ROOT, 'bookshelf-assets/books.json'), 'utf8')).books;
const SUPABASE = 'eepjhpyziczrxvirczio.supabase.co';
const COVERS = 'i.gr-assets.com';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };

let server, base;
test.beforeAll(async () => {
  server = http.createServer(async (req, res) => {
    const file = path.join(ROOT, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    try {
      const body = await readFile(file);
      res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
      res.end(body);
    } catch { res.writeHead(404); res.end(); }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
test.afterAll(() => new Promise((r) => { server.closeAllConnections?.(); server.close(r); }));

// ---- the fake backend -------------------------------------------------------------------------------------------
async function given(page, { signedIn = true, admin = false, marks = [], library = [], coversFail = false } = {}) {
  const fake = { marks: marks.map((m) => ({ applied_mark: null, ...m })), library, posts: [], reads: [], stray: [], hosts: new Set(), failSaves: false, offline: false };
  const context = page.context();
  page.on('request', (r) => { const u = new URL(r.url()); if (/^(https?|wss?):$/.test(u.protocol)) fake.hosts.add(u.host); });
  page.on('websocket', (w) => fake.hosts.add(new URL(w.url()).host));
  if (signedIn) {
    await context.addInitScript(() => localStorage.setItem('press:family:v1', JSON.stringify({
      access_token: 'h.p.s', refresh_token: 'r', expires_at: Date.now() + 3600e3, email: 'reader@family.test', name: 'Reader' })));
  }
  const answer = (route, body, status = 200) => {
    if (fake.offline) return route.abort('internetdisconnected');
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS });
    return route.fulfill({ status, headers: { ...CORS, 'content-type': 'application/json' }, body: status === 204 ? '' : JSON.stringify(body) });
  };
  await context.route('**/*', (route) => {
    const url = route.request().url();
    if (url.startsWith(base)) return route.continue();
    fake.stray.push(url);
    return route.abort();
  });
  await context.route(`https://${COVERS}/**`, (route) => (coversFail ? route.abort() : route.fulfill({ contentType: 'image/png', headers: CORS, body: PNG })));
  await context.route('**/auth/v1/**', (route) => answer(route, {}));
  await context.route('**/rest/v1/rpc/press_access_has', (route) => answer(route, true));
  await context.route('**/rest/v1/rpc/press_access_touch', (route) => answer(route, null, 204));
  await context.route('**/rest/v1/rpc/press_bookshelf_can_mark', (route) => answer(route, !admin));
  await context.route('**/rest/v1/press_bookshelf_marks*', (route) => {
    const req = route.request();
    if (req.method() === 'POST') {
      const row = [].concat(req.postDataJSON())[0];
      fake.posts.push(row);
      if (fake.failSaves) return answer(route, { message: 'boom' }, 500);
      if (fake.offline) return answer(route);
      let hit = fake.marks.find((m) => m.book_id === row.book_id);
      if (hit) hit.mark = row.mark;
      else fake.marks.push(hit = { book_id: row.book_id, mark: row.mark, applied_mark: null });
      return answer(route, [hit], 201);
    }
    if (req.method() === 'GET') fake.reads.push('marks');
    return answer(route, fake.marks);
  });
  await context.route('**/rest/v1/press_bookshelf_library*', (route) => {
    if (route.request().method() === 'GET') fake.reads.push('library');
    return answer(route, fake.library);
  });
  return fake;
}

const lib = (book, state, extra = {}) => ({ book_id: book.id, state, pos: null, wait: null, library: 'Fulton', due: null, checked_at: '2026-12-20T17:00:00Z', ...extra });

// ---- what a reader sees -----------------------------------------------------------------------------------------
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const cover = (page, book) => page.getByRole('button', { name: new RegExp(`(^|\\. )${esc(book.title)} by ${esc(book.author)}\\.`) });
const covers = (page) => page.getByRole('button', { name: new RegExp(` by (${[...new Set(BOOKS.map((b) => esc(b.author)))].join('|')})\\.`) });
const choices = (page) => page.getByRole('group', { name: /choice for / });
const choice = (page, book, name) => page.getByRole('group', { name: new RegExp(`choice for ${esc(book.title)}$`) }).getByRole('button', { name, exact: true });
const pressed = (loc) => expect(loc).toHaveAttribute('aria-pressed', 'true');
const notPressed = (loc) => expect(loc).not.toHaveAttribute('aria-pressed', 'true');
const word = (page, kind) => page.getByRole('button', { name: new RegExp(`^${kind}: .* Change$`) });
const changes = (page, n) => page.getByRole('button', { name: `${n} change${n === 1 ? '' : 's'} for Mark` });
const DIDNT_SAVE = /didn.t save/i;

async function open(page) {
  await page.goto(`${base}/bookshelf.html`);
  await expect(choices(page).first()).toBeVisible();
}
async function options(page, kind) {
  const group = page.getByRole('group', { name: kind, exact: true });
  if (!(await group.isVisible())) await word(page, kind).click();
  await expect(group).toBeVisible();
  return group.getByRole('button');
}
async function pick(page, kind, label) {
  await (await options(page, kind)).filter({ hasText: new RegExp(`^\\s*${esc(label)}\\s*\\d+\\s*$`) }).click();
  await expect(page.getByRole('group', { name: kind, exact: true })).toBeHidden();
}
const listed = (page) => choices(page).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') || '').map((s) => s.replace(/^.*?choice for /, '')));
const onList = (list, year, genre) => BOOKS.flatMap((b) => b.lists.filter((l) => l.list === list && l.year === year && l.genre === genre).map((l) => ({ ...l, book: b }))).sort((a, b) => a.pos - b.pos);

const B2026 = BOOKS.filter((b) => b.year === 2026);
const B2025 = BOOKS.filter((b) => b.year === 2025);
const [A, B, C, D] = B2026;

// ---- the criteria -----------------------------------------------------------------------------------------------
test('1. Given a signed-in reader, when the page opens, then all 189 books show with Want / Not for me / Read under each', async ({ page }) => {
  await given(page);
  await open(page);
  expect(BOOKS).toHaveLength(189);
  await expect(choices(page)).toHaveCount(189);
  await expect(covers(page)).toHaveCount(189);
  expect((await listed(page)).sort()).toEqual(BOOKS.map((b) => b.title).sort());
  for (const name of ['Want', 'Not for me', 'Read']) {
    await expect(choices(page).getByRole('button', { name, exact: true })).toHaveCount(189);
  }
  for (const book of [BOOKS[0], BOOKS[100], BOOKS[188]]) {
    const top = await cover(page, book).boundingBox();
    for (const name of ['Want', 'Not for me', 'Read']) {
      await expect(choice(page, book, name)).toBeVisible();
      const box = await choice(page, book, name).boundingBox();
      expect(box.y, `${name} sits under ${book.title}`).toBeGreaterThan(top.y + top.height / 2);
    }
  }
});

test('2. Given the filter sentence, when any choice is picked, then the books narrow to exactly the count that choice showed', async ({ page }) => {
  test.setTimeout(120_000);
  await given(page, {
    marks: [{ book_id: A.id, mark: 'want' }, { book_id: B.id, mark: 'read' }, { book_id: B2025[0].id, mark: 'want' }],
    library: [lib(A, 'hold', { pos: 3 }), lib(C, 'available'), lib(D, 'loan', { due: '2027-01-10' }), lib(B2025[1], 'none')],
  });
  await open(page);
  const everyChoiceKeepsItsPromise = async (kind) => {
    const labels = (await (await options(page, kind)).allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
    const counts = {};
    for (const text of labels) {
      const m = text.match(/^(.*?) ?(\d+)$/);
      expect(m, `"${text}" shows a count`).not.toBeNull();
      await pick(page, kind, m[1]);
      await expect(choices(page), `${kind}: ${text}`).toHaveCount(Number(m[2]));
      counts[m[1]] = await listed(page);
    }
    await pick(page, kind, labels[0].replace(/ ?\d+$/, ''));
    return counts;
  };
  const titles = (f) => BOOKS.filter(f).map((b) => b.title).sort();
  const kind = await everyChoiceKeepsItsPromise('Kind of book');
  for (const g of ['Fiction', 'Historical Fiction', 'Mystery & Thriller', 'Non-Fiction']) expect(kind[g].sort(), g).toEqual(titles((b) => b.genres.includes(g)));
  const year = await everyChoiceKeepsItsPromise('Year');
  for (const y of [2025, 2026]) expect(year[y].sort(), String(y)).toEqual(titles((b) => b.year === y));
  const list = await everyChoiceKeepsItsPromise('Book list');
  expect(list['NYT 10 Best'].sort()).toEqual(titles((b) => b.lists.some((l) => l.list === 'nyt')));
  expect(list['Goodreads Choice'].sort()).toEqual(titles((b) => b.lists.some((l) => l.list === 'goodreads')));
  const status = await everyChoiceKeepsItsPromise('Status');
  expect(status.Want.sort()).toEqual([A.title, B2025[0].title].sort());
  expect(status.Read).toEqual([B.title]);
  expect(status['On hold']).toEqual([A.title]);
  expect(status.Available).toEqual([C.title]);
  // and still true once other parts of the sentence are already set
  await pick(page, 'Year', '2025');
  await pick(page, 'Kind of book', 'Fiction');
  await everyChoiceKeepsItsPromise('Book list');
  await everyChoiceKeepsItsPromise('Status');
});

test('3. Given the NYT 10 Best, when it is picked, then each group runs 1 to 5 in its own order with numbers', async ({ page }) => {
  await given(page, { library: [lib(onList('nyt', 2026, 'Fiction')[3].book, 'available')] });
  await open(page);
  await pick(page, 'Book list', 'NYT 10 Best');
  for (const year of ['2026', '2025']) {
    await pick(page, 'Year', year);
    await expect(choices(page)).toHaveCount(10);
    const names = await covers(page).evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') || e.textContent));
    const expected = ['Fiction', 'Non-Fiction'].flatMap((g) => onList('nyt', Number(year), g).map((l) => `Number ${l.pos}. ${l.book.title} by ${l.book.author}.`));
    expect(expected).toHaveLength(10);
    names.forEach((n, i) => expect(n.startsWith(expected[i]), `${year} place ${i + 1}: "${n}" should start "${expected[i]}"`).toBe(true));
    let last = null;
    for (const g of ['Fiction', 'Non-Fiction']) {
      const heading = page.getByRole('heading', { name: g, exact: true });
      await expect(heading).toBeVisible();
      if (last) expect((await heading.boundingBox()).y).toBeGreaterThan(last.y);
      last = null;
      for (const { pos, book } of onList('nyt', Number(year), g)) {
        await expect(cover(page, book).getByText(String(pos), { exact: true })).toBeVisible();
        const box = await cover(page, book).boundingBox();
        if (last) expect(box.y > last.y + 20 || box.x > last.x, `${book.title} comes after the one before it`).toBe(true);
        last = box;
      }
    }
  }
});

test('4. Given Goodreads Choice, when it is picked, then books say Winner / Finalist / Opening round and never a number', async ({ page }) => {
  await given(page);
  await open(page);
  await pick(page, 'Book list', 'Goodreads Choice');
  await expect(choices(page)).toHaveCount(120);
  const seen = await covers(page).evaluateAll((els) => els.map((e) => ({ name: e.getAttribute('aria-label') || '', lines: e.innerText.split('\n').map((s) => s.trim()).filter(Boolean) })));
  expect(seen).toHaveLength(120);
  const WORDS = { winner: 'Winner', finalist: 'Finalist', opening: 'Opening round' };
  for (const { name, lines } of seen) {
    const book = BOOKS.find((b) => name.includes(`${b.title} by ${b.author}.`));
    const rounds = book.lists.filter((l) => l.list === 'goodreads').map((l) => WORDS[l.round]);
    expect(rounds.some((r) => lines.includes(r) && name.startsWith(`${r}. `)), `${book.title} says ${rounds}`).toBe(true);
    expect(lines.filter((l) => /^(#|no\.?|number)?\s*\d+(st|nd|rd|th)?\.?$/i.test(l) && l !== book.title), `${book.title} shows no number`).toEqual([]);
    expect(name).not.toMatch(/^number \d/i);
  }
  const winner = onList('goodreads', 2026, 'Fiction').find((l) => l.round === 'winner').book;
  await cover(page, winner).click();
  const line = page.getByRole('dialog').getByRole('listitem').filter({ hasText: 'Goodreads' });
  await expect(line).toContainText(/winner/i);
  await expect(line).not.toContainText(/number|\b\d{1,2}\b/i);
});

test('5. Given a book, when Want is tapped, then it is marked, saved and listed as 1 change for Mark; a second tap or Undo clears it', async ({ page }) => {
  const fake = await given(page);
  await open(page);
  const want = choice(page, A, 'Want');
  await notPressed(want);
  await expect(changes(page, 1)).toHaveCount(0);
  await want.click();
  await pressed(want);
  await expect.poll(() => fake.marks.find((m) => m.book_id === A.id)?.mark).toBe('want');
  await expect(changes(page, 1)).toBeVisible();
  await want.click();
  await notPressed(want);
  await expect.poll(() => fake.marks.find((m) => m.book_id === A.id)?.mark ?? null).toBeNull();
  await expect(changes(page, 1)).toHaveCount(0);

  await want.click();
  await changes(page, 1).click();
  const panel = page.getByRole('dialog');
  await expect(panel).toBeVisible();
  await expect(panel.getByText(A.title, { exact: true })).toBeVisible();
  await panel.getByRole('button', { name: /^Undo/ }).click();
  await expect(panel.getByText(A.title, { exact: true })).toBeHidden();
  await expect.poll(() => fake.marks.find((m) => m.book_id === A.id)?.mark ?? null).toBeNull();
  if (await page.getByRole('dialog').isVisible()) await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
  await notPressed(want);
  await expect(changes(page, 1)).toHaveCount(0);
});

test('6. Given saves are failing, when a mark is tapped, then the book goes back as it was and says so with Try again, which then saves', async ({ page }) => {
  const fake = await given(page, { marks: [{ book_id: A.id, mark: 'read', applied_mark: 'read' }] });
  await open(page);
  await pressed(choice(page, A, 'Read'));
  fake.failSaves = true;
  await choice(page, A, 'Want').click();
  await expect(page.getByText(DIDNT_SAVE).first()).toBeVisible();
  await notPressed(choice(page, A, 'Want'));
  await pressed(choice(page, A, 'Read'));
  expect(fake.posts.length).toBeGreaterThan(0);
  const again = page.getByRole('button', { name: new RegExp(`^Try again.*${esc(A.title)}`) });
  await expect(again).toBeVisible();
  await expect(again).toHaveText('Try again');
  fake.failSaves = false;
  await again.click();
  await pressed(choice(page, A, 'Want'));
  await notPressed(choice(page, A, 'Read'));
  await expect.poll(() => fake.marks.find((m) => m.book_id === A.id).mark).toBe('want');
  await expect(again).toHaveCount(0);
});

test('7. Given the reader is offline, when a mark is tapped, then it says it did not save and the book is not left marked', async ({ page }) => {
  const fake = await given(page);
  await open(page);
  fake.offline = true;
  await page.context().setOffline(true);
  await choice(page, A, 'Want').click();
  await expect(page.getByText(DIDNT_SAVE).first()).toBeVisible();
  await notPressed(choice(page, A, 'Want'));
  await expect(page.getByText(/^Saved\b/)).toHaveCount(0);
  expect(fake.marks).toEqual([]);
  await page.context().setOffline(false);
  fake.offline = false;
});

test('8. Given Mark is signed in, when he opens the page, then he sees the marks but cannot change them and is told why', async ({ page }) => {
  const fake = await given(page, { admin: true, marks: [{ book_id: A.id, mark: 'want' }, { book_id: B.id, mark: 'read' }] });
  await open(page);
  await expect(page.getByText(/^Barb['’]s choices\. Only she can change them\.$/)).toBeVisible();
  await pressed(choice(page, A, 'Want'));
  await pressed(choice(page, B, 'Read'));
  for (const book of [A, B, C]) for (const name of ['Want', 'Not for me', 'Read']) await expect(choice(page, book, name)).toBeDisabled();
  await choice(page, C, 'Want').click({ force: true });
  await choice(page, A, 'Want').click({ force: true });
  await cover(page, C).click();
  for (const name of ['Want', 'Not for me', 'Read']) await expect(page.getByRole('dialog').getByRole('button', { name, exact: true })).toBeDisabled();
  await page.keyboard.press('Escape');
  const panelButton = page.getByRole('button', { name: /changes? for Mark/ });
  if (await panelButton.count()) {
    await panelButton.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('dialog').getByRole('button', { name: /undo/i, disabled: false })).toHaveCount(0);
    await page.keyboard.press('Escape');
  }
  await pressed(choice(page, A, 'Want'));
  await notPressed(choice(page, C, 'Want'));
  expect(fake.posts).toEqual([]);
});

test('9. Given the shelf, when a cover is tapped, then the book opens in a pop-up; Close and Escape return to it and the page behind stays put', async ({ page, browserName }) => {
  await given(page);
  await open(page);
  const book = BOOKS[40];
  const button = cover(page, book);
  const dialog = page.getByRole('dialog');
  for (const how of ['Close', 'Escape']) {
    await button.scrollIntoViewIfNeeded();
    const top = () => button.evaluate((e) => Math.round(e.getBoundingClientRect().top));
    await button.click();
    await expect(dialog).toBeVisible();
    const before = await top();
    await expect(dialog.getByRole('heading', { name: book.title })).toBeVisible();
    await expect(dialog.getByText(book.author).first()).toBeVisible();
    await expect(dialog.getByText(book.blurb)).toBeVisible();
    // try to move the page behind
    if (browserName === 'chromium') { // phone WebKit has no wheel in Playwright
      const box = await dialog.boundingBox();
      await page.mouse.move(5, 5);
      await page.mouse.wheel(0, 900);
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      for (let i = 0; i < 4; i++) await page.mouse.wheel(0, 900);
    }
    await page.keyboard.press('PageDown');
    await page.waitForTimeout(400);
    expect(await top(), 'the page behind did not move').toBe(before);
    const locked = await page.evaluate(() => [document.documentElement, document.body].some((e) => { const s = getComputedStyle(e); return /hidden|clip/.test(s.overflowY) || s.position === 'fixed'; }));
    expect(locked, 'the page behind is locked').toBe(true);
    if (how === 'Close') await dialog.getByRole('button', { name: 'Close' }).click();
    else await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();
    await expect(button).toBeInViewport();
    expect(Math.abs((await top()) - before), 'the shelf is where it was').toBeLessThanOrEqual(2);
  }
});

test('10. Given a sentence no book answers, when it is picked, then an empty state offers the way back to everything', async ({ page }) => {
  await given(page);
  await open(page);
  await pick(page, 'Book list', 'Goodreads Choice');
  await pick(page, 'Kind of book', 'Non-Fiction');
  await expect(choices(page)).toHaveCount(0);
  const message = page.getByText(/^No book/i);
  await expect(message).toBeVisible();
  const back = page.getByRole('button', { name: 'Show everything' }).last();
  await expect(back).toBeVisible();
  expect((await back.boundingBox()).y).toBeGreaterThan((await message.boundingBox()).y);
  await back.click();
  await expect(choices(page)).toHaveCount(189);
  await expect(message).toBeHidden();
});

test('11. Given covers cannot load, when the shelf shows, then each is a plain card with its title and author', async ({ page }) => {
  await given(page, { coversFail: true });
  await open(page);
  for (const book of [A, B, C]) {
    const button = cover(page, book);
    await button.scrollIntoViewIfNeeded();
    const box = await button.boundingBox();
    // where the reader sees each piece of text: once on the plain card, once in the caption below it
    const places = (text) => button.evaluate((el, want) => {
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const out = [];
      while (walk.nextNode()) {
        const node = walk.currentNode;
        if (node.data.trim() !== want || !node.parentElement.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        const r = range.getBoundingClientRect();
        if (r.width > 1 && r.height > 1) out.push(r.top - el.getBoundingClientRect().top);
      }
      return out;
    }, text);
    for (const text of [book.title, book.author]) {
      await expect.poll(async () => (await places(text)).length, { message: `"${text}" is on the plain card and in the caption` }).toBe(2);
      const [card, caption] = await places(text);
      expect(card, `"${text}" is in the cover space`).toBeLessThan(box.width);
      expect(caption, `"${text}" is also under it`).toBeGreaterThan(box.width);
    }
    const broken = await button.locator('img').evaluateAll((els) => els.filter((e) => e.complete && !e.naturalWidth && e.checkVisibility({ visibilityProperty: true, opacityProperty: true })).length);
    expect(broken, 'no broken picture shows').toBe(0);
  }
});

test('12. Given library rows, when the page opens, then it says when the library was last checked, and nothing when there are none', async ({ page, browser }, info) => {
  await given(page, { library: [
    lib(A, 'hold', { checked_at: '2026-12-03T17:00:00Z' }), lib(B, 'none', { checked_at: '2026-12-14T17:00:00Z' }), lib(C, 'loan', { checked_at: '2026-11-30T17:00:00Z' })] });
  await open(page);
  await expect(page.getByText('Library checked Dec 14', { exact: true })).toBeVisible();
  await expect(page.getByText(/library checked/i)).toHaveCount(1);

  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = info.project.use;
  const other = await browser.newContext({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });
  const empty = await other.newPage();
  await given(empty, { library: [] });
  await open(empty);
  await expect(choices(empty)).toHaveCount(189);
  await expect(empty.getByText(/\bchecked\b/i).filter({ visible: true })).toHaveCount(0);
  await other.close();
});

test('13. Given a 2025 book, when Want is tapped, then it says Mark will see this at his next update', async ({ page }) => {
  await given(page);
  await open(page);
  const book = B2025.find((b) => b.lists.every((l) => l.year === 2025));
  await choice(page, book, 'Want').click();
  await cover(page, book).click();
  await expect(page.getByText(/^(Saved\. )?Mark will see this at his next update\.$/).filter({ visible: true }).first()).toBeVisible();
});

test('14. Given a book on hold, when Read is tapped, then it says the hold ends at Mark’s next update', async ({ page }) => {
  await given(page, { library: [lib(A, 'hold', { pos: 3, wait: '2 weeks' })] });
  await open(page);
  await choice(page, A, 'Read').click();
  await pressed(choice(page, A, 'Read'));
  await expect(page.getByText(/hold ends (at Mark['’]s )?next update/i).filter({ visible: true }).first()).toBeVisible();
});

test('15. Given read and not-for-me books, when Hide is on, then they go, while a book just marked stays until the next filter change', async ({ page }) => {
  const fake = await given(page);
  await open(page);
  await choice(page, A, 'Read').click();
  await choice(page, B, 'Not for me').click();
  await expect.poll(() => fake.marks.filter((m) => m.mark).length).toBe(2);
  await page.reload();
  await expect(choices(page)).toHaveCount(189);
  const hide = (name) => page.getByRole('button', { name, exact: true }).or(page.getByRole('checkbox', { name, exact: true }));
  await hide('Hide read').click();
  await expect(choice(page, A, 'Read')).toHaveCount(0);
  await expect(choices(page)).toHaveCount(188);
  await hide('Hide not for me').click();
  await expect(choice(page, B, 'Read')).toHaveCount(0);
  await expect(choices(page)).toHaveCount(187);

  await choice(page, C, 'Read').click();
  await choice(page, D, 'Not for me').click();
  await expect.poll(() => fake.marks.filter((m) => m.mark).length).toBe(4);
  await page.waitForTimeout(500);
  await pressed(choice(page, C, 'Read'));
  await pressed(choice(page, D, 'Not for me'));
  await pick(page, 'Year', '2026');
  await expect(choices(page)).toHaveCount(B2026.length - 4);
  await expect(choice(page, C, 'Read')).toHaveCount(0);
  await expect(choice(page, D, 'Read')).toHaveCount(0);
  await hide('Hide read').click();
  await hide('Hide not for me').click();
  await expect(choices(page)).toHaveCount(B2026.length);
});

test('16. Given chosen filters, when the page reloads, then they are remembered', async ({ page }) => {
  await given(page, { marks: [A, B].map((b) => ({ book_id: b.id, mark: 'read', applied_mark: 'read' })) });
  await open(page);
  await pick(page, 'Year', '2026');
  await pick(page, 'Kind of book', 'Fiction');
  await pick(page, 'Book list', 'The New Yorker');
  await page.getByRole('button', { name: 'Hide read', exact: true }).click();
  const before = await listed(page);
  expect(before).not.toContain(B.title);
  await page.reload();
  await expect(word(page, 'Year')).toHaveText('2026');
  await expect(word(page, 'Kind of book')).toHaveText(/^fiction$/i);
  await expect(word(page, 'Book list')).toHaveText(/New Yorker/);
  await pressed(page.getByRole('button', { name: 'Hide read', exact: true }));
  await notPressed(page.getByRole('button', { name: 'Hide not for me', exact: true }));
  await expect.poll(() => listed(page)).toEqual(before);
  await pick(page, 'Status', 'Read');
  await page.reload();
  await expect(word(page, 'Status')).toHaveAccessibleName(/^Status: that I’ve read\./);
});

test('17. Given normal use, when the reader browses, marks and opens books, then only its own host, Supabase and the cover host are contacted', async ({ page }) => {
  const fake = await given(page, { library: [lib(A, 'available')] });
  await open(page);
  await choice(page, A, 'Want').click();
  await cover(page, B).click();
  await page.keyboard.press('Escape');
  await choices(page).last().scrollIntoViewIfNeeded();
  await page.waitForTimeout(1000);
  expect(fake.stray).toEqual([]);
  expect([...fake.hosts].sort()).toEqual([new URL(base).host, SUPABASE, COVERS].sort());
});

test('18. Given a mark made on another device, when the page regains focus, then it appears', async ({ page }) => {
  const fake = await given(page);
  await open(page);
  await notPressed(choice(page, B, 'Want'));
  fake.marks.push({ book_id: B.id, mark: 'want', applied_mark: null });
  fake.library = [lib(C, 'available')];
  await page.waitForTimeout(3000);
  await page.evaluate(() => { document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); window.dispatchEvent(new Event('focus')); });
  await pressed(choice(page, B, 'Want'));
  await expect(changes(page, 1)).toBeVisible();
  await expect(cover(page, C)).toContainText('Ready to borrow');
});

test('19. Given nobody is signed in, when the page opens, then no book shows and no marks or library request is made', async ({ page }) => {
  const fake = await given(page, { signedIn: false });
  await page.goto(`${base}/bookshelf.html`);
  await expect(page.getByRole('textbox', { name: /email/i })).toBeVisible();
  await page.waitForTimeout(1500);
  await expect(choices(page)).toHaveCount(0);
  await expect(covers(page)).toHaveCount(0);
  await expect(page.getByText(A.title, { exact: true }).filter({ visible: true })).toHaveCount(0);
  expect(fake.reads).toEqual([]);
  expect(fake.posts).toEqual([]);
});

test('20. Given one book is ready, when the lamp line is tapped, then the reader lands on the books ready to borrow', async ({ page }) => {
  const ready = B2025[60]; // far down the shelf, and outside the filter set below
  await given(page, { library: [lib(ready, 'available'), lib(A, 'hold', { pos: 2 })] });
  await open(page);
  const lamp = page.getByRole('button', { name: 'One book is ready for you' });
  await lamp.click();
  await expect(cover(page, ready)).toBeInViewport({ ratio: 0.5 });
  await expect(cover(page, ready)).toContainText('Ready to borrow');
  // also when the current sentence leaves the ready book out
  await page.evaluate(() => window.scrollTo(0, 0));
  await pick(page, 'Year', '2026');
  await expect(cover(page, ready)).toHaveCount(0);
  await lamp.click();
  await expect(cover(page, ready)).toBeInViewport({ ratio: 0.5 });
});
