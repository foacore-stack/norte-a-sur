import { describe, expect, it } from 'vitest';
import { nombrePropio } from '../scripts/construir-comunas';
import datos from '../src/juego/comunas.json';

/**
 * Comunas por región según la División Político-Administrativa vigente (346 en total, 16 regiones;
 * DTO 1115 de 2018, que creó Ñuble). El juego excluye Isla de Pascua y Juan Fernández (Valparaíso)
 * y Antártica (Magallanes).
 */
const OFICIALES: Record<string, number> = {
  'Arica y Parinacota': 4,
  Tarapacá: 7,
  Antofagasta: 9,
  Atacama: 9,
  Coquimbo: 15,
  Valparaíso: 38,
  Metropolitana: 52,
  "O'Higgins": 33,
  Maule: 30,
  Ñuble: 21,
  Biobío: 33,
  'La Araucanía': 32,
  'Los Ríos': 12,
  'Los Lagos': 30,
  Aysén: 10,
  Magallanes: 11,
};
const EXCLUIDAS_POR_REGION: Record<string, number> = { Valparaíso: 2, Magallanes: 1 };

describe('comunas.json', () => {
  const { comunas } = datos;

  it('el total oficial es 346', () => {
    expect(Object.values(OFICIALES).reduce((a, b) => a + b, 0)).toBe(346);
  });

  it('están todas: 346 menos las 3 excluidas, con el número oficial por región', () => {
    expect(comunas).toHaveLength(343);
    const porRegion: Record<string, number> = {};
    for (const c of comunas) porRegion[c.region] = (porRegion[c.region] ?? 0) + 1;
    for (const [region, total] of Object.entries(OFICIALES)) {
      expect(porRegion[region], region).toBe(total - (EXCLUIDAS_POR_REGION[region] ?? 0));
    }
    expect(Object.keys(porRegion).sort()).toEqual(Object.keys(OFICIALES).sort());
  });

  it('sin repetidas y sin las excluidas', () => {
    expect(new Set(comunas.map((c) => c.codigo)).size).toBe(comunas.length);
    expect(new Set(comunas.map((c) => c.nombre)).size).toBe(comunas.length);
    for (const excluida of ['5201', '5104', '12202']) expect(comunas.some((c) => c.codigo === excluida)).toBe(false);
    for (const nombre of ['Isla de Pascua', 'Juan Fernández', 'Antártica']) expect(comunas.some((c) => c.nombre === nombre)).toBe(false);
  });

  it('coordenadas dentro de Chile continental e insular cercano', () => {
    for (const c of comunas) {
      expect(c.lat, c.nombre).toBeGreaterThan(-56);
      expect(c.lat, c.nombre).toBeLessThan(-17.4);
      expect(c.lon, c.nombre).toBeGreaterThan(-76);
      expect(c.lon, c.nombre).toBeLessThan(-66);
    }
  });

  it('algunas cabeceras conocidas', () => {
    const buscar = (nombre: string) => comunas.find((c) => c.nombre === nombre);
    expect(buscar('Arica')).toMatchObject({ region: 'Arica y Parinacota', cabecera: 'Arica' });
    expect(buscar('General Lagos')?.cabecera).toBe('Visviri');
    expect(buscar('Natales')?.cabecera).toBe('Puerto Natales');
    expect(buscar('Cabo de Hornos')?.cabecera).toBe('Puerto Williams');
    expect(buscar('Santiago')?.lat).toBeCloseTo(-33.45, 1);
    expect(buscar('Punta Arenas')?.lat).toBeCloseTo(-53.15, 1);
  });

  it('datos de las pistas: completos y coherentes con el Censo 2017', () => {
    for (const c of comunas) {
      expect(c.provincia, c.nombre).not.toBe('');
      expect(c.poblacion, c.nombre).toBeGreaterThan(0);
      expect(c.superficie, c.nombre).toBeGreaterThan(0);
    }
    expect(new Set(comunas.map((c) => c.provincia)).size).toBe(55); // 56 menos la provincia de Isla de Pascua
    // El Censo 2017 contó 17.574.003 personas en todo el país.
    const total = comunas.reduce((suma, c) => suma + c.poblacion, 0);
    expect(total).toBeGreaterThan(17_550_000);
    expect(total).toBeLessThan(17_574_003);
  });

  it('cita la fuente', () => {
    expect(datos.fuente).toMatch(/INE/);
  });
});

describe('nombrePropio', () => {
  it.each([
    ['SAN PEDRO DE LA PAZ', 'San Pedro de la Paz'],
    ["O'HIGGINS", "O'Higgins"],
    ['PADRE LAS CASAS', 'Padre Las Casas'],
    ['LOS ÁNGELES', 'Los Ángeles'],
    ['ALTO DEL CARMEN', 'Alto del Carmen'],
    ['ÑIQUÉN', 'Ñiquén'],
  ])('%s → %s', (entrada, salida) => {
    expect(nombrePropio(entrada)).toBe(salida);
  });
});
