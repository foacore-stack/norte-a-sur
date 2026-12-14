/** Cuándo se activa el modo DEV y cuándo se carga la analítica. */

export function esHostLocal(hostname: string): boolean {
  return ['localhost', '127.0.0.1', '[::1]', '::1'].includes(hostname) || hostname.endsWith('.localhost');
}

/** ?dev=1 lo activa en cualquier sitio; ?dev=0 lo apaga incluso en localhost (para probar como jugador). */
export function detectarDev(url: URL): boolean {
  const parametro = url.searchParams.get('dev');
  if (parametro === '1') return true;
  if (parametro === '0') return false;
  return esHostLocal(url.hostname);
}

/** Solo con un token con forma válida y nunca en modo DEV. */
export function debeCargarAnalitica(token: string | undefined, dev: boolean): boolean {
  return !dev && typeof token === 'string' && /^[\w-]{16,100}$/.test(token.trim());
}
