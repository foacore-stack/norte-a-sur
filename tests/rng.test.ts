import { describe, expect, it } from 'vitest';
import { barajar, crearRng, enteroEntre, semillaDelPuzzle, semillaDePractica } from '../src/core/rng';

describe('rng', () => {
  it('misma semilla, misma secuencia; otra semilla, otra secuencia', () => {
    const a = crearRng('codigo|2026-12-14');
    const b = crearRng('codigo|2026-12-14');
    const c = crearRng('codigo|2026-12-15');
    const serie = (r: () => number) => Array.from({ length: 5 }, r);
    const sa = serie(a);
    expect(sa).toEqual(serie(b));
    expect(sa).not.toEqual(serie(c));
    for (const x of sa) expect(x >= 0 && x < 1).toBe(true);
  });

  it('la semilla depende del juego y de la fecha, y la práctica no choca con un día', () => {
    expect(semillaDelPuzzle('codigo', '2026-12-14')).not.toBe(semillaDelPuzzle('otro', '2026-12-14'));
    expect(semillaDePractica('codigo', '2026-12-14')).not.toBe(semillaDelPuzzle('codigo', '2026-12-14'));
  });

  it('enteroEntre respeta los límites y rechaza rangos inválidos', () => {
    const rng = crearRng('x');
    const vistos = new Set(Array.from({ length: 500 }, () => enteroEntre(rng, 0, 9)));
    expect([...vistos].sort()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(() => enteroEntre(rng, 5, 1)).toThrow(RangeError);
    expect(() => enteroEntre(rng, 0.5, 1)).toThrow(RangeError);
  });

  it('barajar es determinista, conserva los elementos y no toca el original', () => {
    const original = [1, 2, 3, 4, 5, 6];
    const a = barajar(crearRng('s'), original);
    expect(a).toEqual(barajar(crearRng('s'), original));
    expect([...a].sort()).toEqual(original);
    expect(original).toEqual([1, 2, 3, 4, 5, 6]);
  });
});
