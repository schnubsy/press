// family-gate.js — pure-helper + decision unit tests (node --test). No browser, no network:
// the fetch and store seams are injected via FamilyGate.cfg().
import { test } from 'node:test';
import assert from 'node:assert/strict';

// import for its side effect: assigns globalThis.FamilyGate
await import('../src/family-gate.js');
const G = globalThis.FamilyGate;

function memStore() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) };
}
// a router-style fake fetch: routes is [{ test:(url,opts)=>bool, reply:()=>({ok,status,json}) }]
function fakeFetch(routes) {
  return async (url, opts) => {
    for (const r of routes) if (r.test(url, opts || {})) return r.reply(url, opts || {});
    return { ok: false, status: 404, json: async () => ({}) };
  };
}
const json = (body, status = 200) => ({ ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) });

test('gatedDecision — the fail-closed union', () => {
  assert.equal(G.gatedDecision({ spacesOk: false }), true, 'spaces unreadable -> gate');
  assert.equal(G.gatedDecision({ spacesOk: true, inSpacesFamily: true }), true, 'in family -> gate');
  assert.equal(G.gatedDecision({ spacesOk: true, inSpacesFamily: false, appsOk: false }), true, 'apps unreadable -> gate');
  assert.equal(G.gatedDecision({ spacesOk: true, inSpacesFamily: false, appsOk: true, appsGated: true }), true, 'db gated -> gate');
  assert.equal(G.gatedDecision({ spacesOk: true, inSpacesFamily: false, appsOk: true, appsGated: false }), false, 'public -> open');
});

test('sessionFromToken — expires_in seconds and expires_at epoch seconds', () => {
  const a = G.sessionFromToken({ access_token: 'a', refresh_token: 'r', expires_in: 3600, user: { email: 'M@X.com', user_metadata: { name: 'Mark' } } });
  assert.equal(a.email, 'm@x.com');
  assert.equal(a.name, 'Mark');
  assert.ok(a.expires_at > Date.now() + 3000 * 1000);
  const b = G.sessionFromToken({ access_token: 'a', refresh_token: 'r', expires_at: 2000000000, user: { email: 'x@y.z' } });
  assert.equal(b.expires_at, 2000000000 * 1000, 'epoch seconds -> ms');
  assert.equal(G.sessionFromToken({ access_token: 'a' }), null, 'missing refresh -> null');
  assert.equal(G.sessionFromToken(null), null);
});

test('normSession — rejects malformed, round-trips good', () => {
  assert.equal(G.normSession({}), null);
  assert.equal(G.normSession({ access_token: 'a', refresh_token: 'r' }), null, 'no expires_at');
  const s = G.normSession({ access_token: 'a', refresh_token: 'r', expires_at: 123, email: 'A@B.c', name: 'A' });
  assert.deepEqual(s, { access_token: 'a', refresh_token: 'r', expires_at: 123, email: 'a@b.c', name: 'A' });
});

test('isExpired — honours the skew', () => {
  const now = 1_000_000;
  assert.equal(G.isExpired({ expires_at: now + 120000 }, now, 60000), false);
  assert.equal(G.isExpired({ expires_at: now + 30000 }, now, 60000), true, 'inside the skew window -> expired');
  assert.equal(G.isExpired(null, now), true);
});

test('isGated — spaces.family short-circuits before any apps read', async () => {
  let appsHit = 0;
  G.cfg({ store: memStore(), fetch: fakeFetch([
    { test: u => /spaces\.json$/.test(u), reply: () => json({ v: 2, family: ['remit.html'] }) },
    { test: u => /press_access_apps/.test(u), reply: () => { appsHit++; return json([], 401); } },
  ]) });
  assert.equal(await G.isGated('remit.html'), true);
  assert.equal(appsHit, 0, 'family page must not need an apps read');
});

