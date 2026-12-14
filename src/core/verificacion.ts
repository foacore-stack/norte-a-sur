/** Comprobaciones de un juego: las usan las pruebas y `npm run verificar` antes de publicar. */

import { contraste, esColorHex } from './color';
import { sumarDias, numeroDePuzzle, validarFecha } from './fecha';
import { firmaPuzzle } from './progreso';
import { crearRng, semillaDelPuzzle } from './rng';
import type { ConfigJuego, JuegoDiario } from './tipos';

const CONTRASTE_MINIMO = 4.5;

export function verificarConfig(c: ConfigJuego): string[] {
  const errores: string[] = [];
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(c.id)) errores.push(`id "${c.id}": usa minúsculas, números y guiones`);
  if (c.nombre.trim() === '') errores.push('Falta el nombre');
  if (c.descripcion.trim() === '') errores.push('Falta la descripción');
  try {
    validarFecha(c.lanzamiento);
  } catch {
    errores.push(`Fecha de lanzamiento inválida: "${c.lanzamiento}"`);
  }
  for (const [nombre, color] of Object.entries(c.colores)) {
    if (color === undefined) continue; // "presente" es opcional
    if (!esColorHex(color)) errores.push(`Color ${nombre} "${color}": usa el formato #rrggbb`);
    else if (contraste(color, '#ffffff') < CONTRASTE_MINIMO) {
      errores.push(`Color ${nombre} ${color}: poco contraste con texto blanco (${contraste(color, '#ffffff').toFixed(2)}, mínimo ${CONTRASTE_MINIMO})`);
    }
  }
  for (const [nombre, emoji] of Object.entries(c.emojis)) {
    if (emoji.trim() === '') errores.push(`Falta el emoji ${nombre}`);
  }
  if (c.tutorial.parrafos.filter((p) => p.trim() !== '').length === 0) errores.push('El tutorial no tiene texto');
  return errores;
}

export interface ResultadoVerificacion {
  errores: string[];
  /** Puzzles distintos en el período (para notar generadores con poca variedad). */
  distintos: number;
}

/** Genera `dias` puzzles desde `desde` y comprueba que el juego cumpla el contrato. */
export function verificarJuego<P, E>(juego: JuegoDiario<P, E>, desde: string, dias: number): ResultadoVerificacion {
  const errores: string[] = [];
  const firmas = new Set<string>();
  for (let i = 0; i < dias; i++) {
    const fecha = sumarDias(desde, i);
    const numero = numeroDePuzzle(fecha, juego.config.lanzamiento);
    const semilla = semillaDelPuzzle(juego.config.id, fecha);
    try {
      const puzzle = juego.generatePuzzle(crearRng(semilla), numero);
      const otraVez = juego.generatePuzzle(crearRng(semilla), numero);
      const firma = firmaPuzzle(puzzle);
      if (firma !== firmaPuzzle(otraVez)) errores.push(`${fecha}: la misma semilla dio puzzles distintos`);
      if (firmaPuzzle(JSON.parse(JSON.stringify(puzzle))) !== firma) errores.push(`${fecha}: el puzzle no sobrevive a JSON`);
      firmas.add(firma);

      const estado = juego.estadoInicial(puzzle);
      if (!juego.esEstado(estado) || !juego.esEstado(JSON.parse(JSON.stringify(estado)))) {
        errores.push(`${fecha}: el estado inicial no pasa esEstado (ni tras pasar por JSON)`);
      }
      if (juego.resultado(puzzle, estado).terminado) errores.push(`${fecha}: la partida empieza terminada`);
      if (juego.solucion(puzzle).trim() === '') errores.push(`${fecha}: la solución está vacía`);
    } catch (error) {
      errores.push(`${fecha}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return { errores, distintos: firmas.size };
}
