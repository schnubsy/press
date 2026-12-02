-- 2026-12-02 — arc winston-format (Mark): Winston's emails to Mark are action-first HTML (council tools/winston-email.mjs).
-- press_winston_mail gains an optional 5th arg `html` (Gmail-safe; `body` stays the plain part). Old 2–4-arg calls are
-- unchanged. The 4-arg function is dropped first (a new defaulted arg would make every old call ambiguous).
begin;   -- one transaction: no window where the function is missing or briefly executable by anon (merge review 🟡7)
drop function if exists public.press_winston_mail(text, text, text[], text[]);

create or replace function public.press_winston_mail(subject text, body text, to_addrs text[] default null,
                                                     cc_addrs text[] default null, html text default null)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_payload jsonb;
begin
  if coalesce(trim(subject), '') = '' then raise exception 'press_winston_mail: subject is required'; end if;
  v_payload := jsonb_build_object('subject', left(subject, 200), 'text', left(coalesce(body, ''), 20000));
  if to_addrs is not null and array_length(to_addrs, 1) > 0 then v_payload := v_payload || jsonb_build_object('to', to_jsonb(to_addrs)); end if;
  if cc_addrs is not null and array_length(cc_addrs, 1) > 0 then v_payload := v_payload || jsonb_build_object('cc', to_jsonb(cc_addrs)); end if;
  if html is not null and length(trim(html)) > 0 then
    if length(html) > 100000 then raise exception 'press_winston_mail: html over 100000 chars'; end if;
    v_payload := v_payload || jsonb_build_object('html', html);
  end if;
  return net.http_post(
    url := 'https://eepjhpyziczrxvirczio.supabase.co/functions/v1/winston-mail',
    headers := jsonb_build_object('content-type', 'application/json', 'x-winston-mail-secret',
               (select decrypted_secret from vault.decrypted_secrets where name = 'winston_mail_secret')),
    body := v_payload, timeout_milliseconds := 20000);
end $$;
revoke execute on function public.press_winston_mail(text, text, text[], text[], text) from public, anon, authenticated;
grant  execute on function public.press_winston_mail(text, text, text[], text[], text) to service_role;
commit;
