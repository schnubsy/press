-- =============================================================================
-- ROLLBACK for db/20261230_bookshelf.sql (press arc bookshelf). Run after reverting the merge.
-- Switches the page OFF for every person on record, so both tables read as empty to every client. It removes nothing:
-- the tables, the marks and the default-off trigger stay until Mark says otherwise. Idempotent.
-- The page stays `gated` on purpose: the gate fails closed, and an ungated family page would render to the public.
-- =============================================================================
insert into public.press_access_grants (email, page, active, revoked_at)
select p.email, 'bookshelf.html', false, now() from public.press_access_people p
on conflict (email, page) do update set active = false, revoked_at = coalesce(public.press_access_grants.revoked_at, now());

-- Read-back: select count(*) from public.press_access_grants where page = 'bookshelf.html' and active;   → 0
-- To switch the admin back on later:
--   update public.press_access_grants g set active = true, revoked_at = null from public.press_access_people p
--    where p.email = g.email and p.is_admin and p.active and g.page = 'bookshelf.html';
