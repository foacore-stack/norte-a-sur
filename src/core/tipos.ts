/**
 * Contrato entre el núcleo y cada juego. Un juego nuevo solo implementa `JuegoDiario`
 * (en src/juego/) y el núcleo se encarga del día, el guardado, la racha, compartir y el resto.
 */

import type { CriterioRacha } from './racha';
import type { Rng } from './rng';

export interface ColoresJuego {
  /** Botones principales y detalles. Debe leerse bien con texto blanco. */
  acento: string;
  /** Casilla acertada (verde por convención). Con texto blanco. */
  correcto: string;
  /** Casilla presente en otra posición (amarillo por convención). Con texto blanco. Opcional si el juego no lo usa. */
  presente?: string;
  /** Casilla que no está. Con texto blanco. */
  ausente: string;
}

export interface EmojisResultado {
  correcto: string;
  presente: string;
  ausente: string;
}

export interface ConfigJuego {
  /** Minúsculas, números y guiones. Va en la semilla y en la clave de guardado: no lo cambies después de lanzar. */
  id: string;
  nombre: string;
  /** Una frase: se usa en la página y al compartir el enlace. */
  descripcion: string;
  /** Día del puzzle #1, "AAAA-MM-DD" (hora de Santiago). */
  lanzamiento: string;
  colores: ColoresJuego;
  emojis: EmojisResultado;
  tutorial: { parrafos: string[] };
  /** Por defecto "ganar". */
  racha?: CriterioRacha;
}

export interface Resultado {
  terminado: boolean;
  gano: boolean;
  /** Texto corto para compartir, ej. "3/6" o "X/6". */
  marcador: string;
}

export interface ContextoPantalla<P, E> {
  puzzle: P;
  /** Estado guardado (o el inicial si es una partida nueva). */
  estado: E;
  /** Guarda el estado. Si con él la partida termina, el núcleo muestra el final. */
  actualizar(estado: E): void;
  /** Mensaje breve flotante, ej. "Faltan dígitos". */
  avisar(texto: string): void;
}

export interface JuegoDiario<P, E> {
  config: ConfigJuego;
  /** Mismo rng → mismo puzzle. No uses Math.random ni la hora aquí. */
  generatePuzzle(rng: Rng, numeroDePuzzle: number): P;
  estadoInicial(puzzle: P): E;
  /** Valida un estado leído del almacenamiento (puede venir de una versión anterior del juego). */
  esEstado(valor: unknown): valor is E;
  /** Cómo se gana: si la partida terminó, si ganó y el marcador. */
  resultado(puzzle: P, estado: E): Resultado;
  /** Resultado en emojis para compartir. No debe revelar la solución. */
  emojis(puzzle: P, estado: E, emojis: EmojisResultado): string;
  /** Solución legible (se muestra al perder y en el panel DEV). */
  solucion(puzzle: P): string;
  /** Dibuja el juego dentro de `contenedor`. Puede devolver una función de limpieza. */
  pantalla(contenedor: HTMLElement, contexto: ContextoPantalla<P, E>): (() => void) | void;
  /** Ejemplo visual opcional para el tutorial. */
  ejemploTutorial?(): Node;
}
