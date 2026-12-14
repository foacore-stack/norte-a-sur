/**
 * Fechas del juego en la hora de Chile continental: el puzzle cambia a medianoche de Santiago
 * para todos, estén donde estén. Las fechas viajan como texto "AAAA-MM-DD".
 *
 * Ojo con el cambio de horario: en Chile ocurre justo a medianoche (de 24:00 se pasa a 01:00 en
 * septiembre y a 23:00 en abril), así que un día puede durar 23 o 25 horas y en septiembre la
 * hora 00:00 no existe. Por eso el inicio del día se busca, no se calcula sumando horas.
 */

export const ZONA_HORARIA = 'America/Santiago';

const HORA_MS = 3_600_000;
const DIA_MS = 24 * HORA_MS;
const PATRON = /^(\d{4})-(\d{2})-(\d{2})$/;

const formatos = new Map<string, Intl.DateTimeFormat>();
function formato(zona: string): Intl.DateTimeFormat {
  let f = formatos.get(zona);
  if (!f) {
    f = new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit' });
    formatos.set(zona, f);
  }
  return f;
}

export function validarFecha(fecha: string): [number, number, number] {
  const m = PATRON.exec(fecha);
  if (!m) throw new Error(`Fecha inválida: "${fecha}" (se espera AAAA-MM-DD)`);
  const [anio, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const t = new Date(Date.UTC(anio, mes - 1, dia));
  if (t.getUTCFullYear() !== anio || t.getUTCMonth() !== mes - 1 || t.getUTCDate() !== dia) {
    throw new Error(`Fecha inválida: "${fecha}"`);
  }
  return [anio, mes, dia];
}

const enUtc = (fecha: string) => {
  const [a, m, d] = validarFecha(fecha);
  return Date.UTC(a, m - 1, d);
};

/** Fecha de calendario en la zona, para un instante (ms desde 1970). */
export function fechaEnZona(instante: number = Date.now(), zona = ZONA_HORARIA): string {
  const partes = formato(zona).formatToParts(new Date(instante));
  const valor = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? '';
  return `${valor('year')}-${valor('month')}-${valor('day')}`;
}

/** Días de calendario entre dos fechas (no depende de husos ni cambios de horario). */
export function diasEntre(desde: string, hasta: string): number {
  return Math.round((enUtc(hasta) - enUtc(desde)) / DIA_MS);
}

export function sumarDias(fecha: string, dias: number): string {
  return new Date(enUtc(fecha) + dias * DIA_MS).toISOString().slice(0, 10);
}

/** Primer instante (ms) en que ya es `fecha` en la zona. Bisección al milisegundo. */
export function inicioDelDia(fecha: string, zona = ZONA_HORARIA): number {
  const base = enUtc(fecha);
  // Ninguna zona horaria se aleja más de 14 h de UTC: a base-15h aún es el día anterior y a base+15h ya es `fecha` o después.
  let antes = base - 15 * HORA_MS;
  let despues = base + 15 * HORA_MS;
  while (despues - antes > 1) {
    const medio = Math.floor((antes + despues) / 2);
    if (fechaEnZona(medio, zona) >= fecha) despues = medio;
    else antes = medio;
  }
  return despues;
}

/** Instante en que empieza el próximo puzzle (la próxima medianoche de la zona). */
export function proximoCambio(ahora: number = Date.now(), zona = ZONA_HORARIA): number {
  return inicioDelDia(sumarDias(fechaEnZona(ahora, zona), 1), zona);
}

/** El día de lanzamiento es el puzzle #1. Antes del lanzamiento da 0 o negativo. */
export function numeroDePuzzle(fecha: string, lanzamiento: string): number {
  return diasEntre(lanzamiento, fecha) + 1;
}

export function fechaDePuzzle(numero: number, lanzamiento: string): string {
  return sumarDias(lanzamiento, numero - 1);
}
