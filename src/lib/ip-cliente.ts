export function obtenerIpCliente({
  clientAddress,
  headers,
}: {
  clientAddress?: () => string;
  headers: Headers;
}): string {
  try {
    const ip = clientAddress?.()?.trim();
    if (ip) return ip;
  } catch {
    // Astro lanza si no puede determinar la IP.
  }

  return headers.get('x-forwarded-for')?.split(',', 1)[0]?.trim() || 'unknown';
}
