-- Quire on press — the press-side access registration (arc quire-on-press, slice 2). STAGED → the chat applies it at
-- verify with the Supabase connector, AFTER supabase/migrations/20261202000001_quire_init.sql.
-- Copies press `db/20261021_rebate_radar_access.sql` / `db/20261014_app_lab_access.sql` (register the page as a GATED
-- family app, idempotent, non-destructive), plus Mark's grant: Quire's gate (public.quire_has_access) needs an ACTIVE
-- grant row, and Mark is the wing's one active admin (read back 2026-12-02: 1 row) — selected, never typed here.
-- Its mirror belongs in press `db/` (the press patch carries `db/20261202_quire_access.sql`, byte-identical).
insert into public.press_access_apps (page, label, gated) values
  ('quire.html', 'Quire', true)
on conflict (page) do update set gated = true, label = excluded.label;

insert into public.press_access_grants (email, page, active)
select p.email, 'quire.html', true from public.press_access_people p where p.is_admin and p.active
on conflict (email, page) do update set active = true, revoked_at = null;
