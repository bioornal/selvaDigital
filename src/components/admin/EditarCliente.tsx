import { useEffect, useState } from 'react';
import type { Client } from '../../types/admin';
import { adminFetch } from '../../lib/admin-fetch';
import ClientForm from './ClientForm';

interface EditarClienteProps {
  clientId: string;
}

type Estado =
  | { tipo: 'cargando' }
  | { tipo: 'ok'; client: Client }
  | { tipo: 'no-encontrado' }
  | { tipo: 'error'; mensaje: string };

/** Carga la ficha en el navegador con la sesión del admin (nada de datos en el HTML del servidor). */
export default function EditarCliente({ clientId }: EditarClienteProps) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'cargando' });

  useEffect(() => {
    let cancelado = false;
    setEstado({ tipo: 'cargando' });
    (async () => {
      try {
        const res = await adminFetch(`/api/admin/clients/${encodeURIComponent(clientId)}`);
        if (cancelado) return;
        if (res.ok) {
          setEstado({ tipo: 'ok', client: (await res.json()) as Client });
        } else if (res.status === 404) {
          setEstado({ tipo: 'no-encontrado' });
        } else {
          setEstado({ tipo: 'error', mensaje: `No se pudo cargar el cliente (error ${res.status}).` });
        }
      } catch (e: any) {
        if (!cancelado) setEstado({ tipo: 'error', mensaje: e?.message || 'No se pudo cargar el cliente.' });
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [clientId]);

  if (estado.tipo === 'cargando') {
    return (
      <div className="flex justify-center py-12">
        <div
          className="w-8 h-8 border-2 border-[var(--line-petrol-strong)] border-t-transparent rounded-full animate-spin"
          role="status"
          aria-label="Cargando cliente"
        />
      </div>
    );
  }

  if (estado.tipo === 'ok') {
    return <ClientForm client={estado.client} />;
  }

  return (
    <div className="text-center py-12">
      <p className="text-[var(--on-petrol-soft)]">
        {estado.tipo === 'no-encontrado' ? 'Cliente no encontrado' : estado.mensaje}
      </p>
      <a href="/admin" className="btn btn-ghost text-sm text-[var(--on-petrol-soft)] hover:text-[var(--on-petrol-soft)] mt-2 inline-block">
        ← Volver al dashboard
      </a>
    </div>
  );
}
