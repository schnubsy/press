// arc winston-format (council, Mark 2026-12-02): Winston's mail to Mark carries action-first HTML end to end —
// SQL press_winston_mail(…, html) → winston-mail → the Apps Script mailer; agent-watch's down alert renders the same table.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { makeEmailImpl } from '../supabase/functions/_shared/notify.mjs';
import { formatAlert, alertHtml } from '../supabase/functions/agent-watch/watch-core.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

test('makeEmailImpl sends html only when the mail has it (old shape unchanged)', async () => {
  const sent = [];
  const f = async (_u, init) => { sent.push(JSON.parse(init.body)); return { status: 200 }; };
  await makeEmailImpl(f)('https://m.test', 'k', { subject: 's', text: 't' });
  await makeEmailImpl(f)('https://m.test', 'k', { subject: 's', text: 't', html: '<p>h</p>' });
  assert.deepEqual(sent[0], { key: 'k', subject: 's', text: 't' });
  assert.deepEqual(sent[1], { key: 'k', subject: 's', text: 't', html: '<p>h</p>' });
});

test('winston-mail forwards a string html, capped at 100 000 chars', () => {
  const src = read('supabase/functions/winston-mail/index.ts');
  assert.match(src, /if \(typeof b\.html === 'string' && b\.html\.trim\(\)\) payload\.html = b\.html\.slice\(0, 100000\);/);
});

test('migration: 5-arg press_winston_mail, old 4-arg dropped, html in payload, service_role only', () => {
  const sql = read('db/20261202_press_winston_mail_html.sql');
  assert.match(sql, /^begin;/m); assert.match(sql, /^commit;\s*$/m);
  assert.match(sql, /drop function if exists public\.press_winston_mail\(text, text, text\[\], text\[\]\);/);
  assert.match(sql, /html text default null\)/);
  assert.match(sql, /jsonb_build_object\('html', html\)/);
  assert.match(sql, /revoke execute on function public\.press_winston_mail\(text, text, text\[\], text\[\], text\) from public, anon, authenticated;/);
  assert.match(sql, /grant  execute on function public\.press_winston_mail\(text, text, text\[\], text\[\], text\) to service_role;/);
});

test('agent-watch down alert: one red row per item with the fix and an Open link; text unchanged', () => {
  const down = { id: 'a', label: 'Steward watch', app: 'The Council', kind: 'down', to: 'late',
    reason: 'Missed the run due Mon Nov 30, 5:24 AM CT', fix: 'Run "Steward watch" now in Claude Desktop → Code → Routines.', down_min: 1440 };
  const msg = formatAlert([down], 0, 'https://schnubsy.github.io/press/agent-health.html');
  assert.equal(msg.mail.subject, 'The Council · Steward watch has been down 24 hours');
  assert.match(msg.mail.text, /^• The Council · Steward watch has been down 24 hours — Missed the run/);
  const h = msg.mail.html;
  assert.match(h, /Your actions/i);
  assert.match(h, /The Council · Steward watch/);
  assert.match(h, /Down 24 hours — Missed the run due Mon Nov 30/);
  assert.match(h, /color:#D93025;[^>]*>&#9679;<\/span> <b>Run &quot;Steward watch&quot; now in Claude Desktop → Code → Routines\.<\/b>/);   // RAG dot, never emoji
  assert.doesNotMatch(h + msg.mail.subject, /[\u{10000}-\u{10FFFF}]/u);
  assert.match(h, /href="https:\/\/schnubsy\.github\.io\/press\/agent-health\.html"/);
  assert.doesNotMatch(h, /<\s*(style|script|img)\b/i);
});

test('agent-watch working-again: no action table, "All fine" lines, >3 collapse to one', () => {
  const fx = (i) => ({ id: 'f' + i, label: 'L' + i, app: 'App', kind: 'fixed', to: 'healthy', down_min: 60 });
  const one = alertHtml([fx(1)], 0, 'https://x.test/p', 't');
  assert.doesNotMatch(one, /Your actions/i);
  assert.match(one, /Nothing needs you/);
  assert.match(one, /App · L1 is working again\./);
  const many = alertHtml([1, 2, 3, 4].map(fx), 0, 'https://x.test/p', 't');
  assert.match(many, /4 agents are working again\./);
});

// merge review 🟡8: drift guard on the press side too — the vendored renderer must equal the council source it was copied
// from (sha256 pinned here; re-pin when council tools/winston-email.mjs changes and the file is re-vendored).
test('vendored _shared/winston-email.mjs matches the pinned council source', () => {
  const sha = createHash('sha256').update(read('supabase/functions/_shared/winston-email.mjs')).digest('hex');
  assert.equal(sha, readFileSync(new URL('./fixtures/winston-email.sha256', import.meta.url), 'utf8').trim());
});
