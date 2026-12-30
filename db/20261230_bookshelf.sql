-- =============================================================================
-- bookshelf.html — Barb's Bookshelf joins the Family Wing, RESTRICTED (press arc bookshelf, 2026-12-30).
--
-- What it holds: the reader's mark on each book (want / not for me / read) and where each book stands at the library.
-- The book lists themselves are public facts and ship in the page; these two tables are the personal half.
--
-- The Family Wing is OPT-OUT (20260924_press_access_optout.sql), and library activity is personal, so — exactly as
-- 20261021_catalog_access.sql does — this file:
--   a. registers the page, gated (a press_access_apps row BEFORE the gate ships — docs/spec.md → Tenants);
--   b. switches the one active wing admin ON (found by is_admin, never by a literal address: press is a public repo),
--      every other person on record OFF, and anyone ADDED LATER off by trigger. The chat switches the reader on after
--      the apply (docs/evidence/bookshelf-staged-deploy.md). Aborts, changing nothing, unless there is exactly ONE active admin;
--   c. press_bookshelf_marks — one row per marked book. A cleared mark is mark = null (the row stays), so the update run
--      can see a clearing. A "change waiting" = mark IS DISTINCT FROM applied_mark;
--   d. press_bookshelf_library — the last library check, one row per book. Written by the update run only.
--
-- Who writes what: a signed-in reader with the page switched on, who is NOT an admin, sets marks. The admin reads them.
-- SUPERSEDED the same day: the admin sets marks too — db/20261230_bookshelf_all_readers_mark.sql. After re-running this file, run that one.
-- applied_mark / applied_at belong to the update run (service_role / the connector): a client holds no column grant on
-- them. updated_by / updated_at come from the JWT in a trigger, never from the request body.
-- Idempotent: running it twice changes nothing further. Rollback: db/20261230_bookshelf_rollback.sql.
-- NOTE: after a rollback, re-running this file does not switch anyone back on (existing grant rows are kept); use
-- access.html, or the statement at the foot of the rollback file.
-- =============================================================================

do $$
declare n int;
begin
  select count(*) into n from public.press_access_people where is_admin and active;
  if n <> 1 then
    raise exception 'bookshelf access: expected exactly 1 active Family Wing admin, found % — nothing changed', n;
  end if;
end $$;

-- a — the page, gated
insert into public.press_access_apps (page, label, gated) values
  ('bookshelf.html', 'Barb’s Bookshelf', true)
on conflict (page) do update set gated = true, label = excluded.label;

-- b — the admin on; everyone else on record off. Never flips a later manual switch.
insert into public.press_access_grants (email, page, active, revoked_at)
select p.email, 'bookshelf.html', (p.is_admin and p.active), case when p.is_admin and p.active then null else now() end
  from public.press_access_people p
on conflict (email, page) do nothing;

create or replace function public.press_bookshelf_default_off() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if not new.is_admin then
    insert into public.press_access_grants (email, page, active, revoked_at)
    values (new.email, 'bookshelf.html', false, now())
    on conflict (email, page) do nothing;
  end if;
  return new;
end $$;
revoke execute on function public.press_bookshelf_default_off() from public, anon, authenticated;

create or replace trigger press_bookshelf_default_off after insert on public.press_access_people
  for each row execute function public.press_bookshelf_default_off();

-- c — the marks
create table if not exists public.press_bookshelf_marks (
  book_id      text primary key check (book_id ~ '^[a-z0-9-]{1,120}$'),
  mark         text check (mark in ('want', 'no', 'read')),
  updated_by   text,
  updated_at   timestamptz not null default now(),
  applied_mark text check (applied_mark in ('want', 'no', 'read')),
  applied_at   timestamptz
);

-- d — the library (a book with no row was never looked up; state 'none' = looked up, no hold)
create table if not exists public.press_bookshelf_library (
  book_id    text primary key check (book_id ~ '^[a-z0-9-]{1,120}$'),
  state      text not null check (state in ('hold', 'available', 'loan', 'none')),
  pos        int,
  wait       text,
  library    text,
  due        date,
  checked_at timestamptz not null default now()
);

-- who may set marks: the page switched on for them, and not an admin (an admin reads only). The page asks this same
-- function (rpc/press_bookshelf_can_mark) so what it offers and what RLS allows cannot disagree.
create or replace function public.press_bookshelf_can_mark() returns boolean
  language sql stable security definer set search_path = '' as $$
  select public.press_access_has('bookshelf.html') and not public.press_access_is_admin();
