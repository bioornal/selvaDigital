-- Bucket client-assets: quita el acceso sin código (aplicada el 16/11/2026).
-- Estas reglas dejaban a cualquiera con la clave pública listar, subir y BORRAR
-- los archivos de todos los clientes, y anulaban las reglas protegidas.
-- Quedan "Allow Admin and Client Read/Insert/Delete": admin (public.es_admin())
-- o el cliente sobre su propia carpeta (header x-client-code).
-- El bucket sigue siendo público: las URL de file_url (/object/public/...) se siguen viendo.

drop policy if exists "Allow public read" on storage.objects;
drop policy if exists "Allow public upload" on storage.objects;
drop policy if exists "Allow public delete" on storage.objects;