test('isGated — not in family: apps 401 fails closed, apps gated:false opens', async () => {
  G.cfg({ store: memStore(), fetch: fakeFetch([
    { test: u => /spaces\.json$/.test(u), reply: () => json({ v: 2, family: ['remit.html'] }) },
    { test: u => /press_access_apps/.test(u), reply: () => json([], 401) },
  ]) });
  assert.equal(await G.isGated('other.html'), true, 'anon apps read fails -> gate');

  G.cfg({ store: memStore(), fetch: fakeFetch([
    { test: u => /spaces\.json$/.test(u), reply: () => json({ v: 2, family: ['remit.html'] }) },
    { test: u => /press_access_apps/.test(u), reply: () => json([{ page: 'other.html', gated: false }]) },
  ]) });
  assert.equal(await G.isGated('other.html'), false, 'apps gated:false -> open');
});

test('isGated — spaces.json unreadable fails closed', async () => {
  G.cfg({ store: memStore(), fetch: fakeFetch([{ test: () => true, reply: () => json({}, 500) }]) });
  assert.equal(await G.isGated('remit.html'), true);
});

test('verifyCode — structured result carries the status and GoTrue error code', async () => {
  G.cfg({ store: memStore(), fetch: fakeFetch([
    { test: (u, o) => /\/verify/.test(u) && /"token":"123456"/.test(o.body || ''),
      reply: () => json({ access_token: 'a', refresh_token: 'r', expires_in: 3600, user: { email: 'm@x.com' } }) },
    { test: u => /\/verify/.test(u), reply: () => json({ error_code: 'otp_expired', msg: 'Token has expired or is invalid' }, 403) },
  ]) });
  const good = await G.verifyCode('m@x.com', '123456');
  assert.equal(good.session.email, 'm@x.com');
  assert.equal(good.code, '');
  const bad = await G.verifyCode('m@x.com', '999999');
  assert.equal(bad.session, null);
  assert.equal(bad.status, 403);
  assert.equal(bad.code, 'otp_expired', 'the wrong-code error code is surfaced, not swallowed');
});

test('verifyErr — a bad/expired code blames the CODE, never the family list', () => {
  assert.match(G.verifyErr(403, 'otp_expired'), /code/i);
  assert.doesNotMatch(G.verifyErr(403, 'otp_expired'), /family list/i);
  assert.doesNotMatch(G.verifyErr(400, 'invalid'), /family list/i);
  assert.doesNotMatch(G.verifyErr(422, ''), /family list/i);
  assert.match(G.verifyErr(429), /wait a minute/i);
});

test('friendlyAuthErr — the family-list wording stays on the send-code path', () => {
  assert.match(G.friendlyAuthErr(403), /family list/i);
  assert.match(G.friendlyAuthErr(422), /family list/i);
  assert.match(G.friendlyAuthErr(429), /wait a minute/i);
});

test('isValidCode — accepts any 6–10 digit code, not just 6', () => {
  assert.equal(G.isValidCode('123456'), true);
  assert.equal(G.isValidCode('12345678'), true);
  assert.equal(G.isValidCode('1234567890'), true);
  assert.equal(G.isValidCode(' 123456 '), true, 'trims surrounding whitespace');
  assert.equal(G.isValidCode('12345'), false, 'too short');
  assert.equal(G.isValidCode('12345678901'), false, 'too long (11)');
  assert.equal(G.isValidCode('12ab56'), false, 'non-numeric');
  assert.equal(G.isValidCode(''), false);
  assert.equal(G.isValidCode(null), false);
});

