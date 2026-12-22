// rally.html (arc/rally-v2) — the scoring function (pure; one for teams and judges) + static guards.
// The scoring block is cut out of the page by its markers and run here, so the page and the test share ONE source.
// Run: node --test test/rally.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const HTML = readFileSync(new URL('../rally.html', import.meta.url), 'utf8');
const JS = HTML.slice(HTML.indexOf('<script>') + 8, HTML.lastIndexOf('</script>'));
const block = JS.slice(JS.indexOf('/* ---- scoring'), JS.indexOf('/* ---- end scoring ---- */'));
const arr = (v) => (Array.isArray(v) ? v : []);
const F = new Function('arr', block + '\nreturn {scoreTeam, autoPts, isDone, shapeOf, maxOf};')(arr);

const M = (key, x, day = '') => ({ key, day, x });
const cfg = { fullCarol: 50, flairCap: 30, latePerMin: 2 };

test('scoring: pts — full points once answered by photo, text or count; nothing before', () => {
  const ms = [M('a', { pts: 10 })];
  assert.equal(F.scoreTeam(ms, cfg, {}, {}, {}).total, 0);
  assert.equal(F.scoreTeam(ms, cfg, { a: { items: [{ id: 1 }] } }, {}, {}).total, 10);
  assert.equal(F.scoreTeam(ms, cfg, { a: { text: '  answer ' } }, {}, {}).total, 10);
  assert.equal(F.scoreTeam(ms, cfg, { a: { text: '   ' } }, {}, {}).total, 0);
});
test('scoring: each+max(+bonus) — n = media items (else the stepper), capped, bonus only at max', () => {
  const ms = [M('c', { each: 2, max: 3, bonus: 5 })];
  const items = (n) => ({ c: { items: Array.from({ length: n }, (_, i) => ({ id: i })) } });
  assert.equal(F.scoreTeam(ms, cfg, items(1), {}, {}).total, 2);
  assert.equal(F.scoreTeam(ms, cfg, items(2), {}, {}).total, 4);
  assert.equal(F.scoreTeam(ms, cfg, items(3), {}, {}).total, 11);
  assert.equal(F.scoreTeam(ms, cfg, items(5), {}, {}).total, 11);
  assert.equal(F.scoreTeam(ms, cfg, { c: { n: 2 } }, {}, {}).total, 4);
  assert.equal(F.scoreTeam([M('c', { each: 4, max: 2 })], cfg, items(2), {}, {}).total, 8);
});
test('scoring: judged — base on upload (default 5), the judges then set the final; hidden 0 until scored; info 0', () => {
  const ms = [M('j', { judged: 20, base: 3 }), M('k', { judged: 20 }), M('h', { hidden: 15 }), M('i', { info: true })];
  const ans = { j: { items: [{ id: 1 }] }, k: { text: 'x' }, h: { text: 'x' }, i: { text: 'x' } };
  assert.equal(F.scoreTeam(ms, cfg, ans, {}, {}).total, 3 + 5);
  assert.equal(F.scoreTeam(ms, cfg, ans, { j: { pts: 18 }, h: { pts: 12 } }, {}).total, 18 + 5 + 12);
  assert.equal(F.scoreTeam(ms, cfg, {}, {}, {}).of, 3);                              // info never counts toward "done"
  assert.equal(F.maxOf({ judged: true, max: 40 }), 40);
});
test('scoring: a judges score REPLACES the automatic value; ok=false scores 0; clearing goes back to automatic', () => {
  const ms = [M('a', { pts: 10 })], ans = { a: { text: 'x' } };
  assert.equal(F.scoreTeam(ms, cfg, ans, { a: { pts: 4 } }, {}).total, 4);
  assert.equal(F.scoreTeam(ms, cfg, ans, { a: { pts: 0 } }, {}).total, 0);
  assert.equal(F.scoreTeam(ms, cfg, ans, { a: { ok: false } }, {}).total, 0);   // ✕ = no points, never minus
  assert.equal(F.scoreTeam(ms, cfg, ans, { a: { ok: true } }, {}).total, 10);
  assert.equal(F.scoreTeam(ms, cfg, ans, { a: { pts: null, note: 'n' } }, {}).total, 10);
  assert.equal(F.scoreTeam(ms, cfg, ans, { a: { pts: '' } }, {}).total, 10);
});
test('scoring: joker doubles one mission (positive only), flair capped, late × latePerMin', () => {
  const ms = [M('a', { pts: 10 }), M('b', { pts: 7 })], ans = { a: { text: 'x' }, b: { text: 'y' } };
  const s = F.scoreTeam(ms, cfg, ans, {}, { joker: 'a', flair: 45, late: 3 });
  assert.deepEqual([s.total, s.auto, s.joker, s.flair, s.late], [10 * 2 + 7 + 30 - 6, 17, 10, 30, 6]);
  assert.equal(F.scoreTeam(ms, cfg, ans, { a: { ok: false } }, { joker: 'a' }).total, 0 + 7);   // a ✕ mission is 0, so the joker adds nothing
  assert.equal(F.scoreTeam(ms, { flairCap: 5 }, ans, {}, { flair: 9 }).flair, 5);
  assert.equal(F.scoreTeam(ms, {}, ans, {}, { flair: 9 }).flair, 9);                 // default cap 30
});
test('scoring: Full Carol only with a positive score in all twelve Days, and only when missions carry Days', () => {
  const days = Array.from({ length: 12 }, (_, i) => M('d' + (i + 1), { pts: 1 }, String(i + 1)));
  const all = Object.fromEntries(days.map((m) => [m.key, { text: 'x' }]));
  assert.equal(F.scoreTeam(days, cfg, all, {}, {}).total, 12 + 50);
  const eleven = { ...all }; delete eleven.d7;
  assert.equal(F.scoreTeam(days, cfg, eleven, {}, {}).total, 11);
  const noDays = [M('a', { pts: 1 })];
  assert.equal(F.scoreTeam(noDays, cfg, { a: { text: 'x' } }, {}, {}).carol, 0);
  const s = F.scoreTeam(days, cfg, all, { d3: { pts: 5 } }, {});
  assert.deepEqual([s.auto, s.adjust, s.carol], [12, 4, 50]);
});

