import { describe, expect, it } from 'vitest';
import { COLORES_DALTONICO, contraste } from '../src/core/color';
import type { ConfigJuego, JuegoDiario } from '../src/core/tipos';
import { verificarConfig, verificarJuego } from '../src/core/verificacion';

const config = (cambios: Partial<ConfigJuego> = {}): ConfigJuego => ({
  id: 'prueba',
  nombre: 'Prueba',
  descripcion: 'Un juego de prueba',
  lanzamiento: '2026-12-01',
  colores: { acento: '#2346a8', correcto: '#2f7d32', presente: '#9a6a00', ausente: '#5f6368' },
  emojis: { correcto: '🟩', presente: '🟨', ausente: '⬛' },
  tutorial: { parrafos: ['Adivina.'] },
  ...cambios,
});

describe('verificarConfig', () => {
  it('una configuración correcta no tiene errores', () => {
    expect(verificarConfig(config())).toEqual([]);
  });

  it('el color "presente" es opcional', () => {
    expect(verificarConfig(config({ colores: { acento: '#2346a8', correcto: '#2f7d32', ausente: '#5f6368' } }))).toEqual([]);
    expect(verificarConfig(config({ colores: { acento: '#2346a8', correcto: '#2f7d32', presente: undefined, ausente: '#5f6368' } }))).toEqual([]);
  });

  it.each<[string, Partial<ConfigJuego>, RegExp]>([
    ['id con mayúsculas', { id: 'Mi Juego' }, /id/],
    ['sin nombre', { nombre: ' ' }, /nombre/],
    ['fecha inválida', { lanzamiento: '2026-02-30' }, /lanzamiento/],
    ['color mal escrito', { colores: { acento: 'azul', correcto: '#2f7d32', presente: '#9a6a00', ausente: '#5f6368' } }, /acento/],
    ['color con poco contraste', { colores: { acento: '#2346a8', correcto: '#8fd694', presente: '#9a6a00', ausente: '#5f6368' } }, /correcto.*contraste/],
    ['emoji vacío', { emojis: { correcto: '', presente: '🟨', ausente: '⬛' } }, /emoji/],
    ['tutorial vacío', { tutorial: { parrafos: [] } }, /tutorial/],
  ])('detecta %s', (_caso, cambios, error) => {
    expect(verificarConfig(config(cambios)).join(' ')).toMatch(error);
  });

  it('los colores del modo daltónico tienen buen contraste con texto blanco', () => {
    expect(contraste(COLORES_DALTONICO.correcto, '#ffffff')).toBeGreaterThanOrEqual(4.5);
    expect(contraste(COLORES_DALTONICO.presente, '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });
});

describe('verificarJuego', () => {
  const base: JuegoDiario<{ n: number }, { listo: boolean }> = {
    config: config(),
    generatePuzzle: (rng) => ({ n: Math.floor(rng() * 1000) }),
    estadoInicial: () => ({ listo: false }),
    esEstado: (v): v is { listo: boolean } => typeof v === 'object' && v !== null && typeof (v as { listo?: unknown }).listo === 'boolean',
    resultado: (_p, e) => ({ terminado: e.listo, gano: e.listo, marcador: '' }),
    emojis: () => '',
    solucion: (p) => String(p.n),
    pantalla: () => undefined,
  };

  it('un juego correcto pasa', () => {
    expect(verificarJuego(base, '2026-12-01', 30).errores).toEqual([]);
  });

  it('detecta un puzzle que no es determinista', () => {
    let llamada = 0;
    const r = verificarJuego({ ...base, generatePuzzle: () => ({ n: llamada++ }) }, '2026-12-01', 3);
    expect(r.errores.join(' ')).toMatch(/misma semilla/);
  });

  it('detecta un estado inicial que no pasa esEstado o que ya está terminado', () => {
    expect(verificarJuego({ ...base, esEstado: (v): v is { listo: boolean } => v === 1 }, '2026-12-01', 1).errores.join(' ')).toMatch(/esEstado/);
    expect(verificarJuego({ ...base, estadoInicial: () => ({ listo: true }) }, '2026-12-01', 1).errores.join(' ')).toMatch(/terminad/);
  });

  it('detecta un generador que falla o una solución vacía', () => {
    const falla = { ...base, generatePuzzle: () => { throw new Error('boom'); } };
    expect(verificarJuego(falla, '2026-12-01', 1).errores.join(' ')).toMatch(/boom/);
    expect(verificarJuego({ ...base, solucion: () => '' }, '2026-12-01', 1).errores.join(' ')).toMatch(/solución/);
  });

  it('cuenta puzzles distintos', () => {
    expect(verificarJuego({ ...base, generatePuzzle: () => ({ n: 1 }) }, '2026-12-01', 10).distintos).toBe(1);
  });
});
