-- Archivos del portal atados a la carpeta de su cliente (auditoría de seguridad 29/11/2026).
-- Se corre a mano en el SQL Editor. Las 57 filas existentes al 29/11/2026 ya cumplen las tres reglas.
--
-- Antes: la política "Client INSERT uploaded_files" sólo exigía que client_id fuera el del código,
-- así que un cliente podía registrar "archivos" con cualquier file_url (otro sitio) o file_name
-- con rutas ("../x"), que el panel después usaba en vistas previas, descargas y el ZIP.

alter table public.uploaded_files
  drop constraint if exists uploaded_files_ruta_en_carpeta_del_cliente,
  drop constraint if exists uploaded_files_url_del_bucket,
  drop constraint if exists uploaded_files_nombre_sin_rutas;

-- La ruta del objeto vive dentro de la carpeta del cliente y no sube de nivel.
alter table public.uploaded_files
  add constraint uploaded_files_ruta_en_carpeta_del_cliente
  check (file_path like client_id::text || '/%' and file_path !~ '(^|/)\.\.?(/|$)' and position('\' in file_path) = 0);

-- La URL es la pública de ese mismo objeto en el bucket client-assets.
alter table public.uploaded_files
  add constraint uploaded_files_url_del_bucket
  check (file_url like 'https://%/storage/v1/object/public/client-assets/' || file_path);

-- El nombre visible es sólo un nombre: sin barras ni "..", y con largo acotado.
alter table public.uploaded_files
  add constraint uploaded_files_nombre_sin_rutas
  check (position('/' in file_name) = 0 and position('\' in file_name) = 0 and file_name not like '..%' and char_length(file_name) between 1 and 255);