test('rally: one title, one icon, noindex, Google Fonts never block the first paint', () => {
  assert.match(HTML, /<title>Christmas Rally<\/title>/);
  assert.match(HTML, /<meta name="page-title" content="Christmas Rally">/);
  assert.equal((HTML.match(/rel="icon"/g) || []).length, 1);
  assert.match(HTML, /<meta name="robots" content="noindex">/);
  const sheets = HTML.match(/<link[^>]+rel="stylesheet"[^>]*>/g) || [];
  assert.equal(sheets.length, 1);
  assert.match(sheets[0], /display=swap/); assert.match(sheets[0], /media="print"/); assert.match(sheets[0], /onload="this\.media='all'"/);
});
test('rally: one Supabase host, no third-party script, the shared press_tasks + Storage shape', () => {
  const hosts = (HTML.match(/https:\/\/[a-z0-9.-]+/gi) || []).filter((u) => !/fonts\.googleapis\.com|www\.w3\.org/.test(u));
  assert.deepEqual([...new Set(hosts)], ['https://eepjhpyziczrxvirczio.supabase.co']);
  assert.equal((HTML.match(/<script/g) || []).length, 1);
  assert.match(JS, /const PAGE='rally';/);
  assert.match(JS, /'Prefer':'resolution=merge-duplicates,return=minimal'/);
  assert.match(JS, /\/storage\/v1\/object\/public\//);
  assert.match(JS, /'x-upsert','true'/);
});
test('rally: v2 codes only — no GAME-PIN parsing, no countdown/closed state, code never read from the URL', () => {
  assert.doesNotMatch(JS, /parseCode|WORD-1234|bookOpen|clockText|Starts in|Mission Book opens/);
  assert.doesNotMatch(JS, /decodeURIComponent\(\(location\.hash/);
  assert.match(JS, /'rally:t:'\+code/); assert.match(JS, /'rally:j:'\+code/);
  assert.match(JS, /That code isn't right — check with Mark/);
});
test('rally: file pickers have no capture attribute (camera OR library), photos + videos accepted', () => {
  assert.doesNotMatch(HTML, /capture=/);
  assert.match(JS, /accept="image\/\*"/); assert.match(JS, /accept="video\/\*"/);
  assert.match(JS, /indexedDB\.open\('press-rally'/);
  assert.match(JS, /const MAXB=50\*1024\*1024;/);
});