// ── magic-link landing (arc/scratchpad-rework slice 2) ───────────────────────
function b64url(obj) { return Buffer.from(JSON.stringify(obj)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function jwt(payload) { return 'h.' + b64url(payload) + '.s'; }

test('parseHashParams — reads a fragment, tolerates the leading # and junk', () => {
  assert.deepEqual(G.parseHashParams('#a=1&b=two'), { a: '1', b: 'two' });
  assert.deepEqual(G.parseHashParams('a=1'), { a: '1' });
  assert.deepEqual(G.parseHashParams(''), {});
  assert.deepEqual(G.parseHashParams('#'), {});
});

test('b64urlToJson — decodes a JWT payload segment, null on garbage', () => {
  assert.deepEqual(G.b64urlToJson(b64url({ email: 'm@x.com' })), { email: 'm@x.com' });
  assert.equal(G.b64urlToJson('not-base64-json!!'), null);
  assert.equal(G.b64urlToJson(''), null);
});

test('sessionFromHash — a GoTrue token fragment becomes a normal session', () => {
  const at = jwt({ email: 'Kayley@X.com', exp: 2000000000, user_metadata: { name: 'Kayley' } });
  const hash = '#access_token=' + at + '&refresh_token=r123&expires_at=2000000000&token_type=bearer&type=magiclink';
  const s = G.sessionFromHash(hash);
  assert.equal(s.email, 'kayley@x.com', 'email is lowercased from the JWT payload');
  assert.equal(s.name, 'Kayley');
  assert.equal(s.refresh_token, 'r123');
  assert.equal(s.expires_at, 2000000000 * 1000, 'expires_at seconds -> ms');
});

test('sessionFromHash — expires_in falls back to now + seconds', () => {
  const now = 1_000_000_000_000;
  const at = jwt({ email: 'm@x.com' });
  const s = G.sessionFromHash('#access_token=' + at + '&refresh_token=r&expires_in=3600', now);
  assert.equal(s.expires_at, now + 3600 * 1000);
});

test('sessionFromHash — malformed fragments return null (falls through to sign-in)', () => {
  assert.equal(G.sessionFromHash('#type=recovery'), null, 'no tokens');
  assert.equal(G.sessionFromHash('#access_token=' + jwt({ email: 'm@x.com' })), null, 'no refresh_token');
  assert.equal(G.sessionFromHash('#access_token=notajwt&refresh_token=r'), null, 'undecodable token');
  assert.equal(G.sessionFromHash('#access_token=' + jwt({ sub: 'x' }) + '&refresh_token=r'), null, 'payload has no email');
  assert.equal(G.sessionFromHash(''), null);
});

test('ensureFresh — valid stays, expired refreshes, failed refresh clears', async () => {
  // valid session: returned untouched, no refresh call
  let refreshHit = 0;
  const store1 = memStore();
  store1.setItem(G.SESSION_KEY, JSON.stringify({ access_token: 'a', refresh_token: 'r', expires_at: Date.now() + 3600_000, email: 'm@x.com' }));
  G.cfg({ store: store1, fetch: fakeFetch([{ test: u => /token/.test(u), reply: () => { refreshHit++; return json({}); } }]) });
  let s = await G.ensureFresh();
  assert.equal(s.email, 'm@x.com'); assert.equal(refreshHit, 0);

  // expired session: refresh succeeds, new session saved
  const store2 = memStore();
  store2.setItem(G.SESSION_KEY, JSON.stringify({ access_token: 'old', refresh_token: 'r', expires_at: Date.now() - 1000, email: 'm@x.com' }));
  G.cfg({ store: store2, fetch: fakeFetch([
    { test: u => /token/.test(u), reply: () => json({ access_token: 'new', refresh_token: 'r2', expires_in: 3600, user: { email: 'm@x.com' } }) },
  ]) });
  s = await G.ensureFresh();
  assert.equal(s.access_token, 'new');
  assert.equal(G.loadSession().access_token, 'new', 'refreshed session persisted');

  // expired session: refresh fails -> null and cleared
  const store3 = memStore();
  store3.setItem(G.SESSION_KEY, JSON.stringify({ access_token: 'old', refresh_token: 'r', expires_at: Date.now() - 1000, email: 'm@x.com' }));
  G.cfg({ store: store3, fetch: fakeFetch([{ test: u => /token/.test(u), reply: () => json({}, 400) }]) });
  s = await G.ensureFresh();
  assert.equal(s, null);
  assert.equal(G.loadSession(), null, 'failed refresh clears the session');
});

// ── request access (arc/marquee-wings-monitor slice 2) ───────────────────────
test('requestAccess — POSTs rpc/press_access_request with the caller JWT and returns the text verdict', async () => {
  let seen = null;
  G.cfg({ store: memStore(), fetch: fakeFetch([
    { test: u => /\/rpc\/press_access_request$/.test(u), reply: (u, o) => { seen = o; return json('requested'); } },
  ]) });
  const r = await G.requestAccess({ access_token: 'jwt-k', refresh_token: 'r', expires_at: Date.now() + 3600_000, email: 'k@x.com' }, 'remit.html');
  assert.deepEqual(r, { ok: true, status: 'requested' });
  assert.equal(seen.method, 'POST');
  assert.equal(seen.headers.Authorization, 'Bearer jwt-k', 'the caller’s OWN token, never the anon key');
  assert.deepEqual(JSON.parse(seen.body), { page: 'remit.html' }, 'only the page is sent — the email comes from the JWT');
});

test('requestAccess — an HTTP error is a result, not a throw', async () => {
  G.cfg({ store: memStore(), fetch: fakeFetch([{ test: () => true, reply: () => json({ message: 'nope' }, 401) }]) });
  assert.deepEqual(await G.requestAccess({ access_token: 'a' }, 'remit.html'), { ok: false, status: 401 });
});

test('requestView — maps every verdict to the blocked-screen state', () => {
  const req = G.requestView({ ok: true, status: 'requested' });
  assert.equal(req.text, G.REQUESTED_TEXT);
  assert.match(req.text, /^Requested — Mark has been notified\. Try again once he’s switched you on\.$/);
  assert.deepEqual([req.err, req.done, req.reload], [false, true, false]);
  assert.equal(G.requestView({ ok: true, status: 'already_requested' }).text, G.REQUESTED_TEXT, 'rate-limited re-tap reads the same');
  assert.equal(G.requestView({ ok: true, status: 'already_granted' }).reload, true, 'switched on meanwhile -> reload into the app');
  assert.equal(G.requestView({ ok: true, status: 'not_gated' }).reload, true);
  const off = G.requestView({ ok: true, status: 'not_on_list' });
  assert.deepEqual([off.err, off.done], [true, true]);
  const exp = G.requestView({ ok: false, status: 401 });
  assert.deepEqual([exp.err, exp.done], [true, false], 'expired sign-in keeps the button for a retry');
  const net = G.requestView({ ok: false, status: 'network' });
  assert.deepEqual([net.err, net.done], [true, false]);
  assert.match(net.text, /try again/i);
  assert.equal(G.requestView(null).err, true, 'garbage in -> a graceful error, never a throw');
});

// The three press-native carriers inline src/family-gate.js verbatim (tools/inline-vault.mjs guards the
// same in the gauntlet's inline stage; this is the unit-level belt so `npm test` alone catches drift).
test('index.html + perth.html + bookshelf.html inline src/family-gate.js byte-for-byte', async () => {
  const { readFileSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  const { dirname, join } = await import('node:path');
  const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
  const src = readFileSync(join(ROOT, 'src', 'family-gate.js'), 'utf8').replace(/\s+$/, '');
  const RE = /\/\* =+\n \* press family-gate\.js[\s\S]*?\}\)\(typeof globalThis !== 'undefined' \? globalThis : this\);/;
  for (const page of ['index.html', 'perth.html', 'bookshelf.html']) {
    const m = readFileSync(join(ROOT, page), 'utf8').match(RE);
    assert.ok(m, `${page} carries an inlined family-gate block`);
    assert.equal(m[0], src, `${page}'s inlined family-gate drifted — run: node tools/inline-vault.mjs`);
  }
});
