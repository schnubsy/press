// test/bookshelf-sql.test.mjs — arc bookshelf slice 1. Two halves:
//   1. static: what db/20261230_bookshelf.sql must and must not say (RLS, grants, no address in a public repo);
//   2. live: the file runs TWICE on a throwaway local Postgres with the real press_access migrations under it, then every
//      role tries what it may and may not do. Skipped, out loud, where no local Postgres exists.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync, mkdtempSync, chmodSync, chownSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const SQL = read('db/20261230_bookshelf.sql');
const BACK = read('db/20261230_bookshelf_rollback.sql');
const code = (s) => s.replace(/--[^\n]*/g, '').replace(/\s+/g, ' ').toLowerCase();
const C = code(SQL);
const BOOKS = JSON.parse(read('bookshelf-assets/books.json')).books;

test('static: RLS on both tables, nothing for anon, no client delete, no drop', () => {
  for (const t of ['marks', 'library']) {
    assert.match(C, new RegExp(`alter table public\\.press_bookshelf_${t} enable row level security`));
    assert.match(C, new RegExp(`revoke all on public\\.press_bookshelf_${t} from anon, authenticated`));
    assert.match(C, new RegExp(`grant select, insert, update, delete on public\\.press_bookshelf_${t} to service_role`));
  }
  const grants = C.split(';').map((s) => s.trim()).filter((s) => /^grant /.test(s));
  for (const g of grants) {
    assert.doesNotMatch(g, /to .*\b(anon|public)\b/, g);
    if (/to authenticated/.test(g)) assert.doesNotMatch(g, /delete|truncate|\ball\b|applied/, g);
  }
  assert.doesNotMatch(C, /\bdrop\b|truncate|delete from/);
  assert.doesNotMatch(code(BACK), /\bdrop\b|truncate|delete from/);
});

test('static: client writes are limited to (book_id, mark), the library has none, helpers are closed to the public', () => {
  assert.match(C, /grant insert \(book_id, mark\), update \(book_id, mark\) on public\.press_bookshelf_marks to authenticated/);
  assert.doesNotMatch(C, /on public\.press_bookshelf_library for (insert|update|all)/);
  assert.match(C, /revoke execute on function public\.press_bookshelf_can_mark\(\) from public, anon/);
  for (const m of C.matchAll(/create or replace function [\s\S]*?as \$\$/g)) assert.match(m[0], /set search_path = ''/, m[0]);
});

test('static: no address or email in either file (press is a public repo)', () => {
  for (const s of [SQL, BACK]) assert.doesNotMatch(s, /[\w.+-]+@[\w-]+\.\w+/);
});

test('static: every book id fits the tables’ book_id rule', () => {
  for (const b of BOOKS) assert.match(b.id, /^[a-z0-9-]{1,120}$/);
});

