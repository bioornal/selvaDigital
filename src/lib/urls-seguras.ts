// Validación de datos que escribe el cliente del portal antes de mostrarlos en el panel.
// Puro (sin supabase ni DOM) para poder probarlo con node --test.

/** URL normalizada sólo si es http(s) absoluta; si no, null (javascript:, data:, relativas, vacías…). */
export function urlExternaSegura(valor: unknown): string | null {
  if (typeof valor !== 'string') return null;
  const texto = valor.trim();
  if (!texto) return null;
  try {
    const url = new URL(texto);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

const CONTROL = /[\u0000-\u001f\u007f]/;

/**
 * URL pública del archivo, derivada de file_path (nunca de file_url).
 * file_path debe vivir dentro de la carpeta del cliente: `${clientId}/…`, sin '..', '\\' ni segmentos vacíos.
 * `getPublicUrl` se inyecta (en la app: supabase.storage.from('client-assets').getPublicUrl(p).data.publicUrl).
 */
export function urlArchivoCliente(
  filePath: unknown,
  clientId: unknown,
  getPublicUrl: (path: string) => string | null | undefined,
): string | null {
  if (typeof filePath !== 'string' || typeof clientId !== 'string' || !clientId) return null;
  if (clientId.includes('/') || clientId.includes('\\') || clientId === '.' || clientId === '..') return null;
  if (!filePath.startsWith(`${clientId}/`)) return null;
  if (filePath.includes('\\') || CONTROL.test(filePath)) return null;
  const segmentos = filePath.split('/');
  if (segmentos.length < 2) return null;
  if (segmentos.some((s) => s === '' || s === '.' || s === '..')) return null;
  let publica: string | null | undefined;
  try {
    publica = getPublicUrl(filePath);
  } catch {
    return null;
  }
  return urlExternaSegura(publica);
}

/** Nombre apto para un ZIP/descarga: sin rutas, '..' ni caracteres de control; máx. 150; fallback 'archivo'. */
export function nombreArchivoSeguro(nombre: unknown): string {
  let base = typeof nombre === 'string' ? nombre : '';
  base = base.replace(new RegExp(CONTROL.source, 'g'), '');
  base = base.split(/[\\/]/).pop() ?? '';
  base = base.trim().replace(/^\.{2,}/, '').trim();
  if (base === '.') base = '';
  if (base.length > 150) {
    const punto = base.lastIndexOf('.');
    const ext = punto > 0 && base.length - punto <= 10 ? base.slice(punto) : '';
    base = base.slice(0, 150 - ext.length) + ext;
  }
  return base || 'archivo';
}

/** Generador de nombres únicos dentro de una misma carpeta: a.png, a-2.png, a-3.png… */
export function crearNombresUnicos(): (nombre: unknown) => string {
  const usados = new Set<string>();
  return (nombre) => {
    const seguro = nombreArchivoSeguro(nombre);
    let candidato = seguro;
    if (usados.has(candidato.toLowerCase())) {
      const punto = seguro.lastIndexOf('.');
      const raiz = punto > 0 ? seguro.slice(0, punto) : seguro;
      const ext = punto > 0 ? seguro.slice(punto) : '';
      let n = 2;
      do {
        candidato = `${raiz}-${n}${ext}`;
        n++;
      } while (usados.has(candidato.toLowerCase()));
    }
    usados.add(candidato.toLowerCase());
    return candidato;
  };
}
