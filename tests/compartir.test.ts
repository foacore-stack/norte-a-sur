import { describe, expect, it } from 'vitest';
import { formatearCuenta, textoCompartir } from '../src/core/compartir';
import { debeCargarAnalitica, detectarDev, esHostLocal } from '../src/core/dev';

describe('textoCompartir', () => {
  it('nombre, número, marcador, emojis y enlace', () => {
    expect(
      textoCompartir({ nombre: 'Código', numero: 14, marcador: '3/6', emojis: '🟨⬛⬛⬛\n🟩🟩🟩🟩', url: 'https://x.cl/' }),
    ).toBe('Código #14 · 3/6\n🟨⬛⬛⬛\n🟩🟩🟩🟩\n\nhttps://x.cl/');
  });

  it('sin enlace y sin número (práctica)', () => {
    expect(textoCompartir({ nombre: 'Código', numero: null, marcador: 'X/6', emojis: '⬛' })).toBe('Código (práctica) · X/6\n⬛');
  });
});

describe('formatearCuenta', () => {
  it.each([
    [0, '00:00:00'],
    [-5000, '00:00:00'],
    [999, '00:00:01'],
    [61_000, '00:01:01'],
    [3_600_000 * 23 + 59 * 60_000 + 59_000, '23:59:59'],
    [3_600_000 * 25, '25:00:00'],
  ])('%d ms → %s', (ms, texto) => {
    expect(formatearCuenta(ms)).toBe(texto);
  });
});

describe('modo DEV', () => {
  const url = (u: string) => new URL(u);

  it('se activa en localhost y con ?dev=1', () => {
    expect(detectarDev(url('http://localhost:5173/'))).toBe(true);
    expect(detectarDev(url('http://127.0.0.1:4173/'))).toBe(true);
    expect(detectarDev(url('http://[::1]:5173/'))).toBe(true);
    expect(detectarDev(url('http://juego.localhost/'))).toBe(true);
    expect(detectarDev(url('https://usuario.github.io/juego/?dev=1'))).toBe(true);
  });

  it('no se activa en el sitio publicado, y ?dev=0 lo apaga incluso en localhost', () => {
    expect(detectarDev(url('https://usuario.github.io/juego/'))).toBe(false);
    expect(detectarDev(url('https://usuario.github.io/juego/?dev=true'))).toBe(false);
    expect(detectarDev(url('http://localhost:5173/?dev=0'))).toBe(false);
  });

  it('esHostLocal', () => {
    expect(esHostLocal('localhost')).toBe(true);
    expect(esHostLocal('milocalhost.com')).toBe(false);
  });
});

describe('analítica', () => {
  const token = '0123456789abcdef0123456789abcdef';

  it('solo con token válido y fuera del modo DEV', () => {
    expect(debeCargarAnalitica(token, false)).toBe(true);
    expect(debeCargarAnalitica(token, true)).toBe(false);
    expect(debeCargarAnalitica('', false)).toBe(false);
    expect(debeCargarAnalitica(undefined, false)).toBe(false);
    expect(debeCargarAnalitica('"><script>', false)).toBe(false);
  });
});
