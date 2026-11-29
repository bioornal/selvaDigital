-- Activa la RLS en clients (aplicada el 16/11/2026). Antes, con la clave pública
-- cualquiera podía leer y modificar todos los clientes.
-- Reglas que ya existían y pasan a aplicarse:
--   · "Client SELECT matching client" / "Client UPDATE matching client" (anon):
--     el portal sólo ve y edita la fila cuyo access_code viene en el header x-client-code.
--   · clients_auth_all (authenticated): acceso total con sesión iniciada (panel admin).
-- Las API del servidor usan la service role y no pasan por la RLS.

alter table public.clients enable row level security;
