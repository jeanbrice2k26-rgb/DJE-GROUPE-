-- DJE GROUPE — durcissement sécurité et indexation
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;
revoke all on function private.is_admin() from public, anon;
grant execute on function private.is_admin() to authenticated;

drop policy if exists "profile self or admin read" on public.profiles;
drop policy if exists "admin manage profiles" on public.profiles;
create policy "profile self or admin read" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.is_admin());
create policy "admin manage profiles" on public.profiles for update to authenticated
  using (private.is_admin()) with check (private.is_admin());

drop policy if exists "client own projects or admin" on public.projects;
drop policy if exists "admin create projects" on public.projects;
drop policy if exists "admin update projects" on public.projects;
drop policy if exists "admin delete projects" on public.projects;
create policy "client own projects or admin" on public.projects for select to authenticated
  using (client_id = (select auth.uid()) or private.is_admin());
create policy "admin create projects" on public.projects for insert to authenticated with check (private.is_admin());
create policy "admin update projects" on public.projects for update to authenticated
  using (private.is_admin()) with check (private.is_admin());
create policy "admin delete projects" on public.projects for delete to authenticated using (private.is_admin());

drop policy if exists "files own project or admin" on public.project_files;
drop policy if exists "admin manage project files" on public.project_files;
create policy "files own project or admin" on public.project_files for select to authenticated
  using (private.is_admin() or exists (
    select 1 from public.projects p where p.id = project_id and p.client_id = (select auth.uid())
  ));
create policy "admin insert project files" on public.project_files for insert to authenticated with check (private.is_admin());
create policy "admin update project files" on public.project_files for update to authenticated
  using (private.is_admin()) with check (private.is_admin());
create policy "admin delete project files" on public.project_files for delete to authenticated using (private.is_admin());

drop policy if exists "history own project or admin" on public.project_status_history;
drop policy if exists "admin add history" on public.project_status_history;
create policy "history own project or admin" on public.project_status_history for select to authenticated
  using (private.is_admin() or exists (
    select 1 from public.projects p where p.id = project_id and p.client_id = (select auth.uid())
  ));
create policy "admin add history" on public.project_status_history for insert to authenticated with check (private.is_admin());

drop policy if exists "client own download events" on public.download_events;
drop policy if exists "admin read download events" on public.download_events;
create policy "client own download events" on public.download_events for insert to authenticated
  with check (client_id = (select auth.uid()) and exists (
    select 1 from public.projects p join public.project_files f on f.project_id = p.id
    where p.id = project_id and f.id = file_id and p.client_id = (select auth.uid())
      and p.status in ('sent','downloaded')
  ));
create policy "admin read download events" on public.download_events for select to authenticated using (private.is_admin());

drop policy if exists "admin read order requests" on public.order_requests;
drop policy if exists "admin update order requests" on public.order_requests;
create policy "admin read order requests" on public.order_requests for select to authenticated using (private.is_admin());
create policy "admin update order requests" on public.order_requests for update to authenticated
  using (private.is_admin()) with check (private.is_admin());

drop policy if exists "client read own feedback or admin" on public.feedback;
drop policy if exists "client rate delivered project once" on public.feedback;
create policy "client read own feedback or admin" on public.feedback for select to authenticated
  using (client_id = (select auth.uid()) or private.is_admin());
create policy "client rate delivered project once" on public.feedback for insert to authenticated
  with check (client_id = (select auth.uid()) and exists (
    select 1 from public.projects p where p.id = project_id and p.client_id = (select auth.uid())
      and p.status in ('sent','downloaded')
  ));

drop policy if exists "admin upload project delivery files" on storage.objects;
drop policy if exists "admin manage delivery files" on storage.objects;
drop policy if exists "admin delete delivery files" on storage.objects;
drop policy if exists "client read own delivery files" on storage.objects;
create policy "admin upload project delivery files" on storage.objects for insert to authenticated
  with check (bucket_id = 'project-deliveries' and private.is_admin());
create policy "admin manage delivery files" on storage.objects for update to authenticated
  using (bucket_id = 'project-deliveries' and private.is_admin())
  with check (bucket_id = 'project-deliveries' and private.is_admin());
create policy "admin delete delivery files" on storage.objects for delete to authenticated
  using (bucket_id = 'project-deliveries' and private.is_admin());
create policy "client read own delivery files" on storage.objects for select to authenticated
  using (bucket_id = 'project-deliveries' and (
    private.is_admin() or exists (
      select 1 from public.projects p
      where p.client_id = (select auth.uid()) and (storage.foldername(name))[1] = p.id::text
    )
  ));

drop function if exists public.is_admin();
alter function public.touch_updated_at() set search_path = pg_catalog;

create index if not exists projects_client_id_idx on public.projects(client_id);
create index if not exists project_files_project_id_idx on public.project_files(project_id);
create index if not exists project_status_history_project_id_idx on public.project_status_history(project_id);
create index if not exists project_status_history_changed_by_idx on public.project_status_history(changed_by);
create index if not exists download_events_project_id_idx on public.download_events(project_id);
create index if not exists download_events_file_id_idx on public.download_events(file_id);
create index if not exists download_events_client_id_idx on public.download_events(client_id);
create index if not exists feedback_client_id_idx on public.feedback(client_id);
