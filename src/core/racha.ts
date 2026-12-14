/** Estadísticas del jugador, calculadas siempre desde las partidas guardadas. */

import type { Partida } from './progreso';

/** "ganar": la racha cuenta días ganados (perder la corta). "terminar": basta con terminar. */
export type CriterioRacha = 'ganar' | 'terminar';

export interface Estadisticas {
  jugadas: number;
  ganadas: number;
  /** Entero de 0 a 100. */
  porcentajeGanadas: number;
  rachaActual: number;
  rachaMaxima: number;
}

/**
 * Solo cuentan los puzzles diarios hasta hoy. La racha actual sigue viva si hoy aún no se termina
 * (se cuenta hasta ayer) y se pierde al saltarse un día.
 */
export function estadisticas(
  partidas: Readonly<Record<string, Partida>>,
  numeroHoy: number,
  criterio: CriterioRacha = 'ganar',
): Estadisticas {
  const diarias = new Map<number, Partida>();
  for (const [clave, partida] of Object.entries(partidas)) {
    if (!/^\d+$/.test(clave)) continue;
    const numero = Number(clave);
    if (numero >= 1 && numero <= numeroHoy) diarias.set(numero, partida);
  }

  const cumple = (n: number) => {
    const p = diarias.get(n);
    return !!p && p.terminado && (criterio === 'terminar' || p.gano);
  };

  const terminadas = [...diarias.values()].filter((p) => p.terminado);
  const ganadas = terminadas.filter((p) => p.gano).length;

  let rachaActual = 0;
  const hoyTerminado = diarias.get(numeroHoy)?.terminado ?? false;
  if (cumple(numeroHoy) || !hoyTerminado) {
    let n = cumple(numeroHoy) ? numeroHoy : numeroHoy - 1;
    while (cumple(n)) {
      rachaActual++;
      n--;
    }
  }

  let rachaMaxima = 0;
  let seguidas = 0;
  let anterior = Number.NaN;
  for (const n of [...diarias.keys()].sort((a, b) => a - b)) {
    if (!cumple(n)) {
      seguidas = 0;
    } else {
      seguidas = n === anterior + 1 ? seguidas + 1 : 1;
      rachaMaxima = Math.max(rachaMaxima, seguidas);
    }
    anterior = n;
  }

  return {
    jugadas: terminadas.length,
    ganadas,
    porcentajeGanadas: terminadas.length === 0 ? 0 : Math.round((ganadas / terminadas.length) * 100),
    rachaActual,
    rachaMaxima: Math.max(rachaMaxima, rachaActual),
  };
}
