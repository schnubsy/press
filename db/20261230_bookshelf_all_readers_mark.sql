-- bookshelf.html — everyone who can open the page can set marks, the admin included (Mark, 2026-12-30: "I should be able
-- to change things"). Replaces the rule in db/20261230_bookshelf.sql that kept an admin read-only; the page asks this same
-- function, so its buttons follow. Who can open the page is unchanged (press_access_has). Idempotent. APPLIED 2026-12-30.
-- Rollback: re-run the function from db/20261230_bookshelf.sql.
create or replace function public.press_bookshelf_can_mark() returns boolean
  language sql stable security definer set search_path = '' as $$
  select public.press_access_has('bookshelf.html');
$$;
revoke execute on function public.press_bookshelf_can_mark() from public, anon;
grant  execute on function public.press_bookshelf_can_mark() to authenticated;
