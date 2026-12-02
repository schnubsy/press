// winston-email — the ONE renderer for Winston's emails to Mark (arc winston-format, Mark 2026-12-02).
// A small JSON spec → { subject, html, text }: an action table first (what it is · what you do · Go link), an
// optional "how to answer" hint, ≤3 "All fine" lines, Winston's sign-off. House style = the Allan emails (navy rule,
// Helvetica, light row rules). Gmail-safe: inline styles only — no <style>, images, scripts or forms. Every input
// string is HTML-escaped; a link is kept only when it is http(s). The mailer adds the AI footer (Code.gs buildHtml_).
// Content rules (what goes in the spec): instruments/agent/inlets/winston-mailer/VOICE.md → "Report emails to Mark".
// Pure ES module, no imports — press vendors this file byte-identically (agent-watch); council test asserts it.
//
//   node tools/winston-email.mjs <spec.json> [--sql | --html | --text]   (default: JSON {subject, html, text})
//   --sql prints `select public.press_winston_mail(...)` — run it with the Supabase connector on press.
//
// Spec: { kicker, headline?, subject?, decide_hint?, fine?: [≤3], signoff,
//   actions: [{ what, about?, detail?, do, flag?: red|watch|ok, link?, claude?: {prompt, repo?},
//               choices?: [ "label" | { label, claude?: {prompt, repo?}, link? } ] }] }
// `about` = what the app is for · `detail` = the problem in plain words. `claude` makes the row's button open Claude
// with the prompt typed in (Mark reviews and sends) — Claude Code on `repo` when given, else a chat; `link` then
// becomes a small "details" link. Each choice may carry its own `claude` / `link`, so Mark clicks the option itself.

export const NAVY = '#1F3A5F';
export const FINE_MAX = 3;
// RAG dots, not emoji (Mark, 2026-12-02): emoji are 4-byte characters and arrive as "������" through the Winston mail
// path, so a flag is a coloured ● (U+25CF, written as an ASCII entity) and every other 4-byte character is made safe below.
const RAG = { red: '#D93025', watch: '#F9AB00', ok: '#1E8E3E' };
const RAG_WORD = { red: 'RED', watch: 'AMBER', ok: 'GREEN' };
const FLAGS = { red: 'red', watch: 'watch', ok: 'ok', '🔴': 'red', '🟡': 'watch', '🟢': 'ok' };
const FONT = 'font-family:Helvetica,Arial,sans-serif;';

