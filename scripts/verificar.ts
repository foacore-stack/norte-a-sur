/**
 * Revisa el juego antes de publicar: configuración y un año de puzzles desde hoy.
 * Uso: npm run verificar  (también corre en GitHub Actions antes de compilar).
 */

import { fechaEnZona, numeroDePuzzle, sumarDias } from '../src/core/fecha';
import { verificarConfig, verificarJuego } from '../src/core/verificacion';
import { juego } from '../src/juego';

const DIAS = 365;
const { config } = juego;
const hoy = fechaEnZona();
const desde = hoy > config.lanzamiento ? hoy : config.lanzamiento;

const errores = [...verificarConfig(config)];
const r = verificarJuego(juego, desde, DIAS);
errores.push(...r.errores);

console.log(`${config.nombre} (${config.id}) · lanzamiento ${config.lanzamiento}`);
console.log(`Hoy (${hoy}) es el puzzle #${numeroDePuzzle(hoy, config.lanzamiento)}`);
console.log(`Revisados ${DIAS} días desde ${desde} hasta ${sumarDias(desde, DIAS - 1)}: ${r.distintos} puzzles distintos`);

if (r.distintos < DIAS * 0.9) {
  console.warn(`Aviso: solo ${r.distintos} de ${DIAS} puzzles son distintos; revisa si el generador tiene poca variedad.`);
}

if (errores.length > 0) {
  console.error(`\n${errores.length} error(es):`);
  for (const e of errores.slice(0, 50)) console.error(`  - ${e}`);
  process.exit(1);
}
console.log('Sin errores.');
