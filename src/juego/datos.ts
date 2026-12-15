/** Comunas del juego (generadas por scripts/construir-comunas.ts desde datos del INE). */

import datos from './comunas.json';

export interface Comuna {
  codigo: string;
  nombre: string;
  region: string;
  lat: number;
  lon: number;
  /** Ciudad o pueblo sede de la comuna; vacío si se usó el centro del polígono comunal. */
  cabecera: string;
  origen: string;
  provincia: string;
  /** Habitantes según el Censo 2017. */
  poblacion: number;
  /** Superficie en km². */
  superficie: number;
}

/** Ordenadas de norte a sur. */
export const COMUNAS: readonly Comuna[] = datos.comunas;

const POR_CODIGO = new Map(COMUNAS.map((c) => [c.codigo, c]));

export const existeComuna = (codigo: string): boolean => POR_CODIGO.has(codigo);

export function comuna(codigo: string): Comuna {
  const c = POR_CODIGO.get(codigo);
  if (!c) throw new Error(`Comuna desconocida: ${codigo}`);
  return c;
}
