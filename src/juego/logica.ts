/** Reglas de "Norte a Sur": sin DOM, para poder probarlas. */

import { fechaDePuzzle } from '../core/fecha';
import { barajar, enteroEntre, type Rng } from '../core/rng';
import type { EmojisResultado, Resultado } from '../core/tipos';
import { config } from './config';
import { COMUNAS, comuna, existeComuna, type Comuna } from './datos';

export const CANTIDAD = 6;
export const INTENTOS = 6;
/** Separación mínima en latitud entre dos comunas del mismo día (0,10° ≈ 11 km), para que el orden no sea ambiguo. */
export const UMBRAL = 0.1;

export interface Dificultad {
  titulo: string;
  /** Separación mínima en latitud entre comunas vecinas (grados). */
  separacion: number;
  /** Diferencia máxima entre la más al norte y la más al sur (grados). */
  rango?: number;
  /** Las 6 de una misma región. */
  regional?: boolean;
}

/** Por día de la semana (0 = domingo, como Date.getUTCDay). */
export const DIFICULTADES: Readonly<Record<number, Dificultad>> = {
  1: { titulo: 'Lunes · comunas muy separadas', separacion: 2.5 },
  2: { titulo: 'Martes · comunas separadas', separacion: 1.2 },
  3: { titulo: 'Miércoles · distancia media', separacion: 0.6, rango: 8 },
  4: { titulo: 'Jueves · comunas cercanas', separacion: 0.3, rango: 4 },
  5: { titulo: 'Viernes · comunas muy cercanas', separacion: UMBRAL, rango: 1.5 },
  6: { titulo: 'Sábado · desafío regional', separacion: UMBRAL, regional: true },
  0: { titulo: 'Domingo · desafío regional', separacion: UMBRAL, regional: true },
};

export interface Puzzle {
  /** Día de la semana que define la dificultad. */
  dia: number;
  /** Región del desafío regional; null los demás días. */
  region: string | null;
  /** Códigos de las comunas en el orden en que aparecen al empezar. */
  comunas: string[];
}

export interface Estado {
  /** Orden actual de la columna (códigos, de arriba a abajo). */
  orden: string[];
  /** Órdenes comprobados. */
  intentos: string[][];
}

export const dificultad = (p: Puzzle): Dificultad => DIFICULTADES[p.dia] ?? DIFICULTADES[1]!;

export function diaDelPuzzle(numero: number): number {
  return new Date(`${fechaDePuzzle(numero, config.lanzamiento)}T12:00:00Z`).getUTCDay();
}

const deNorteASur = (a: Comuna, b: Comuna) => b.lat - a.lat;

/** Cuántas comunas de la lista se pueden elegir con esa separación mínima (máximo posible). */
function maximoSeparadas(lista: readonly Comuna[], separacion: number): number {
  let cuenta = 0;
  let ultima = Number.POSITIVE_INFINITY;
  for (const c of [...lista].sort(deNorteASur)) {
    if (ultima - c.lat >= separacion) {
      cuenta++;
      ultima = c.lat;
    }
  }
  return cuenta;
}

const PORREGION = new Map<string, Comuna[]>();
for (const c of COMUNAS) PORREGION.set(c.region, [...(PORREGION.get(c.region) ?? []), c]);

/** Regiones que pueden tener un desafío regional (6 comunas separadas al menos por el umbral). */
export const REGIONES_DESAFIO: readonly string[] = [...PORREGION.keys()].filter(
  (r) => maximoSeparadas(PORREGION.get(r) ?? [], UMBRAL) >= CANTIDAD,
);

function elegir(rng: Rng, grupo: readonly Comuna[], d: Dificultad): Comuna[] {
  const separacion = Math.max(d.separacion, UMBRAL);
  for (let intento = 0; intento < 500; intento++) {
    const elegidas: Comuna[] = [];
    for (const c of barajar(rng, grupo)) {
      const lats = [...elegidas.map((e) => e.lat), c.lat];
      const separada = elegidas.every((e) => Math.abs(e.lat - c.lat) >= separacion);
      const dentro = d.rango === undefined || Math.max(...lats) - Math.min(...lats) <= d.rango;
      if (separada && dentro) elegidas.push(c);
      if (elegidas.length === CANTIDAD) return elegidas;
    }
  }
  throw new Error(`No se pudieron elegir ${CANTIDAD} comunas para: ${d.titulo}`);
}

/** Baraja hasta que a lo más una comuna quede en su lugar (y nunca el orden resuelto). */
function ordenInicial(rng: Rng, correcto: readonly string[]): string[] {
  for (let i = 0; i < 100; i++) {
    const orden = barajar(rng, correcto);
    if (orden.filter((c, j) => c === correcto[j]).length <= 1) return orden;
  }
  return [...correcto.slice(1), correcto[0]!]; // rotar: ninguna queda en su lugar
}

export function generatePuzzle(rng: Rng, numeroDePuzzle: number): Puzzle {
  // En práctica (modo DEV, número 0 o menor) se sortea el día para probar todas las dificultades.
  const dia = numeroDePuzzle >= 1 ? diaDelPuzzle(numeroDePuzzle) : enteroEntre(rng, 0, 6);
  const d = DIFICULTADES[dia]!;
  let region: string | null = null;
  let grupo: readonly Comuna[] = COMUNAS;
  if (d.regional) {
    region = REGIONES_DESAFIO[enteroEntre(rng, 0, REGIONES_DESAFIO.length - 1)]!;
    grupo = PORREGION.get(region) ?? [];
  }
  const correcto = elegir(rng, grupo, d).sort(deNorteASur).map((c) => c.codigo);
  return { dia, region, comunas: ordenInicial(rng, correcto) };
}

