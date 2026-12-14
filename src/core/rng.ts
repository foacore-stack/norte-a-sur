/**
 * Generador pseudoaleatorio con semilla de texto.
 * Misma semilla → misma secuencia en cualquier navegador.
 */

export type Rng = () => number;

/** Semilla del puzzle diario: igual para todos los jugadores de ese juego en esa fecha. */
export const semillaDelPuzzle = (idJuego: string, fecha: string) => `${idJuego}|${fecha}`;

/** Semilla de una partida de práctica (modo DEV). */
export const semillaDePractica = (idJuego: string, semilla: string) => `${idJuego}|practica|${semilla}`;

/** Hash FNV-1a de 32 bits con mezcla final (fmix32 de MurmurHash3). */
export function hashTexto(texto: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** Mulberry32: rápido, de 32 bits y suficiente para un juego. Devuelve valores en [0, 1). */
export function crearRng(semilla: string): Rng {
  let estado = hashTexto(semilla);
  return () => {
    estado = (estado + 0x6d2b79f5) | 0;
    let t = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Entero uniforme en [min, max], ambos incluidos. */
export function enteroEntre(rng: Rng, min: number, max: number): number {
  if (!Number.isInteger(min) || !Number.isInteger(max) || min > max) {
    throw new RangeError(`Rango inválido: [${min}, ${max}]`);
  }
  return min + Math.floor(rng() * (max - min + 1));
}

/** Fisher-Yates sobre una copia; no modifica el arreglo original. */
export function barajar<T>(rng: Rng, arreglo: readonly T[]): T[] {
  const copia = [...arreglo];
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copia[i] as T;
    copia[i] = copia[j] as T;
    copia[j] = tmp;
  }
  return copia;
}
