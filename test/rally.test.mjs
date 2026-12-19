// rally.html behaviour guard (arc/rally-midnight). A reskin may change CSS, static markup and display-only formatting —
// never the data layer, sync ids, scoring, polling or the offline queue. This test strips ONLY the render functions and
// the marked display-only block, then hashes what is left of the script: it must equal the published base
// (blob 8514374, commit 5740509) byte for byte. Run: node --test test/rally.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const HTML = readFileSync(new URL('../rally.html', import.meta.url), 'utf8');

// The script with the render functions and the display-only block removed.
export function behaviourCore(html) {
  let js = html.slice(html.indexOf('<script>') + 8, html.lastIndexOf('</script>'));
  js = js.replace(/\/\* ---- display-only[\s\S]*?\/\* ---- end display-only ---- \*\/\n\n/, '');
  for (const name of ['missionCard', 'renderTeam', 'renderJudge', 'renderGate', 'sumHtml']) {
    const a = js.indexOf('function ' + name + '(');
    assert.ok(a >= 0, name + ' missing');
    let i = js.indexOf('{', a), depth = 0;
    for (; i < js.length; i++) { if (js[i] === '{') depth++; else if (js[i] === '}' && --depth === 0) break; }
    js = js.slice(0, a) + js.slice(i + 1);
  }
  return js;
}
const sha = s => createHash('sha256').update(s).digest('hex');

// sha256 of behaviourCore(<rally.html at 5740509>) — recomputed with `git show 5740509:rally.html`.
const BASE_CORE = 'dd69e3eb622f7ff965cc06924ddd3d735ed58ea41e20b9ec8e7eab6dfa1f5506';
// Every hook the flows and the private smoke test drive: ids, data-* attributes and the classes they select.
const HOOKS = ['id="app"', 'id="code"', 'id="go"', 'id="err"', 'id="clock"', 'id="sync"', 'id="jsum"', 'id="flash"',
  'data-act="tog"', 'data-act="inc"', 'data-act="dec"', 'data-act="grp"', 'data-act="zone"', 'data-act="hide"',
  'data-act="out"', 'data-act="refresh"', 'data-photo=', 'data-tab=', 'data-aud="ok"', 'data-aud="no"', 'data-shot=',
  'data-rel=', 'data-open=', 'data-rev=', 'data-seal=', 'data-sc="joker"', 'data-sc="flair"', 'data-sc="late"',
  'data-n=', 'class="team"', 'class="stats"', 'class="tabs"', 'class="chip"', 'class="card', 'class="banner"',
  "className='shot'", 'class="btn photo"', 'class="pill"'];

test('rally: data layer, scoring, sync, polling and offline queue are byte-identical to the published base', () => {
  assert.equal(sha(behaviourCore(HTML)), BASE_CORE);
});
test('rally: every flow hook the page and the smoke test use is still rendered', () => {
  for (const h of HOOKS) assert.ok(HTML.includes(h), 'hook gone: ' + h);
});
test('rally: exactly one icon, title unchanged, one Google Fonts link with display=swap', () => {
  assert.equal((HTML.match(/rel="icon"/g) || []).length, 1);
  assert.match(HTML, /<title>Christmas Rally<\/title>/);
  assert.match(HTML, /<meta name="page-title" content="Christmas Rally">/);
  const fonts = HTML.match(/<link[^>]+fonts\.googleapis\.com[^>]*>/g) || [];
  assert.equal(fonts.length, 1);
  assert.match(fonts[0], /display=swap/);
  const svg = Buffer.from(HTML.match(/rel="icon"[^>]+base64,([^"]+)"/)[1], 'base64').toString();
  assert.match(svg, /fill="#0D1230"/); assert.match(svg, /stroke="#E8D3A2"/);
});
test('rally: no new requests, storage keys or Supabase endpoints', () => {
  const js = HTML.slice(HTML.indexOf('<script>'));
  assert.equal((js.match(/fetch\(/g) || []).length, 2);
  assert.equal((js.match(/localStorage\./g) || []).length, 3);
  assert.equal((HTML.match(/https:\/\/[a-z0-9.-]+/gi) || []).filter(u => !/fonts\.googleapis\.com|www\.w3\.org/.test(u)).length, 1);
});