$$;
revoke execute on function public.press_bookshelf_can_mark() from public, anon;
grant  execute on function public.press_bookshelf_can_mark() to authenticated;

-- updated_by / updated_at come from the caller's own JWT; a row never changes which book it is about. A writer with no
-- JWT email (the update run) keeps the reader's stamp.
create or replace function public.press_bookshelf_marks_stamp() returns trigger
  language plpgsql set search_path = '' as $$
declare who text := (select auth.jwt() ->> 'email');
begin
  if tg_op = 'UPDATE' then
    new.book_id := old.book_id;
    new.updated_by := old.updated_by;
    new.updated_at := old.updated_at;
  end if;
  if who is not null then
    new.updated_by := who;
    new.updated_at := now();
  end if;
  return new;
end $$;
revoke execute on function public.press_bookshelf_marks_stamp() from public, anon, authenticated;

create or replace trigger press_bookshelf_marks_stamp before insert or update on public.press_bookshelf_marks
  for each row execute function public.press_bookshelf_marks_stamp();

-- e — RLS
alter table public.press_bookshelf_marks   enable row level security;
alter table public.press_bookshelf_library enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'press_bookshelf_marks' and policyname = 'press_bookshelf_marks_read') then
    create policy press_bookshelf_marks_read on public.press_bookshelf_marks for select to authenticated
      using ( (select public.press_access_has('bookshelf.html')) );
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'press_bookshelf_marks' and policyname = 'press_bookshelf_marks_insert') then
    create policy press_bookshelf_marks_insert on public.press_bookshelf_marks for insert to authenticated
      with check ( (select public.press_bookshelf_can_mark()) );
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'press_bookshelf_marks' and policyname = 'press_bookshelf_marks_update') then
    create policy press_bookshelf_marks_update on public.press_bookshelf_marks for update to authenticated
      using ( (select public.press_bookshelf_can_mark()) )
      with check ( (select public.press_bookshelf_can_mark()) );
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'press_bookshelf_library' and policyname = 'press_bookshelf_library_read') then
    create policy press_bookshelf_library_read on public.press_bookshelf_library for select to authenticated
      using ( (select public.press_access_has('bookshelf.html')) );
  end if;
end $$;

-- f — Data API grants (same file as the tables). A deliberate exception to "authenticated gets all four": marks are
--     insert + update on (book_id, mark) only — PostgREST's upsert names both columns, and the stamp trigger pins
--     book_id — with no way to remove a row; the library is read-only to every client. anon gets nothing.
revoke all on public.press_bookshelf_marks   from anon, authenticated;
revoke all on public.press_bookshelf_library from anon, authenticated;
grant select on public.press_bookshelf_marks   to authenticated;
grant insert (book_id, mark), update (book_id, mark) on public.press_bookshelf_marks to authenticated;
grant select on public.press_bookshelf_library to authenticated;
grant select, insert, update, delete on public.press_bookshelf_marks   to service_role;
grant select, insert, update, delete on public.press_bookshelf_library to service_role;

-- =============================================================================
-- POST-APPLY READ-BACK (the chat, read-only SQL) — expect:
--   select a.gated from public.press_access_apps a where a.page = 'bookshelf.html';                    → true
--   select count(*) filter (where g.active) as on_, count(*) filter (where not g.active) as off_
--     from public.press_access_grants g where g.page = 'bookshelf.html';
--        → on_ = 1 straight after the apply, 2 once the reader is switched on
--   select count(*) from public.press_access_people p where p.active and not exists (select 1 from public.press_access_grants g
--     where g.page = 'bookshelf.html' and g.email = p.email and g.active = false);                      → the same number as on_
--   select relname, relrowsecurity from pg_class
--     where oid in ('public.press_bookshelf_marks'::regclass, 'public.press_bookshelf_library'::regclass);  → true, true
--   select tablename, policyname, cmd from pg_policies where tablename like 'press_bookshelf_%' order by 1, 2;
--        → library_read SELECT · marks_insert INSERT · marks_read SELECT · marks_update UPDATE
--   select table_name, privilege_type, column_name from information_schema.column_privileges
--     where grantee = 'authenticated' and table_name like 'press_bookshelf_%' and privilege_type in ('INSERT','UPDATE') order by 1, 2, 3;
--        → marks only: INSERT book_id, mark · UPDATE book_id, mark
--   select count(*) from information_schema.role_table_grants
--     where grantee = 'anon' and table_name like 'press_bookshelf_%';                                     → 0
--   advisor anon_security_definer_function_executable lists no press_bookshelf_* function
-- =============================================================================
