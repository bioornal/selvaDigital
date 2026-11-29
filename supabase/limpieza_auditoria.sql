-- Limpieza de la auditoría (29/11/2026). Se corre a mano en el SQL Editor.

-- 1) Avisos de seguridad de Supabase sobre funciones.
--    rls_auto_enable es una función de event trigger: nadie necesita llamarla por la API.
revoke execute on function public.rls_auto_enable() from anon, authenticated, public;
--    search_path fijo para la función del trigger updated_at.
alter function public.update_updated_at_column() set search_path = '';

-- 2) Filas de uploaded_files cuyo archivo ya no existe en el bucket
--    (23 filas al 29/11/2026, todas del 29/07/2026). Sólo borra filas, no archivos.
delete from public.uploaded_files u
where not exists (
  select 1 from storage.objects o
  where o.bucket_id = 'client-assets' and o.name = u.file_path
);
