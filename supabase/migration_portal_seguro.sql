-- Portal y tablas sueltas más seguros (auditoría 29/11/2026).
-- Se aplica a mano con el OK del dueño.

-- 1) El portal (rol anon + header x-client-code) sólo lee su ficha.
--    Antes podía modificar CUALQUIER columna de su fila (importes, estado,
--    fechas de cobro). El estado 'deploy' lo pone /api/notify con la service role.
drop policy if exists "Client UPDATE matching client" on public.clients;
revoke all on public.clients from anon;
grant select on public.clients to anon;

-- 2) Tabla vieja `projects` (sin uso en el código): estaba abierta a todos
--    para leer y escribir. Se conservan sus filas; nadie salvo la service role accede.
drop policy if exists "Allow anon read/write projects" on public.projects;
revoke all on public.projects from anon, authenticated;

-- 3) Bucket client-assets: límites en el servidor iguales a los del portal
--    (el máximo del formulario es 50 MB) y sólo los tipos que acepta.
update storage.buckets
set file_size_limit = 52428800,
    allowed_mime_types = array[
      'image/*', 'video/*', 'application/pdf', 'text/plain',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
where id = 'client-assets';
