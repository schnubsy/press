-- Applied 2026-12-22 (Mark's go): the 2026 rally is archived; close its anonymous upload access. The bucket was emptied first.
drop policy if exists rally_media_read on storage.objects;
drop policy if exists rally_media_insert on storage.objects;
drop policy if exists rally_media_update on storage.objects;
drop policy if exists rally_media_delete on storage.objects;
