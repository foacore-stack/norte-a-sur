/**
 * Lo que se guarda del jugador en su navegador: preferencias y una partida por puzzle.
 * Funciones puras: devuelven un progreso nuevo y nunca lanzan al leer datos raros.
 */

import { hashTexto } from './rng';

export type Tema = 'sistema' | 'claro' | 'oscuro';

export interface Preferencias {
  tema: Tema;
  daltonico: boolean;
  vioTutorial: boolean;
}

export interface Partida {
  /** Firma del puzzle: si el juego cambia lo que genera, la partida guardada deja de valer. */
  firma: string;
  /** Estado propio del juego (lo valida su `esEstado`). */
  estado: unknown;
  terminado: boolean;
  gano: boolean;
  /** Resumen corto para compartir, ej. "3/6". */
  marcador: string;
  actualizado: number;
}

export interface Progreso {
  version: 1;
  preferencias: Preferencias;
  /** Clave: número de puzzle ("14") o, en práctica, "aleatorio:<semilla>". */
  partidas: Record<string, Partida>;
}

const TEMAS: readonly Tema[] = ['sistema', 'claro', 'oscuro'];
const CLAVE_PARTIDA = /^(\d+|aleatorio:[\w-]+)$/;

export function progresoInicial(): Progreso {
  return { version: 1, preferencias: { tema: 'sistema', daltonico: false, vioTutorial: false }, partidas: {} };
}

export const firmaPuzzle = (puzzle: unknown): string => hashTexto(JSON.stringify(puzzle)).toString(36);

type Objeto = Record<string, unknown>;
const esObjeto = (v: unknown): v is Objeto => typeof v === 'object' && v !== null && !Array.isArray(v);

function leerPartidaGuardada(v: unknown): Partida | null {
  if (!esObjeto(v)) return null;
  const { firma, estado, terminado, gano, marcador, actualizado } = v;
  if (
    typeof firma !== 'string' ||
    estado === undefined ||
    typeof terminado !== 'boolean' ||
    typeof gano !== 'boolean' ||
    typeof marcador !== 'string' ||
    typeof actualizado !== 'number'
  ) {
    return null;
  }
  return { firma, estado, terminado, gano, marcador, actualizado };
}

export function parsearProgreso(json: string | null): Progreso {
  const inicial = progresoInicial();
  if (!json) return inicial;
  let datos: unknown;
  try {
    datos = JSON.parse(json);
  } catch {
    return inicial;
  }
  if (!esObjeto(datos) || datos['version'] !== 1) return inicial;

  const p = esObjeto(datos['preferencias']) ? datos['preferencias'] : {};
  const preferencias: Preferencias = {
    tema: TEMAS.includes(p['tema'] as Tema) ? (p['tema'] as Tema) : inicial.preferencias.tema,
    daltonico: typeof p['daltonico'] === 'boolean' ? p['daltonico'] : inicial.preferencias.daltonico,
    vioTutorial: typeof p['vioTutorial'] === 'boolean' ? p['vioTutorial'] : inicial.preferencias.vioTutorial,
  };

  const partidas: Record<string, Partida> = {};
  if (esObjeto(datos['partidas'])) {
    for (const [clave, valor] of Object.entries(datos['partidas'])) {
      const partida = CLAVE_PARTIDA.test(clave) ? leerPartidaGuardada(valor) : null;
      if (partida) partidas[clave] = partida;
    }
  }
  return { version: 1, preferencias, partidas };
}

export function cambiarPreferencias(progreso: Progreso, cambios: Partial<Preferencias>): Progreso {
  return { ...progreso, preferencias: { ...progreso.preferencias, ...cambios } };
}

/** La partida guardada de ese puzzle, o null si no hay o si el puzzle ya no es el mismo. */
export function leerPartida(progreso: Progreso, clave: string, firma: string): Partida | null {
  const partida = progreso.partidas[clave];
  return partida && partida.firma === firma ? partida : null;
}

export function guardarPartida(progreso: Progreso, clave: string, partida: Partida): Progreso {
  return { ...progreso, partidas: { ...progreso.partidas, [clave]: partida } };
}

export function borrarPartida(progreso: Progreso, clave: string): Progreso {
  const { [clave]: _borrada, ...resto } = progreso.partidas;
  return { ...progreso, partidas: resto };
}
