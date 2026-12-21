// rally-plan.html static guards (arc/rally-plan; rally-v2 slice 3). The page is a public SHELL: one Supabase host, the shared press_tasks
// shape, non-blocking fonts, its own favicon. Run: node --test test/rally-plan.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const HTML = readFileSync(new URL('../rally-plan.html', import.meta.url), 'utf8');
const RALLY = readFileSync(new URL('../rally.html', import.meta.url), 'utf8');
const JS = HTML.slice(HTML.indexOf('<script>'));
const svgOf = (h) => Buffer.from(h.match(/rel="icon"[^>]+base64,([^"]+)"/)[1], 'base64').toString();

test('rally-plan: title, one icon (champagne on velvet, not rally.html\'s glyph), noindex', () => {
  assert.match(HTML, /<title>Rally plan<\/title>/);
  assert.match(HTML, /<meta name="page-title" content="Rally plan">/);
  assert.equal((HTML.match(/rel="icon"/g) || []).length, 1);
  const svg = svgOf(HTML);
  assert.match(svg, /fill="#0D1230"/); assert.match(svg, /stroke="#E8D3A2"/);
  assert.notEqual(svg, svgOf(RALLY));
  assert.match(HTML, /<meta name="robots" content="noindex">/);
});
test('rally-plan: Google Fonts never block the first paint (print-media swap, display=swap)', () => {
  const sheets = HTML.match(/<link[^>]+rel="stylesheet"[^>]*>/g) || [];
  assert.equal(sheets.length, 1);
  assert.match(sheets[0], /fonts\.googleapis\.com/); assert.match(sheets[0], /display=swap/);
  assert.match(sheets[0], /media="print"/); assert.match(sheets[0], /onload="this\.media='all'"/);
});
test('rally-plan: one Supabase host, the shared press_tasks REST shape, rally.html\'s project and key', () => {
  const hosts = (HTML.match(/https:\/\/[a-z0-9.-]+/gi) || []).filter((u) => !/fonts\.(googleapis|gstatic)\.com|www\.w3\.org/.test(u));
  assert.deepEqual([...new Set(hosts)], ['https://eepjhpyziczrxvirczio.supabase.co']);
  for (const k of ["const SB_URL=", "const SB_KEY=", "const PAGE='rally'"]) {
    const line = (s) => s.split('\n').find((l) => l.startsWith(k));
    assert.equal(line(HTML), line(RALLY), k);
  }
  assert.equal((JS.match(/fetch\(/g) || []).length, 1);                     // one request helper (req)
});
test('rally-plan: judge codes only — normalised, both doors asked, no WORD-1234 game-pin parsing left', () => {
  assert.doesNotMatch(JS, /parseCode|WORD-1234|toUpperCase/);
  assert.doesNotMatch(HTML, /autocapitalize="characters"/);
  assert.match(JS, /const normCode=v=>String\(v==null\?'':v\)\.trim\(\)\.toLowerCase\(\)\.replace\(\/\[\^a-z0-9\]\/g,''\)/);
  assert.match(JS, /ask\('rally:j:'\+code\),ask\('rally:t:'\+code\)/);
  assert.match(JS, /getRows\(sid,'\*\.meta'\)/);
  assert.match(JS, /const BAD='That code isn\\'t right — check with Mark'/);
});
test('rally-plan: printable sheets are print-only, black on white, boxes never split', () => {
  assert.match(HTML, /#print\{display:none\}/);
  assert.match(HTML, /@media print\{[\s\S]*#app\{display:none !important\}[\s\S]*#print\{display:block !important/);
  assert.match(HTML, /\.pbox\{[^}]*break-inside:avoid/);
  assert.match(JS, /window\.print\(\)/);
});
test('rally-plan: the code is remembered on the device, never read from the URL', () => {
  assert.match(JS, /const LKEY='press:rally-plan:code'/);
  assert.doesNotMatch(JS, /decodeURIComponent\(\(location\.hash/);
  assert.doesNotMatch(JS, /signIn\([^)]*location/);
  assert.doesNotMatch(JS, /location\.href|URLSearchParams/);
  assert.deepEqual(JS.split('\n').filter((l) => l.includes('location.search')).map((l) => /history\.replaceState/.test(l)), [true]);   // only to keep the URL as is
  assert.doesNotMatch(JS, /normCode\([^)]*location/);
});
