/** El módulo del juego: todo lo que el núcleo necesita saber de "Norte a Sur". */

import type { JuegoDiario } from '../core/tipos';
import { config } from './config';
import { emojis, esEstado, estadoInicial, generatePuzzle, resultado, solucion, type Estado, type Puzzle } from './logica';
import { ejemploTutorial, pantalla } from './pantalla';

export const juego: JuegoDiario<Puzzle, Estado> = {
  config,
  generatePuzzle,
  estadoInicial,
  esEstado,
  resultado,
  emojis,
  solucion,
  pantalla,
  ejemploTutorial,
};
