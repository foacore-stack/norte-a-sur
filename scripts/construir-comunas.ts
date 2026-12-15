/**
 * Genera src/juego/comunas.json con la ubicación de la cabecera de cada comuna, a partir de los
 * datos públicos del INE (Censo 2017, servicio ArcGIS "SIG Corporativo INE").
 *
 * Uso: npm run comunas   (solo hace falta volver a correrlo si cambian los datos o las reglas)
 *
 * Cómo se elige el punto de cada comuna:
 *  1. La ciudad o pueblo que el INE marca como capital comunal, provincial o regional.
 *  2. Si el INE no la marca, la entidad poblada del Censo con el nombre de la cabecera (tabla CABECERAS).
 *  3. Si el INE no tiene la cabecera, el centro del polígono comunal del INE (tabla SIN_CABECERA).
 */

import { writeFileSync } from 'node:fs';

const SERVICIO = 'https://services5.arcgis.com/hUyD8u3TeZLKPe4T/arcgis/rest/services';

/** Fuera del juego: Isla de Pascua, Juan Fernández y Antártica (esta última no está en la capa del INE). */
export const EXCLUIDAS = new Set(['5201', '5104', '12202']);

type Capa = 'Ciudades_2017' | 'Pueblos_2017' | 'Aldeas_2017' | 'Caserios_2017';

/** Comunas cuya cabecera el INE no marca como capital: se busca la entidad por nombre en esa comuna. */
const CABECERAS: Record<string, [Capa, string]> = {
  '1402': ['Aldeas_2017', 'CAMIÑA'],
  '1403': ['Caserios_2017', 'COLCHANE'],
  '2103': ['Aldeas_2017', 'SIERRA GORDA'],
  '3302': ['Aldeas_2017', 'ALTO DEL CARMEN'],
  '4105': ['Aldeas_2017', 'PAIHUANO'],
  '6110': ['Ciudades_2017', 'SAN FRANCISCO DE MOSTAZAL'],
  '6202': ['Pueblos_2017', 'LA ESTRELLA'],
  '6205': ['Aldeas_2017', 'NAVIDAD'],
  '6309': ['Aldeas_2017', 'PUMANQUE'],
  '7103': ['Pueblos_2017', 'CUREPTO'],
  '7203': ['Pueblos_2017', 'CURANIPE'],
  '7306': ['Ciudades_2017', 'ROMERAL'],
  '7309': ['Aldeas_2017', 'VICHUQUÉN'],
  '7402': ['Ciudades_2017', 'COLBÚN'],
  '7405': ['Ciudades_2017', 'RETIRO'],
  '7406': ['Ciudades_2017', 'SAN JAVIER'],
  '7407': ['Ciudades_2017', 'VILLA ALEGRE'],
  '7408': ['Pueblos_2017', 'YERBAS BUENAS'],
  '8314': ['Aldeas_2017', 'RALCO'],
  '10103': ['Aldeas_2017', 'COCHAMÓ'],
  '10206': ['Aldeas_2017', 'PUQUELDÓN'],
  '10306': ['Aldeas_2017', 'PUAUCHO'],
  '11102': ['Caserios_2017', 'LAGO VERDE'],
  '11302': ['Aldeas_2017', "VILLA O'HIGGINS"],
  '11303': ['Aldeas_2017', 'CALETA TORTEL'],
  '11402': ['Aldeas_2017', 'PUERTO IBÁÑEZ'],
  '12102': ['Caserios_2017', 'VILLA TEHUELCHES'],
  '12104': ['Caserios_2017', 'VILLA PUNTA DELGADA'],
  '12302': ['Aldeas_2017', 'CERRO SOMBRERO'],
  '12303': ['Caserios_2017', 'CAMERON'],
  '12402': ['Caserios_2017', 'CERRO CASTILLO'],
  '13505': ['Aldeas_2017', 'SAN PEDRO'],
  '15102': ['Caserios_2017', 'CUYA'],
  '15202': ['Caserios_2017', 'VISVIRI'],
};

/** Comunas cuya cabecera no aparece en las capas del INE: se usa el centro del polígono comunal. */
const SIN_CABECERA = new Set(['2202', '4305', '12103', '13403']); // Ollagüe, Río Hurtado, Río Verde, Calera de Tango

export const REGIONES: Record<string, string> = {
  '15': 'Arica y Parinacota',
  '1': 'Tarapacá',
  '2': 'Antofagasta',
  '3': 'Atacama',
  '4': 'Coquimbo',
  '5': 'Valparaíso',
  '13': 'Metropolitana',
  '6': "O'Higgins",
  '7': 'Maule',
  '16': 'Ñuble',
  '8': 'Biobío',
  '9': 'La Araucanía',
  '14': 'Los Ríos',
  '10': 'Los Lagos',
  '11': 'Aysén',
  '12': 'Magallanes',
};

const MINUSCULAS = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y']);
/** Nombres que no siguen la regla general de mayúsculas. */
const NOMBRES_EXCEPCIONALES: Record<string, string> = { 'PADRE LAS CASAS': 'Padre Las Casas' };

