import { describe, expect, it } from 'vitest';
import { textoCompartir } from '../src/core/compartir';
import { fechaDePuzzle } from '../src/core/fecha';
import { crearRng, semillaDelPuzzle } from '../src/core/rng';
import { verificarConfig, verificarJuego } from '../src/core/verificacion';
import { juego } from '../src/juego';
import { comuna } from '../src/juego/datos';
import {
  CANTIDAD,
  comprobar,
  DIFICULTADES,
  diaDelPuzzle,
  distanciaKm,
  estados,
  fijas,
  INTENTOS,
  marcas,
  mover,
  ordenCorrecto,
  pistas,
  REGIONES_DESAFIO,
  UMBRAL,
  yaProbado,
  type Estado,
  type Puzzle,
} from '../src/juego/logica';

const EMOJIS = { correcto: '🟩', presente: '🟨', ausente: '🟥' };
const { lanzamiento } = juego.config;

// Arica, Iquique, Antofagasta, Copiapó, La Serena, Valparaíso: de norte a sur.
const [A, B, C, D, E, F] = ['15101', '1101', '2101', '3101', '4101', '5101'] as [string, string, string, string, string, string];
const puzzle: Puzzle = { dia: 1, region: null, comunas: [C, B, F, D, E, A] };
const con = (orden: string[], ...intentos: string[][]): Estado => ({ orden, intentos });

const delDia = (numero: number) =>
  juego.generatePuzzle(crearRng(semillaDelPuzzle(juego.config.id, fechaDePuzzle(numero, lanzamiento))), numero);

describe('generatePuzzle', () => {
  it('el #1 (lanzamiento) es lunes y el día cambia con el número', () => {
    expect(diaDelPuzzle(1)).toBe(1);
    expect([2, 3, 4, 5, 6, 7].map(diaDelPuzzle)).toEqual([2, 3, 4, 5, 6, 0]);
  });

  it('dos años de puzzles cumplen la dificultad de su día', () => {
    for (let n = 1; n <= 730; n++) {
      const p = delDia(n);
      const d = DIFICULTADES[p.dia]!;
      expect(p.dia).toBe(diaDelPuzzle(n));
      expect(new Set(p.comunas).size).toBe(CANTIDAD);
      const lats = ordenCorrecto(p).map((c) => comuna(c).lat);
      for (let i = 1; i < lats.length; i++) {
        const separacion = lats[i - 1]! - lats[i]!;
        expect(separacion).toBeGreaterThanOrEqual(Math.max(d.separacion, UMBRAL));
      }
      if (d.rango !== undefined) expect(lats[0]! - lats.at(-1)!).toBeLessThanOrEqual(d.rango);
      if (d.regional) {
        expect(p.region).not.toBeNull();
        expect(p.comunas.every((c) => comuna(c).region === p.region)).toBe(true);
      } else {
        expect(p.region).toBeNull();
      }
      const iniciales = marcas(p, p.comunas).filter(Boolean).length;
      expect(iniciales).toBeLessThanOrEqual(1);
    }
  });

  it('es determinista', () => {
    expect(delDia(40)).toEqual(delDia(40));
  });

  it('práctica (número 0): elige un día al azar y funciona', () => {
    const dias = new Set(Array.from({ length: 40 }, (_, i) => juego.generatePuzzle(crearRng(`p${i}`), 0).dia));
    expect(dias.size).toBeGreaterThan(4);
  });

  it('el desafío regional usa solo regiones con 6 comunas separadas', () => {
    expect(REGIONES_DESAFIO).not.toContain('Arica y Parinacota');
    expect(REGIONES_DESAFIO).toContain('Metropolitana');
    expect(REGIONES_DESAFIO.length).toBeGreaterThanOrEqual(12);
  });
});

