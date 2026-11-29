-- Acceso de administración sólo para cuentas autorizadas (aplicada el 16/11/2026).
-- Antes, las reglas "*_auth_all" / "Admin full access" daban acceso total a CUALQUIER
-- usuario con sesión iniciada: si alguien se registraba en Supabase Auth, veía todo.
-- Ahora exigen public.es_admin(): la cuenta tiene que estar en public.admin_users.
-- Las reglas del portal (rol anon + header x-client-code) no cambian.

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon, authenticated;
grant select on public.admin_users to anon, authenticated;
drop policy if exists "admin_users_ver_la_propia" on public.admin_users;
create policy "admin_users_ver_la_propia" on public.admin_users
  for select to anon, authenticated using (user_id = auth.uid());

-- Para sumar un admin (correr en el SQL Editor con el email real):
-- insert into public.admin_users (user_id)
-- select id from auth.users where email = '<email-del-admin>' on conflict do nothing;

create or replace function public.es_admin()
returns boolean language sql stable security invoker set search_path = ''
as $$ select exists (select 1 from public.admin_users where user_id = auth.uid()) $$;
revoke execute on function public.es_admin() from public;
grant execute on function public.es_admin() to anon, authenticated;

alter policy clients_auth_all on public.clients using (public.es_admin()) with check (public.es_admin());
alter policy messages_auth_all on public.messages using (public.es_admin()) with check (public.es_admin());
alter policy phases_auth_all on public.project_phases using (public.es_admin()) with check (public.es_admin());
alter policy "Admin full access client_brand_info" on public.client_brand_info using (public.es_admin()) with check (public.es_admin());
alter policy "Admin full access uploaded_files" on public.uploaded_files using (public.es_admin()) with check (public.es_admin());

alter policy "Allow Admin and Client Read" on storage.objects using (
  bucket_id = 'client-assets' and (public.es_admin() or (storage.foldername(name))[1] in (
    select clients.id::text from public.clients
    where clients.access_code = ((current_setting('request.headers', true))::json ->> 'x-client-code'))));
alter policy "Allow Admin and Client Delete" on storage.objects using (
  bucket_id = 'client-assets' and (public.es_admin() or (storage.foldername(name))[1] in (
    select clients.id::text from public.clients
    where clients.access_code = ((current_setting('request.headers', true))::json ->> 'x-client-code'))));
alter policy "Allow Admin and Client Insert" on storage.objects with check (
  bucket_id = 'client-assets' and (public.es_admin() or (storage.foldername(name))[1] in (
    select clients.id::text from public.clients
    where clients.access_code = ((current_setting('request.headers', true))::json ->> 'x-client-code'))));