/** "SAN PEDRO DE LA PAZ" → "San Pedro de la Paz"; "O'HIGGINS" → "O'Higgins". */
export function nombrePropio(texto: string): string {
  const limpio = texto.trim().replace(/\s+/g, ' ');
  const excepcion = NOMBRES_EXCEPCIONALES[limpio.toUpperCase()];
  if (excepcion) return excepcion;
  return limpio
    .toLowerCase()
    .split(' ')
    .map((palabra, i) =>
      i > 0 && MINUSCULAS.has(palabra)
        ? palabra
        : palabra.replace(/(^|[-'])(\p{L})/gu, (_m, previo: string, letra: string) => previo + letra.toUpperCase()),
    )
    .join(' ');
}

interface Registro {
  attributes: Record<string, string | number | null>;
  centroid?: { x: number; y: number };
}

async function consultar(capa: string, where: string, campos: string): Promise<Registro[]> {
  const parametros = new URLSearchParams({
    where,
    outFields: campos,
    returnGeometry: 'false',
    returnCentroid: 'true',
    outSR: '4326',
    resultRecordCount: '2000',
    f: 'json',
  });
  const url = `${SERVICIO}/${capa}/FeatureServer/0/query?${parametros}`;
  for (let intento = 1; ; intento++) {
    try {
      const respuesta = await fetch(url);
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
      const json = (await respuesta.json()) as { features?: Registro[]; error?: { message: string } };
      if (json.error) throw new Error(json.error.message);
      return json.features ?? [];
    } catch (error) {
      if (intento >= 3) throw new Error(`${capa} (${where}): ${error instanceof Error ? error.message : error}`);
    }
  }
}

const redondear = (n: number) => Math.round(n * 10_000) / 10_000;
const codigo = (v: unknown) => String(Number(v));

function punto(r: Registro, que: string): { lat: number; lon: number } {
  if (!r.centroid) throw new Error(`Sin coordenadas: ${que}`);
  return { lat: redondear(r.centroid.y), lon: redondear(r.centroid.x) };
}

async function principal(): Promise<void> {
  const comunas = await consultar('Comuna_Densid_Superficie', '1=1', 'COMUNA,NOM_COMUNA,REGION,NOM_PROVIN,T_POB,SUPERFICIE__KM2_');
  console.log(`Comunas en la capa del INE: ${comunas.length}`);

  const capitales = new Map<string, Registro>();
  for (const capa of ['Ciudades_2017', 'Pueblos_2017'] as const) {
    for (const r of await consultar(capa, "TIPO LIKE 'CAPITAL%'", 'COMUNA,URBANO,TIPO,TOT_PERSON')) {
      const cod = codigo(r.attributes['COMUNA']);
      if (capitales.has(cod)) throw new Error(`Dos capitales para la comuna ${cod}`);
      capitales.set(cod, r);
    }
  }

  const salida = [];
  const origenes = { capital: 0, entidad: 0, centroide: 0 };
  for (const c of comunas) {
    const cod = codigo(c.attributes['COMUNA']);
    if (EXCLUIDAS.has(cod)) continue;
    const region = REGIONES[codigo(c.attributes['REGION'])];
    if (!region) throw new Error(`Región desconocida en la comuna ${cod}`);
    const nombre = nombrePropio(String(c.attributes['NOM_COMUNA']));

    let cabecera: string;
    let ubicacion: { lat: number; lon: number };
    let origen: keyof typeof origenes;
    const capital = capitales.get(cod);
    const manual = CABECERAS[cod];
    if (capital && !manual && !SIN_CABECERA.has(cod)) {
      cabecera = nombrePropio(String(capital.attributes['URBANO']));
      ubicacion = punto(capital, nombre);
      origen = 'capital';
    } else if (manual && !capital) {
      const [capa, nombreEntidad] = manual;
      const campo = capa === 'Ciudades_2017' || capa === 'Pueblos_2017' ? 'URBANO' : 'NOM_ENT';
      const hallados = await consultar(capa, `COMUNA='${cod}' AND ${campo}='${nombreEntidad.replace(/'/g, "''")}'`, `${campo},TOT_PERSON`);
      const elegido = hallados.sort((a, b) => Number(b.attributes['TOT_PERSON']) - Number(a.attributes['TOT_PERSON']))[0];
      if (!elegido) throw new Error(`No se encontró ${nombreEntidad} en ${capa} (comuna ${cod} ${nombre})`);
      cabecera = nombrePropio(nombreEntidad);
      ubicacion = punto(elegido, nombre);
      origen = 'entidad';
    } else if (SIN_CABECERA.has(cod) && !capital) {
      cabecera = '';
      ubicacion = punto(c, nombre);
      origen = 'centroide';
    } else {
      throw new Error(`Comuna ${cod} ${nombre}: revisa CABECERAS / SIN_CABECERA (capital del INE: ${capital ? 'sí' : 'no'})`);
    }
    origenes[origen]++;
    // Datos para las pistas del juego.
    const provincia = nombrePropio(String(c.attributes['NOM_PROVIN'] ?? ''));
    const poblacion = Number(c.attributes['T_POB']);
    const superficie = Math.round(Number(c.attributes['SUPERFICIE__KM2_']));
    if (!provincia || !(poblacion > 0) || !(superficie > 0)) throw new Error(`Faltan datos para las pistas: ${cod} ${nombre}`);
    salida.push({ codigo: cod, nombre, region, ...ubicacion, cabecera, origen, provincia, poblacion, superficie });
  }

  salida.sort((a, b) => b.lat - a.lat);
  const datos = {
    fuente:
      'INE, Censo 2017: capas Comunas, Ciudades, Pueblos, Aldeas y Caseríos (SIG Corporativo INE, services5.arcgis.com/hUyD8u3TeZLKPe4T)',
    obtenido: new Date().toISOString().slice(0, 10),
    excluidas: [...EXCLUIDAS],
    comunas: salida,
  };
  writeFileSync(new URL('../src/juego/comunas.json', import.meta.url), `${JSON.stringify(datos, null, 1)}\n`);
  console.log(`Escritas ${salida.length} comunas (capital INE: ${origenes.capital}, entidad por nombre: ${origenes.entidad}, centro del polígono: ${origenes.centroide})`);
}

if (process.argv[1]?.endsWith('construir-comunas.ts')) {
  principal().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
