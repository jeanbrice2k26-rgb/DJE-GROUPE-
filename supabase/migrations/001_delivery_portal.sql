-- DJE GROUPE — espace de livraison / Supabase
create extension if not exists pgcrypto;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 email text unique not null, full_name text,
 role text not null default 'client' check(role in ('admin','client')),
 created_at timestamptz not null default now()
);
create table if not exists public.projects (
 id uuid primary key default gen_random_uuid(),
 reference text not null unique default ('DJE-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,8))),
 client_id uuid not null references public.profiles(id) on delete restrict,
 title text not null, description text, instructions text,
 status text not null default 'preparation' check(status in ('preparation','sent','downloaded')),
 delivery_date timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.project_files (
 id uuid primary key default gen_random_uuid(), project_id uuid not null references public.projects(id) on delete cascade,
 storage_path text not null unique, file_name text not null, content_type text,
 size_bytes bigint not null check(size_bytes>=0), uploaded_at timestamptz not null default now()
);
create table if not exists public.project_status_history (
 id bigint generated always as identity primary key, project_id uuid not null references public.projects(id) on delete cascade,
 old_status text, new_status text not null, changed_by uuid references public.profiles(id), changed_at timestamptz not null default now()
);
create table if not exists public.download_events (
 id bigint generated always as identity primary key, project_id uuid not null references public.projects(id) on delete cascade,
 file_id uuid not null references public.project_files(id) on delete cascade,
 client_id uuid not null references public.profiles(id), downloaded_at timestamptz not null default now()
);
create table if not exists public.feedback (
 id uuid primary key default gen_random_uuid(), project_id uuid not null unique references public.projects(id) on delete cascade,
 client_id uuid not null references public.profiles(id), rating smallint not null check(rating between 1 and 5),
 comment text check(char_length(comment)<=2000), created_at timestamptz not null default now()
);
create table if not exists public.order_requests (
 id uuid primary key default gen_random_uuid(),
 full_name text not null check(char_length(btrim(full_name)) between 2 and 100),
 email text not null check(char_length(email) between 5 and 160 and position('@' in email)>1),
 country text not null check(char_length(btrim(country)) between 2 and 80),
 service text not null check(char_length(btrim(service)) between 2 and 160),
 quantity integer check(quantity between 1 and 100),
 desired_deadline text check(char_length(desired_deadline)<=100),
 details text not null check(char_length(btrim(details)) between 10 and 3000),
 estimate text check(char_length(estimate)<=80),
 status text not null default 'new' check(status in ('new','reviewed','accepted','in_progress','delivered','declined')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index if not exists order_requests_created_at_idx on public.order_requests(created_at desc);
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.profiles where id=auth.uid() and role='admin'); $$;
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public
as $$ begin insert into public.profiles(id,email,full_name) values(new.id,new.email,coalesce(new.raw_user_meta_data->>'full_name','')) on conflict(id) do update set email=excluded.email; return new; end; $$;
drop trigger if exists on_auth_user_created_dje on auth.users;
create trigger on_auth_user_created_dje after insert on auth.users for each row execute procedure public.handle_new_user();
create or replace function public.touch_updated_at() returns trigger language plpgsql
as $$ begin new.updated_at=now(); return new; end; $$;
drop trigger if exists projects_touch_updated_at on public.projects;
create trigger projects_touch_updated_at before update on public.projects for each row execute procedure public.touch_updated_at();
drop trigger if exists order_requests_touch_updated_at on public.order_requests;
create trigger order_requests_touch_updated_at before update on public.order_requests for each row execute procedure public.touch_updated_at();
create or replace function public.log_project_status() returns trigger language plpgsql security definer set search_path=public
as $$ begin if old.status is distinct from new.status then insert into public.project_status_history(project_id,old_status,new_status,changed_by) values(new.id,old.status,new.status,auth.uid()); end if; return new; end; $$;
drop trigger if exists projects_status_history on public.projects;
create trigger projects_status_history after update of status on public.projects for each row execute procedure public.log_project_status();
-- Un clic sur un lien signé ne prouve pas que le fichier a été effectivement téléchargé.
-- Les événements sont conservés à titre de journal, sans modifier automatiquement le statut du projet.
drop trigger if exists download_marks_project on public.download_events;
drop function if exists public.mark_project_downloaded();

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.project_files enable row level security;
alter table public.project_status_history enable row level security;
alter table public.download_events enable row level security;
alter table public.feedback enable row level security;
alter table public.order_requests enable row level security;

-- Nettoyage préalable pour rendre les politiques réapplicables sans doublons.
drop policy if exists "profile self or admin read" on public.profiles;
drop policy if exists "admin manage profiles" on public.profiles;
drop policy if exists "client own projects or admin" on public.projects;
drop policy if exists "admin create projects" on public.projects;
drop policy if exists "admin update projects" on public.projects;
drop policy if exists "admin delete projects" on public.projects;
drop policy if exists "files own project or admin" on public.project_files;
drop policy if exists "admin manage project files" on public.project_files;
drop policy if exists "history own project or admin" on public.project_status_history;
drop policy if exists "admin add history" on public.project_status_history;
drop policy if exists "client own download events" on public.download_events;
drop policy if exists "admin read download events" on public.download_events;
drop policy if exists "client read own feedback or admin" on public.feedback;
drop policy if exists "client rate delivered project once" on public.feedback;

create policy "profile self or admin read" on public.profiles for select using(id=auth.uid() or public.is_admin());
create policy "admin manage profiles" on public.profiles for update using(public.is_admin()) with check(public.is_admin());
create policy "client own projects or admin" on public.projects for select using(client_id=auth.uid() or public.is_admin());
create policy "admin create projects" on public.projects for insert with check(public.is_admin());
create policy "admin update projects" on public.projects for update using(public.is_admin()) with check(public.is_admin());
create policy "admin delete projects" on public.projects for delete using(public.is_admin());
create policy "files own project or admin" on public.project_files for select using(public.is_admin() or exists(select 1 from public.projects p where p.id=project_id and p.client_id=auth.uid()));
create policy "admin manage project files" on public.project_files for all using(public.is_admin()) with check(public.is_admin());
create policy "history own project or admin" on public.project_status_history for select using(public.is_admin() or exists(select 1 from public.projects p where p.id=project_id and p.client_id=auth.uid()));
create policy "admin add history" on public.project_status_history for insert with check(public.is_admin());
create policy "client own download events" on public.download_events for insert with check(client_id=auth.uid() and exists(select 1 from public.projects p join public.project_files f on f.project_id=p.id where p.id=project_id and f.id=file_id and p.client_id=auth.uid() and p.status in ('sent','downloaded')));
create policy "admin read download events" on public.download_events for select using(public.is_admin());
drop policy if exists "public submit order request" on public.order_requests;
drop policy if exists "admin read order requests" on public.order_requests;
drop policy if exists "admin update order requests" on public.order_requests;
create policy "public submit order request" on public.order_requests for insert to anon, authenticated with check(status='new');
create policy "admin read order requests" on public.order_requests for select to authenticated using(public.is_admin());
create policy "admin update order requests" on public.order_requests for update to authenticated using(public.is_admin()) with check(public.is_admin());
grant insert on public.order_requests to anon, authenticated;
grant select, update on public.order_requests to authenticated;
grant execute on function public.is_admin() to authenticated;

create policy "client read own feedback or admin" on public.feedback for select using(client_id=auth.uid() or public.is_admin());
create policy "client rate delivered project once" on public.feedback for insert with check(client_id=auth.uid() and exists(select 1 from public.projects p where p.id=project_id and p.client_id=auth.uid() and p.status in ('sent','downloaded')));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('project-deliveries','project-deliveries',false,52428800,array['application/pdf','image/png','image/jpeg','image/webp','application/zip','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'])
on conflict(id) do update set public=false,file_size_limit=52428800;
create policy "admin upload project delivery files" on storage.objects for insert with check(bucket_id='project-deliveries' and public.is_admin());
create policy "admin manage delivery files" on storage.objects for update using(bucket_id='project-deliveries' and public.is_admin()) with check(bucket_id='project-deliveries' and public.is_admin());
create policy "admin delete delivery files" on storage.objects for delete using(bucket_id='project-deliveries' and public.is_admin());
create policy "client read own delivery files" on storage.objects for select using(bucket_id='project-deliveries' and (public.is_admin() or exists(select 1 from public.projects p where p.client_id=auth.uid() and (storage.foldername(name))[1]=p.id::text)));
-- Les projets Supabase récents n'exposent pas automatiquement les nouvelles tables au Data API.
-- Les GRANT donnent les droits SQL nécessaires; les politiques RLS ci-dessus limitent les lignes accessibles.
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.projects to authenticated;
grant select, insert, update, delete on public.project_files to authenticated;
grant select, insert on public.project_status_history to authenticated;
grant select, insert on public.download_events to authenticated;
grant select, insert on public.feedback to authenticated;
grant usage, select on all sequences in schema public to authenticated;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.log_project_status() from public, anon, authenticated;

-- Après création du compte admin : update public.profiles set role='admin' where id='UUID_DU_COMPTE';