export function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
export function safeLink(u) {
  const s = String(u ?? '').trim();
  return /^https?:\/\/[^\s"'<>]+$/i.test(s) ? s : '';
}
const hasFlag = (f) => Object.hasOwn(FLAGS, String(f));
const flagKey = (f) => (f == null || f === '' || !hasFlag(f) ? '' : FLAGS[String(f)]);
const flagOf = (f) => { const k = flagKey(f); return k ? `<span style="color:${RAG[k]};font-size:16px;line-height:1;">&#9679;</span>` : ''; };
// 4-byte characters (emoji and the like) never reach the wire: HTML gets a numeric entity (ASCII), text and subject drop them.
const ASTRAL = /[\u{10000}-\u{10FFFF}]/gu;
export const htmlSafe = (h) => String(h).replace(ASTRAL, (c) => `&#x${c.codePointAt(0).toString(16).toUpperCase()};`);
export const textSafe = (t) => String(t).replace(/[\u{10000}-\u{10FFFF}]\uFE0F? ?/gu, '');
const LETTERS = 'ABCDEFGH';
export const CLAUDE_PROMPT_MAX = 1500;

// A link that opens Claude with `prompt` typed in (never sent for him): Claude Code on `repo`, else a new chat.
export function claudeLink(c) {
  const prompt = String(c?.prompt ?? '').trim();
  if (!prompt) return '';
  const q = encodeURIComponent(Array.from(prompt).slice(0, CLAUDE_PROMPT_MAX).join(''));   // whole characters (review 🟡: no lone surrogate)
  const repo = String(c?.repo ?? '').trim();
  return /^[\w.-]+\/[\w.-]+$/.test(repo) ? `https://claude.ai/code/new?q=${q}&repo=${encodeURIComponent(repo)}`
    : `https://claude.ai/new?q=${q}`;
}
const choiceOf = (c) => (c && typeof c === 'object' ? { label: String(c.label ?? ''), href: claudeLink(c.claude) || safeLink(c.link), claude: !!claudeLink(c.claude) }
  : { label: String(c ?? ''), href: '', claude: false });

export function validate(spec) {
  const errs = [];
  if (!spec || typeof spec !== 'object') return ['spec must be an object'];
  if (!String(spec.kicker || '').trim()) errs.push('kicker is required');
  if (!String(spec.signoff || '').trim()) errs.push('signoff is required');
  const actions = spec.actions ?? [];
  if (!Array.isArray(actions)) errs.push('actions must be an array');
  else actions.forEach((a, i) => {
    if (!String(a?.what || '').trim()) errs.push(`actions[${i}].what is required`);
    if (!String(a?.do || '').trim()) errs.push(`actions[${i}].do is required`);
    if (a?.flag != null && a.flag !== '' && !hasFlag(a.flag)) errs.push(`actions[${i}].flag must be red|watch|ok`);
    if (a?.link && !safeLink(a.link)) errs.push(`actions[${i}].link must be an http(s) URL`);
    if (a?.claude != null && !claudeLink(a.claude)) errs.push(`actions[${i}].claude.prompt is required`);
    (Array.isArray(a?.choices) ? a.choices : []).forEach((c, k) => {
      if (c && typeof c === 'object') {
        if (!String(c.label || '').trim()) errs.push(`actions[${i}].choices[${k}].label is required`);
        if (c.link && !safeLink(c.link)) errs.push(`actions[${i}].choices[${k}].link must be an http(s) URL`);
        if (c.claude != null && !claudeLink(c.claude)) errs.push(`actions[${i}].choices[${k}].claude.prompt is required`);
      }
    });
  });
  const fine = spec.fine ?? [];
  if (!Array.isArray(fine)) errs.push('fine must be an array');
  else if (fine.length > FINE_MAX) errs.push(`fine has ${fine.length} lines — at most ${FINE_MAX}`);
  return errs;
}

function headlineOf(spec) {
  if (String(spec.headline || '').trim()) return String(spec.headline).trim();
  const n = (spec.actions ?? []).length;
  return n === 0 ? 'Nothing needs you' : n === 1 ? '1 thing needs you' : `${n} things need you`;
}

export function renderEmail(spec) {
  const errs = validate(spec);
  if (errs.length) throw new Error('winston-email: ' + errs.join('; '));
  const actions = spec.actions ?? [], fine = spec.fine ?? [];
  const headline = headlineOf(spec);
  const subject = textSafe(String(spec.subject || `${spec.kicker}: ${headline}`)).trim().slice(0, 200);
  const label = (t) => `<p style="margin:0 0 8px;${FONT}font-size:13px;color:${NAVY};text-transform:uppercase;letter-spacing:0.5px;"><b>${esc(t)}</b></p>`;
  const th = (t, w) => `<td style="border-bottom:2px solid ${NAVY};padding:8px 10px;${FONT}font-size:13px;color:${NAVY};${w ? 'width:' + w + ';' : ''}"><b>${esc(t)}</b></td>`;
  const td = (inner) => `<td style="border-bottom:1px solid #E6E9EE;padding:10px;vertical-align:top;${FONT}font-size:14px;line-height:1.4;color:#222222;">${inner}</td>`;

  const h = [];
  h.push(`<html><body style="margin:0;padding:0;background:#ffffff;">`);
  h.push(`<table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;background:#ffffff;"><tr><td align="center" style="padding:16px 8px;">`);
  h.push(`<table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;max-width:640px;"><tr><td style="border-top:3px solid ${NAVY};padding:18px 4px 4px;${FONT}color:#222222;">`);
  h.push(`<p style="margin:0 0 4px;${FONT}font-size:13px;color:#666666;text-transform:uppercase;letter-spacing:0.5px;">${esc(spec.kicker)}</p>`);
  h.push(`<p style="margin:0 0 16px;${FONT}font-size:20px;line-height:1.3;color:${NAVY};"><b>${esc(headline)}</b></p>`);

  const t = [`${spec.kicker}`, headline, ''];
  if (actions.length) {
    h.push(label('Your actions'));
    h.push(`<table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;margin:0 0 12px;">`);
    h.push(`<tr>${th('What it is', '38%')}${th('What you do')}${th('Go', '70px')}</tr>`);
    t.push('YOUR ACTIONS');
    actions.forEach((a, i) => {
      const link = safeLink(a.link), cl = claudeLink(a.claude), flag = flagOf(a.flag), fk = flagKey(a.flag);
      const choices = (Array.isArray(a.choices) ? a.choices : []).map(choiceOf);
      const what = `<b>${esc(a.what)}</b>`
        + (a.about ? `<br><span style="color:#666666;font-size:13px;font-style:italic;">${esc(a.about)}</span>` : '')
        + (a.detail ? `<br><span style="color:#444444;font-size:13px;">${esc(a.detail)}</span>` : '');
      let doing = (flag ? flag + ' ' : '') + `<b>${esc(a.do)}</b>`;
      choices.forEach((c, k) => {
        const tag = `<b>${LETTERS[k] || k + 1}</b> &middot; ${esc(c.label)}`;
        doing += c.href
          ? `<br><a href="${esc(c.href)}" style="display:inline-block;margin:6px 0 0;padding:6px 10px;border:1px solid ${NAVY};border-radius:4px;color:${NAVY};text-decoration:none;font-size:13px;">${tag}&nbsp;&rarr;</a>`
          : `<br>${tag}`;
      });
      const small = (href, label) => `<a href="${esc(href)}" style="color:#666666;font-size:12px;">${label}</a>`;
      let go;
      if (cl) go = `<a href="${esc(cl)}" style="color:${NAVY};"><b>Do&nbsp;it&nbsp;in Claude&nbsp;&rarr;</b></a>` + (link ? `<br>${small(link, 'details')}` : '');
      else if (link && choices.some((c) => c.href)) go = small(link, 'details');
      else if (link) go = `<a href="${esc(link)}" style="color:${NAVY};"><b>Open&nbsp;&rarr;</b></a>`;
      else go = '&mdash;';
      h.push(`<tr>${td(what)}${td(doing)}${td(go)}</tr>`);
      const lead = String(a.do).replace(/[:.]\s*$/, '');
      const ctx = [a.about, a.detail].filter(Boolean).map((x) => String(x).replace(/\.\s*$/, '')).join('. ');
      t.push(`${i + 1}. ${fk ? RAG_WORD[fk] + ' · ' : ''}${a.what}${ctx ? ' — ' + ctx : ''}. ${lead}${choices.length ? ':' : '.'}${cl ? ' ' + cl : link && !choices.length ? ' ' + link : ''}`);
      choices.forEach((c, k) => t.push(`   ${LETTERS[k] || k + 1}) ${c.label}${c.href ? ' ' + c.href : ''}`));
      if (link && (cl || choices.length)) t.push(`   details: ${link}`);
    });
    h.push(`</table>`);
  }
  if (String(spec.decide_hint || '').trim()) {
    h.push(`<table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;margin:0 0 18px;"><tr><td style="background:#F3F5F8;border-left:3px solid ${NAVY};padding:10px 12px;${FONT}font-size:14px;line-height:1.5;color:#222222;">${esc(spec.decide_hint)}</td></tr></table>`);
    t.push('', String(spec.decide_hint));
  }
  if (fine.length) {
    h.push(`<p style="margin:0 0 6px;padding-top:12px;border-top:1px solid #D9DEE5;${FONT}font-size:13px;color:${NAVY};text-transform:uppercase;letter-spacing:0.5px;"><b>All fine &mdash; no action</b></p>`);
    h.push(`<ul style="margin:0 0 14px;padding-left:20px;${FONT}font-size:14px;line-height:1.5;color:#444444;">` + fine.map((f) => `<li>${esc(f)}</li>`).join('') + `</ul>`);
    t.push('', 'ALL FINE - NO ACTION', ...fine.map((f) => `- ${f}`));
  }
  const sign = String(spec.signoff).split('\n').map(esc).join('<br>');
  h.push(`<p style="margin:16px 0 0;${FONT}font-size:14px;line-height:1.5;color:#222222;">${sign}</p>`);
  h.push(`</td></tr></table></td></tr></table></body></html>`);
  t.push('', String(spec.signoff));
  return { subject, html: htmlSafe(h.join('\n')), text: textSafe(t.join('\n')) };
}

// A dollar-quote tag that does not occur in the text (so no escaping is ever needed).
export function dollarQuote(s, base) {
  // the tag must not occur inside the text, and the text must not end in `$` + a non-empty prefix of the tag (it would
  // merge with the close). Fallback tags vary their FIRST letter, so a trailing `$s…` can never block them all.
  const t0 = String(s);
  const clash = (t) => t0.includes('$' + t + '$') || [...Array(t.length).keys()].some((k) => t0.endsWith('$' + t.slice(0, k + 1)));
  let tag = base;
  for (let n = 1; clash(tag); n++) tag = 'qwxyz'[n % 5] + base + n;
  return `$${tag}$${t0}$${tag}$`;
}
export function toSql(mail) {
  return `select public.press_winston_mail(${dollarQuote(mail.subject, 's')}, ${dollarQuote(mail.text, 'b')}, null, null, ${dollarQuote(mail.html, 'h')});`;
}

// CLI (Node only; Deno and press's vendored copy never reach it — argv[1] must name this file).
if (typeof Deno === 'undefined' && typeof process !== 'undefined' && /winston-email\.mjs$/.test(process.argv?.[1] || '')) {
  const isMainPath = './is-main.mjs';   // a variable, so an Edge bundler never tries to resolve it (press has no is-main)
  const { isMain } = await import(isMainPath);
  if (isMain(import.meta.url)) {
    const { readFileSync } = await import('node:fs');
    const [file, mode] = process.argv.slice(2);
    if (!file) { console.error('usage: node tools/winston-email.mjs <spec.json> [--sql|--html|--text]'); process.exit(64); }
    try {
      const mail = renderEmail(JSON.parse(readFileSync(file, 'utf8')));
      process.stdout.write(mode === '--sql' ? toSql(mail) + '\n' : mode === '--html' ? mail.html + '\n'
        : mode === '--text' ? mail.text + '\n' : JSON.stringify(mail, null, 1) + '\n');
    } catch (e) { console.error(String(e.message || e)); process.exit(1); }
  }
}
