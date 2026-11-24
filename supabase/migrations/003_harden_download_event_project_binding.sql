-- Ensure a download event cannot point to a different project than its file.
drop policy if exists "client own download events" on public.download_events;

create policy "client own download events" on public.download_events
for insert to authenticated
with check (
  client_id = (select auth.uid())
  and exists (
    select 1
    from public.projects p
    join public.project_files f on f.project_id = p.id
    where p.id = download_events.project_id
      and f.id = download_events.file_id
      and p.client_id = (select auth.uid())
      and p.status in ('sent','downloaded')
  )
);
