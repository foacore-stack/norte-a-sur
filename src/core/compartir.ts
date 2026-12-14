/** Texto para compartir el resultado (sin spoilers: solo marcador y emojis) y la cuenta regresiva. */

export interface DatosCompartir {
  nombre: string;
  /** null en una partida de práctica (modo DEV). */
  numero: number | null;
  marcador: string;
  emojis: string;
  url?: string;
}

/** "Nombre #N · marcador", los emojis justo debajo y, separado por una línea en blanco, el enlace. */
export function textoCompartir(d: DatosCompartir): string {
  const titulo = d.numero === null ? `${d.nombre} (práctica)` : `${d.nombre} #${d.numero}`;
  const cuerpo = `${[titulo, d.marcador].filter(Boolean).join(' · ')}\n${d.emojis}`;
  return d.url ? `${cuerpo}\n\n${d.url}` : cuerpo;
}

/** "HH:MM:SS"; redondea hacia arriba para no mostrar 00:00:00 antes de tiempo. */
export function formatearCuenta(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const dos = (n: number) => String(n).padStart(2, '0');
  return `${dos(Math.floor(total / 3600))}:${dos(Math.floor((total % 3600) / 60))}:${dos(total % 60)}`;
}