/** Códigos de norte a sur. */
export function ordenCorrecto(p: Puzzle): string[] {
  return p.comunas.map(comuna).sort(deNorteASur).map((c) => c.codigo);
}

/** true en cada posición que coincide con el orden correcto. */
export function marcas(p: Puzzle, orden: readonly string[]): boolean[] {
  const correcto = ordenCorrecto(p);
  return orden.map((c, i) => c === correcto[i]);
}

/** "presente" = a un solo lugar (arriba o abajo) de su posición correcta. */
export type Marca = 'correcto' | 'presente' | 'ausente';

export function estados(p: Puzzle, orden: readonly string[]): Marca[] {
  const correcto = ordenCorrecto(p);
  return orden.map((c, i) => {
    const distancia = Math.abs(correcto.indexOf(c) - i);
    return distancia === 0 ? 'correcto' : distancia === 1 ? 'presente' : 'ausente';
  });
}

export interface Pista {
  nombre: 'región' | 'provincia';
  /** Se muestra después de este número de intentos. */
  tras: number;
}

/** Pistas que se van abriendo (población y superficie se ven siempre). En el desafío regional la región ya se sabe. */
export const pistas = (p: Puzzle): Pista[] =>
  p.region
    ? [{ nombre: 'provincia', tras: 2 }]
    : [
        { nombre: 'región', tras: 2 },
        { nombre: 'provincia', tras: 4 },
      ];

/** Posiciones que ya se acertaron en algún intento: quedan fijas. */
export function fijas(p: Puzzle, e: Estado): Set<number> {
  const resultado = new Set<number>();
  for (const intento of e.intentos) marcas(p, intento).forEach((ok, i) => ok && resultado.add(i));
  return resultado;
}

/** Mueve la tarjeta de `desde` a `hasta`; las fijas no se mueven y las demás se corren saltándolas. */
export function mover(p: Puzzle, e: Estado, desde: number, hasta: number): string[] {
  const fija = fijas(p, e);
  if (fija.has(desde) || fija.has(hasta) || desde === hasta) return e.orden;
  const libres = e.orden.map((_, i) => i).filter((i) => !fija.has(i));
  const tarjetas = libres.map((i) => e.orden[i]!);
  const de = libres.indexOf(desde);
  const a = libres.indexOf(hasta);
  if (de < 0 || a < 0) return e.orden;
  const [movida] = tarjetas.splice(de, 1);
  tarjetas.splice(a, 0, movida!);
  const nuevo = [...e.orden];
  libres.forEach((i, k) => (nuevo[i] = tarjetas[k]!));
  return nuevo;
}

const iguales = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** El orden actual es igual al último comprobado. */
export const yaProbado = (e: Estado): boolean => {
  const ultimo = e.intentos.at(-1);
  return ultimo !== undefined && iguales(ultimo, e.orden);
};

export function resultado(p: Puzzle, e: Estado): Resultado {
  const correcto = ordenCorrecto(p);
  const ganoEn = e.intentos.findIndex((intento) => iguales(intento, correcto));
  const gano = ganoEn >= 0;
  const terminado = gano || e.intentos.length >= INTENTOS;
  return { terminado, gano, marcador: !terminado ? '' : gano ? `${ganoEn + 1}/${INTENTOS}` : `X/${INTENTOS}` };
}

/** Agrega el orden actual como intento (si la partida sigue y no es un orden ya comprobado). */
export function comprobar(p: Puzzle, e: Estado): Estado {
  if (resultado(p, e).terminado || yaProbado(e)) return e;
  return { orden: e.orden, intentos: [...e.intentos, [...e.orden]] };
}

export const estadoInicial = (p: Puzzle): Estado => ({ orden: [...p.comunas], intentos: [] });

function esOrden(v: unknown): v is string[] {
  return Array.isArray(v) && v.length === CANTIDAD && v.every((c) => typeof c === 'string' && existeComuna(c)) && new Set(v).size === CANTIDAD;
}

export function esEstado(valor: unknown): valor is Estado {
  if (typeof valor !== 'object' || valor === null) return false;
  const { orden, intentos } = valor as { orden?: unknown; intentos?: unknown };
  if (!esOrden(orden) || !Array.isArray(intentos) || intentos.length > INTENTOS) return false;
  const mismas = (o: string[]) => o.every((c) => orden.includes(c));
  return intentos.every((i) => esOrden(i) && mismas(i));
}

/** Filas = posiciones de norte a sur; columnas = intentos. No revela las comunas. */
export function emojis(p: Puzzle, e: Estado, em: EmojisResultado): string {
  const porIntento = e.intentos.map((intento) => estados(p, intento));
  const filas = Array.from({ length: CANTIDAD }, (_, i) => porIntento.map((m) => em[m[i]!]).join(''));
  return ['⬆️ Norte', ...filas, '⬇️ Sur'].join('\n');
}

export const solucion = (p: Puzzle): string => ordenCorrecto(p).map((c) => comuna(c).nombre).join(' → ');

/** Distancia en km sobre la superficie terrestre (fórmula del semiverseno). */
export function distanciaKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}