// ── live half ────────────────────────────────────────────────────────────────
const PGROOT = '/usr/lib/postgresql';
const bin = existsSync(PGROOT) ? readdirSync(PGROOT).map((v) => join(PGROOT, v, 'bin')).find((d) => existsSync(join(d, 'initdb'))) : null;
const pgUser = (() => {   // initdb refuses to run as root
  if (process.getuid() !== 0) return { uid: process.getuid(), gid: process.getgid() };
  const n = (f) => Number(spawnSync('id', [f, 'postgres'], { encoding: 'utf8' }).stdout);
  return n('-u') > 0 ? { uid: n('-u'), gid: n('-g') } : null;
})();
const SKIP = bin && pgUser ? false : 'no local Postgres here — the live half did not run';
let dir;
const run = (cmd, args, input) => spawnSync(join(bin, cmd), args, { input, encoding: 'utf8', ...pgUser, cwd: dir, env: { PATH: process.env.PATH, HOME: dir, LC_ALL: 'C.UTF-8' } });
const psql = (sql) => run('psql', ['-h', dir, '-U', 'postgres', '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-qAt', '-1', '-f', '-'], sql);
const ok = (sql) => { const r = psql(sql); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
const as = (email, sql) => `set local role authenticated; select set_config('request.jwt.claims', '${JSON.stringify({ email })}', true) \\g /dev/null\n${sql}`;
const denied = (sql, re = /permission denied|row-level security/) => { const r = psql(sql); assert.notEqual(r.status, 0, 'expected a refusal: ' + sql); assert.match(r.stderr, re); };
const ADMIN = 'admin@family.test', READER = 'reader@family.test', OTHER = 'other@family.test', LATER = 'later@family.test';
// what PostgREST sends for an upsert with Prefer: resolution=merge-duplicates
const upsert = (id, mark) => `insert into public.press_bookshelf_marks (book_id, mark) values ('${id}', ${mark ? `'${mark}'` : 'null'})
  on conflict (book_id) do update set book_id = excluded.book_id, mark = excluded.mark returning mark;`;

before(() => {
  if (SKIP) return;
  dir = mkdtempSync(join(tmpdir(), 'bookshelf-pg-'));
  chownSync(dir, pgUser.uid, pgUser.gid); chmodSync(dir, 0o700);
  let r = run('initdb', ['-D', join(dir, 'd'), '-U', 'postgres', '-A', 'trust', '-E', 'UTF8', '--no-sync']); assert.equal(r.status, 0, r.stderr);
  r = spawnSync(join(bin, 'pg_ctl'), ['-D', join(dir, 'd'), '-w', '-l', join(dir, 'log'), '-o', `-c listen_addresses= -k ${dir} -F`, 'start'], { ...pgUser, cwd: dir, stdio: 'ignore' });
  assert.equal(r.status, 0, 'pg_ctl start');
  // the parts of Supabase the press migrations lean on, incl. its open default privileges
  ok(`create role anon; create role authenticated; create role service_role bypassrls; create role supabase_auth_admin;
    create schema auth; grant usage on schema auth, public to anon, authenticated, service_role;
    create function auth.jwt() returns jsonb language sql stable as $f$ select nullif(current_setting('request.jwt.claims', true), '')::jsonb $f$;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;`);
  ok(read('db/20260921_press_access.sql')); ok(read('db/20260924_press_access_optout.sql'));
});
after(() => { if (dir) { run('pg_ctl', ['-D', join(dir, 'd'), '-m', 'immediate', 'stop']); rmSync(dir, { recursive: true, force: true }); } });

test('live: aborts and changes nothing unless there is exactly one active admin', { skip: SKIP }, () => {
  denied(SQL, /expected exactly 1 active Family Wing admin, found 0/);
  assert.equal(ok(`select count(*) from public.press_access_apps where page = 'bookshelf.html'`), '0');
  ok(`insert into public.press_access_people (email, is_admin) values ('${ADMIN}', true), ('${READER}', false), ('${OTHER}', false)`);
});

test('live: runs twice cleanly; the admin is on, everyone else and anyone added later is off', { skip: SKIP }, () => {
  ok(SQL);
  const grants = `select string_agg(email || ':' || active, ',' order by email) from public.press_access_grants where page = 'bookshelf.html'`;
  assert.equal(ok(grants), `${ADMIN}:true,${OTHER}:false,${READER}:false`);
  ok(`update public.press_access_grants set active = true, revoked_at = null where page = 'bookshelf.html' and email = '${READER}'`);   // the chat's switch
  ok(`insert into public.press_access_people (email) values ('${LATER}')`);
  ok(SQL);   // second run: no error, and the manual switch survives
  assert.equal(ok(grants), `${ADMIN}:true,${LATER}:false,${OTHER}:false,${READER}:true`);
});

test('live: the reader sets, changes and clears a mark; the stamp comes from the JWT', { skip: SKIP }, () => {
  assert.equal(ok(as(READER, upsert('cool-machine', 'want'))), 'want');
  assert.equal(ok(as(READER, upsert('cool-machine', 'read'))), 'read');
  assert.equal(ok(as(READER, upsert('cool-machine', null))), '');
  assert.equal(ok(`select updated_by || '|' || coalesce(mark, 'null') from public.press_bookshelf_marks where book_id = 'cool-machine'`), `${READER}|null`);
  denied(as(READER, upsert('cool-machine', 'maybe')), /check constraint/);
  denied(as(READER, upsert('<b>x</b>', 'want')), /check constraint/);
  // a mark row never changes which book it is about
  ok(as(READER, `update public.press_bookshelf_marks set book_id = 'switzy' where book_id = 'cool-machine';`));
  assert.equal(ok(`select string_agg(book_id, ',') from public.press_bookshelf_marks`), 'cool-machine');
});

test('live: no client writes applied_*, updated_*, the library, or removes a row', { skip: SKIP }, () => {
  denied(as(READER, `update public.press_bookshelf_marks set applied_mark = 'want';`));
  denied(as(READER, `insert into public.press_bookshelf_marks (book_id, mark, applied_mark) values ('switzy', 'want', 'want');`));
  denied(as(READER, `insert into public.press_bookshelf_marks (book_id, mark, updated_by) values ('switzy', 'want', 'x');`));
  denied(as(READER, `update public.press_bookshelf_marks set updated_at = now();`));
  denied(as(READER, `delete from public.press_bookshelf_marks;`));
  for (const who of [READER, ADMIN]) {
    denied(as(who, `insert into public.press_bookshelf_library (book_id, state) values ('switzy', 'none');`));
    denied(as(who, `update public.press_bookshelf_library set state = 'none';`));
    denied(as(who, `delete from public.press_bookshelf_library;`));
  }
});

test('live: the admin reads but cannot mark; a switched-off person and anon see nothing', { skip: SKIP }, () => {
  ok(`set local role service_role; insert into public.press_bookshelf_library (book_id, state, pos, wait, library) values ('switzy', 'hold', 3, 'About 4 weeks', 'Riverside')`);
  assert.equal(ok(as(ADMIN, `select count(*) from public.press_bookshelf_marks; select state from public.press_bookshelf_library; select public.press_bookshelf_can_mark();`)), '1\nhold\nf');
  denied(as(ADMIN, upsert('switzy', 'want')));
  denied(as(ADMIN, upsert('cool-machine', 'want')));
  assert.equal(ok(as(ADMIN, `with u as (update public.press_bookshelf_marks set mark = 'want' returning 1) select count(*) from u;`)), '0');
  assert.equal(ok(as(READER, `select public.press_bookshelf_can_mark();`)), 't');
  for (const who of [OTHER, LATER, 'stranger@else.test']) {
    assert.equal(ok(as(who, `select count(*) from public.press_bookshelf_marks; select count(*) from public.press_bookshelf_library; select public.press_bookshelf_can_mark();`)), '0\n0\nf');
    denied(as(who, upsert('switzy', 'want')));
  }
  for (const s of ['select * from public.press_bookshelf_marks', 'select * from public.press_bookshelf_library', 'select public.press_bookshelf_can_mark()'])
    denied(`set local role anon; ${s}`);
});

test('live: the update run applies a mark and keeps the reader’s stamp; a later change still shows as waiting', { skip: SKIP }, () => {
  const stamp = `select updated_by || updated_at from public.press_bookshelf_marks where book_id = 'yesteryear'`;
  ok(as(READER, upsert('yesteryear', 'want')));
  const was = ok(stamp);
  ok(`set local role service_role; update public.press_bookshelf_marks set applied_mark = 'want', applied_at = now() where book_id = 'yesteryear'`);
  assert.equal(ok(stamp), was);
  const waiting = `select count(*) from public.press_bookshelf_marks where book_id = 'yesteryear' and mark is distinct from applied_mark`;
  assert.equal(ok(waiting), '0');
  ok(as(READER, upsert('yesteryear', null)));
  assert.equal(ok(waiting), '1');   // a cleared mark is a change the run can see
});

test('live: the runbook’s SQL runs as written, and settling an old mark leaves her newer one waiting', { skip: SKIP }, () => {
  const blocks = [...read('docs/runbooks/bookshelf-update.md').matchAll(/```sql\n([\s\S]*?)```/g)].map((m) => m[1]);
  assert.equal(blocks.length, 4);
  const [waiting, shown, library, settle] = blocks;
  ok(as(READER, upsert('cool-machine', 'want') + upsert('switzy', 'read') + upsert('a-tender-age', null)));
  const first = ok('set local role service_role; ' + waiting);
  assert.match(first, /cool-machine\|want\|\|t/);
  ok(as(READER, upsert('cool-machine', 'no')));                                      // she changes her mind while the run is on
  ok('set local role service_role; ' + library);
  ok('set local role service_role; ' + library);                                     // a second run updates, never duplicates
  assert.equal(ok(`select count(*) from public.press_bookshelf_library`), '4');
  assert.deepEqual(ok('set local role service_role; ' + shown).split('\n').map((l) => l.split('|')[0]), ['cool-machine', 'switzy', 'transcription']);
  assert.equal(ok('set local role service_role; ' + settle).split('\n').sort().join(' '), 'a-tender-age|||f cool-machine|no|want|t switzy|read|read|f');
  assert.match(ok(waiting), /^cool-machine\|no\|want\|t/m);
  // a Want carried out long ago comes back on the list when its hold is ready: the page promises "Mark will get it"
  ok(as(READER, upsert('transcription', 'want')));
  ok(`set local role service_role; update public.press_bookshelf_marks set applied_mark = 'want' where book_id = 'transcription'`);
  assert.match(ok(waiting), /^transcription\|want\|want\|f\|.*\|available/m);
});

test('live: the rollback (twice) closes the page to everyone and keeps every row', { skip: SKIP }, () => {
  ok(BACK); ok(BACK);
  for (const who of [ADMIN, READER]) assert.equal(ok(as(who, `select count(*) from public.press_bookshelf_marks;`)), '0');
  assert.equal(ok(`select count(*) from public.press_bookshelf_marks`), '5');
});

test('everyone who can open the page can mark: the later file drops the admin exception, and nothing else', () => {
  const later = read('db/20261230_bookshelf_all_readers_mark.sql').replace(/^--.*$/gm, '');
  assert.match(later, /select public\.press_access_has\('bookshelf\.html'\);/);
  assert.doesNotMatch(later, /is_admin|to anon|policy|\btable\b/i);
  assert.match(later, /revoke execute on function public\.press_bookshelf_can_mark\(\) from public, anon;/);
});