describe('jugar', () => {
  it('marcas y tarjetas fijas', () => {
    const e = comprobar(puzzle, con([C, B, F, D, E, A]));
    expect(marcas(puzzle, e.intentos[0]!)).toEqual([false, true, false, true, true, false]);
    expect([...fijas(puzzle, e)].sort()).toEqual([1, 3, 4]);
  });

  it('estados: amarillo solo si está a un lugar de su posición', () => {
    expect(estados(puzzle, [B, A, C, F, D, E])).toEqual(['presente', 'presente', 'correcto', 'ausente', 'presente', 'presente']);
    expect(estados(puzzle, [A, B, C, D, E, F])).toEqual(Array(CANTIDAD).fill('correcto'));
  });

  it('una amarilla no queda fija', () => {
    const e = comprobar(puzzle, con([B, A, C, F, D, E]));
    expect([...fijas(puzzle, e)]).toEqual([2]);
  });

  it('pistas: la región se abre antes que la provincia; en el desafío regional ya se conoce', () => {
    expect(pistas(puzzle).map((x) => x.nombre)).toEqual(['región', 'provincia']);
    expect(pistas({ ...puzzle, dia: 6, region: 'Maule' }).map((x) => x.nombre)).toEqual(['provincia']);
    expect(pistas(puzzle).every((x) => x.tras < INTENTOS)).toBe(true);
  });

  it('una partida perdida con los 4 intentos de antes puede seguir', () => {
    const malo = [C, B, F, D, E, A];
    const vieja = con(malo, malo, malo, malo, malo);
    expect(juego.esEstado(vieja)).toBe(true);
    expect(juego.resultado(puzzle, vieja).terminado).toBe(false);
  });

  it('mover salta las fijas y no las mueve', () => {
    const e = comprobar(puzzle, con([C, B, F, D, E, A]));
    // Libres: posiciones 0, 2 y 5 (C, F, A). Llevar A (5) al primer lugar.
    expect(mover(puzzle, e, 5, 0)).toEqual([A, B, C, D, E, F]);
    expect(mover(puzzle, e, 0, 2)).toEqual([F, B, C, D, E, A]);
    expect(mover(puzzle, e, 1, 0)).toEqual(e.orden); // fija: no se mueve
    expect(mover(puzzle, e, 0, 3)).toEqual(e.orden); // destino fijo: no cambia
    const sinIntentos = con([C, B, F, D, E, A]);
    expect(mover(puzzle, sinIntentos, 0, 5)).toEqual([B, F, D, E, A, C]);
  });

  it('comprobar agrega el intento; no repite el mismo orden ni sigue tras terminar', () => {
    const e1 = comprobar(puzzle, con([C, B, F, D, E, A]));
    expect(e1.intentos).toHaveLength(1);
    expect(yaProbado(e1)).toBe(true);
    expect(comprobar(puzzle, e1)).toBe(e1);
    const ganada = comprobar(puzzle, con([A, B, C, D, E, F]));
    const movidaTrasGanar = { ...ganada, orden: [B, A, C, D, E, F] };
    expect(comprobar(puzzle, movidaTrasGanar)).toBe(movidaTrasGanar);
  });

  it('resultado: 3/6 al ganar en el tercero y X/6 al perder', () => {
    const malo = [C, B, F, D, E, A];
    expect(juego.resultado(puzzle, con(malo))).toEqual({ terminado: false, gano: false, marcador: '' });
    const ganada = con([A, B, C, D, E, F], malo, [A, B, F, D, E, C], [A, B, C, D, E, F]);
    expect(juego.resultado(puzzle, ganada)).toEqual({ terminado: true, gano: true, marcador: '3/6' });
    const perdida = con(malo, ...Array.from({ length: 6 }, () => malo));
    expect(juego.resultado(puzzle, perdida)).toEqual({ terminado: true, gano: false, marcador: 'X/6' });
  });

  it('compartir: filas = posiciones de norte a sur, columnas = intentos', () => {
    const e = con([A, B, C, D, E, F], [B, F, D, C, E, A], [A, C, B, D, E, F], [A, B, C, D, E, F]);
    const r = juego.resultado(puzzle, e);
    const texto = textoCompartir({ nombre: 'Norte a Sur', numero: 12, marcador: r.marcador, emojis: juego.emojis(puzzle, e, EMOJIS) });
    expect(texto).toBe(['Norte a Sur #12 · 3/6', '⬆️ Norte', '🟨🟩🟩', '🟥🟨🟩', '🟨🟨🟩', '🟨🟩🟩', '🟩🟩🟩', '🟥🟩🟩', '⬇️ Sur'].join('\n'));
  });

  it('esEstado valida lo guardado', () => {
    expect(juego.esEstado(con([A, B, C, D, E, F]))).toBe(true);
    expect(juego.esEstado(con([A, B, C, D, E, F], [F, E, D, C, B, A]))).toBe(true);
    expect(juego.esEstado(null)).toBe(false);
    expect(juego.esEstado(con([A, B, C, D, E]))).toBe(false);
    expect(juego.esEstado(con([A, A, C, D, E, F]))).toBe(false);
    expect(juego.esEstado(con([A, B, C, D, E, F], [A, B, C, D, E, '999']))).toBe(false);
    const demasiados = con([A, B, C, D, E, F], ...Array.from({ length: INTENTOS + 1 }, () => [A, B, C, D, E, F]));
    expect(juego.esEstado(demasiados)).toBe(false);
  });

  it('la solución va de norte a sur', () => {
    expect(juego.solucion(puzzle)).toBe('Arica → Iquique → Antofagasta → Copiapó → La Serena → Valparaíso');
  });
});

describe('distanciaKm', () => {
  it('un grado de latitud ≈ 111 km', () => {
    expect(distanciaKm({ lat: 0, lon: 0 }, { lat: 1, lon: 0 })).toBeCloseTo(111.19, 1);
  });

  it('Santiago–Valparaíso ≈ 100 km', () => {
    expect(distanciaKm(comuna('13101'), comuna('5101'))).toBeGreaterThan(90);
    expect(distanciaKm(comuna('13101'), comuna('5101'))).toBeLessThan(115);
  });
});

describe('verificación del juego', () => {
  it('config válida', () => {
    expect(verificarConfig(juego.config)).toEqual([]);
  });

  it('un año sin errores', () => {
    const r = verificarJuego(juego, lanzamiento, 365);
    expect(r.errores).toEqual([]);
    expect(r.distintos).toBe(365);
  });
});
