const ALFABETO_CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const GRUPO = `[${ALFABETO_CROCKFORD}]{4}`;

export const CODIGO_PORTAL_REGEX = new RegExp(`^SELVA-(?:${GRUPO}-){3}${GRUPO}$`);

export function generarCodigoPortal(): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
  let codigo = 'SELVA';
  for (let i = 0; i < bytes.length; i++) {
    if (i % 4 === 0) codigo += '-';
    codigo += ALFABETO_CROCKFORD[bytes[i] & 31];
  }
  return codigo;
}

export function normalizarCodigoPortal(s: string): string {
  return s.trim().toUpperCase();
}
