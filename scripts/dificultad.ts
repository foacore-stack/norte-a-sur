/**
 * Informe de dificultad: genera un año de puzzles y muestra, por día de la semana, cuán separadas
 * quedan las comunas. Sirve para comprobar que la dificultad sube de lunes a viernes.
 * Uso: npm run dificultad
 */

import { fechaDePuzzle, fechaEnZona, numeroDePuzzle } from '../src/core/fecha';
import { crearRng, semillaDelPuzzle } from '../src/core/rng';
import { juego } from '../src/juego';
import { comuna } from '../src/juego/datos';
import { DIFICULTADES, ordenCorrecto } from '../src/juego/logica';

const DIAS = 365;
const { config } = juego;
const desde = Math.max(1, numeroDePuzzle(fechaEnZona(), config.lanzamiento));

interface Acumulado {
  n: number;
  separacionMin: number;
  separacionMedia: number;
  rango: number;
  minimaVista: number;
}
const porDia = new Map<number, Acumulado>();
const regiones = new Map<string, number>();
const apariciones = new Map<string, number>();

for (let numero = desde; numero < desde + DIAS; numero++) {
  const fecha = fechaDePuzzle(numero, config.lanzamiento);
  const p = juego.generatePuzzle(crearRng(semillaDelPuzzle(config.id, fecha)), numero);
  const lats = ordenCorrecto(p).map((c) => comuna(c).lat);
  const separaciones = lats.slice(1).map((lat, i) => lats[i]! - lat);
  const a = porDia.get(p.dia) ?? { n: 0, separacionMin: 0, separacionMedia: 0, rango: 0, minimaVista: Infinity };
  a.n++;
  a.separacionMin += Math.min(...separaciones);
  a.separacionMedia += separaciones.reduce((x, y) => x + y, 0) / separaciones.length;
  a.rango += lats[0]! - lats.at(-1)!;
  a.minimaVista = Math.min(a.minimaVista, ...separaciones);
  porDia.set(p.dia, a);
  if (p.region) regiones.set(p.region, (regiones.get(p.region) ?? 0) + 1);
  for (const c of p.comunas) apariciones.set(c, (apariciones.get(c) ?? 0) + 1);
}

const f = (n: number) => n.toFixed(2).padStart(6);
console.log(`Puzzles #${desde} a #${desde + DIAS - 1} (grados de latitud; 1° ≈ 111 km)\n`);
console.log('Día                              | sep. mín. | sep. media | rango N–S | mínima vista');
for (const dia of [1, 2, 3, 4, 5, 6, 0]) {
  const a = porDia.get(dia);
  if (!a) continue;
  const titulo = DIFICULTADES[dia]!.titulo.padEnd(32);
  console.log(`${titulo} |   ${f(a.separacionMin / a.n)}  |   ${f(a.separacionMedia / a.n)}   |  ${f(a.rango / a.n)}   |   ${f(a.minimaVista)}`);
}
console.log('\nDesafíos regionales por región:');
for (const [region, n] of [...regiones].sort((x, y) => y[1] - x[1])) console.log(`  ${region.padEnd(20)} ${n}`);
const usadas = [...apariciones.values()];
console.log(`\nComunas usadas: ${apariciones.size} de 343 · máximo de apariciones de una comuna: ${Math.max(...usadas)}`);
