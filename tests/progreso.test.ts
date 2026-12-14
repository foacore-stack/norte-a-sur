import { describe, expect, it } from 'vitest';
import { almacenamientoDelNavegador, claveProgreso, crearAlmacen } from '../src/core/almacen';
import {
  borrarPartida,
  cambiarPreferencias,
  firmaPuzzle,
  guardarPartida,
  leerPartida,
  parsearProgreso,
  progresoInicial,
  type Partida,
} from '../src/core/progreso';
import { estadisticas } from '../src/core/racha';

const partida = (cambios: Partial<Partida> = {}): Partida => ({
  firma: 'abc',
  estado: { intentos: ['1234'] },
  terminado: true,
  gano: true,
  marcador: '1/6',
  actualizado: 1,
  ...cambios,
});

function memoria() {
  const datos = new Map<string, string>();
  return {
    datos,
    getItem: (k: string) => datos.get(k) ?? null,
    setItem: (k: string, v: string) => void datos.set(k, v),
    removeItem: (k: string) => void datos.delete(k),
  };
}

describe('progreso', () => {
  it('estado inicial', () => {
    expect(progresoInicial()).toEqual({
      version: 1,
      preferencias: { tema: 'sistema', daltonico: false, vioTutorial: false },
      partidas: {},
    });
  });

  it.each([null, '', '{roto', '"texto"', '{"version":99}', '[]'])('parsearProgreso(%j) da el inicial', (json) => {
    expect(parsearProgreso(json)).toEqual(progresoInicial());
  });

  it('corrige preferencias inválidas y descarta partidas mal formadas', () => {
    const json = JSON.stringify({
      version: 1,
      preferencias: { tema: 'neón', daltonico: 'sí', vioTutorial: true },
      partidas: { '3': partida(), x: partida(), '4': { firma: 'a' } },
    });
    const p = parsearProgreso(json);
    expect(p.preferencias).toEqual({ tema: 'sistema', daltonico: false, vioTutorial: true });
    expect(Object.keys(p.partidas)).toEqual(['3']);
  });

  it('acepta claves de práctica (aleatorio:…)', () => {
    const json = JSON.stringify({ ...progresoInicial(), partidas: { 'aleatorio:k3': partida() } });
    expect(Object.keys(parsearProgreso(json).partidas)).toEqual(['aleatorio:k3']);
  });

  it('ida y vuelta por JSON', () => {
    const p = guardarPartida(cambiarPreferencias(progresoInicial(), { daltonico: true }), '5', partida());
    expect(parsearProgreso(JSON.stringify(p))).toEqual(p);
  });

  it('leerPartida descarta la partida si el puzzle cambió (otra firma)', () => {
    const p = guardarPartida(progresoInicial(), '5', partida({ firma: 'vieja' }));
    expect(leerPartida(p, '5', 'vieja')).not.toBeNull();
    expect(leerPartida(p, '5', 'nueva')).toBeNull();
    expect(leerPartida(p, '6', 'vieja')).toBeNull();
  });

  it('guardar y borrar no modifican el original', () => {
    const p = progresoInicial();
    const q = guardarPartida(p, '1', partida());
    expect(p.partidas).toEqual({});
    expect(borrarPartida(q, '1').partidas).toEqual({});
    expect(q.partidas['1']).toBeDefined();
  });

  it('firmaPuzzle depende del contenido', () => {
    expect(firmaPuzzle({ a: 1 })).toBe(firmaPuzzle({ a: 1 }));
    expect(firmaPuzzle({ a: 1 })).not.toBe(firmaPuzzle({ a: 2 }));
  });
});

describe('estadísticas y racha', () => {
  const con = (dias: Record<number, Partial<Partida>>) =>
    Object.fromEntries(Object.entries(dias).map(([n, c]) => [n, partida(c)]));

  it('cuenta días seguidos ganados hasta hoy', () => {
    const e = estadisticas(con({ 8: {}, 9: {}, 10: {} }), 10);
    expect(e).toEqual({ jugadas: 3, ganadas: 3, porcentajeGanadas: 100, rachaActual: 3, rachaMaxima: 3 });
  });

  it('si hoy aún no termina, la racha sigue viva desde ayer', () => {
    expect(estadisticas(con({ 8: {}, 9: {}, 10: { terminado: false, gano: false } }), 10).rachaActual).toBe(2);
    expect(estadisticas(con({ 8: {}, 9: {} }), 10).rachaActual).toBe(2);
  });

  it('saltarse un día la corta, pero la máxima se conserva', () => {
    const e = estadisticas(con({ 1: {}, 2: {}, 3: {}, 5: {}, 6: {} }), 6);
    expect(e.rachaActual).toBe(2);
    expect(e.rachaMaxima).toBe(3);
    expect(estadisticas(con({ 1: {}, 2: {} }), 4).rachaActual).toBe(0);
  });

  it('con criterio "ganar", perder corta la racha; con "terminar", no', () => {
    const dias = con({ 1: {}, 2: { gano: false, marcador: 'X/6' }, 3: {} });
    expect(estadisticas(dias, 3, 'ganar')).toMatchObject({ rachaActual: 1, rachaMaxima: 1, ganadas: 2, porcentajeGanadas: 67 });
    expect(estadisticas(dias, 3, 'terminar')).toMatchObject({ rachaActual: 3, rachaMaxima: 3 });
    expect(estadisticas(con({ 1: {}, 2: { gano: false } }), 2, 'ganar').rachaActual).toBe(0);
  });

  it('ignora partidas de práctica y del futuro', () => {
    const dias = { ...con({ 1: {}, 9: {} }), 'aleatorio:x': partida() };
    expect(estadisticas(dias, 1)).toMatchObject({ jugadas: 1, rachaActual: 1, rachaMaxima: 1 });
  });

  it('sin partidas todo es cero', () => {
    expect(estadisticas({}, 5)).toEqual({ jugadas: 0, ganadas: 0, porcentajeGanadas: 0, rachaActual: 0, rachaMaxima: 0 });
  });
});

describe('almacén', () => {
  it('usa una clave por juego', () => {
    expect(claveProgreso('codigo')).toBe('daily:codigo:v1');
    const s = memoria();
    const a = crearAlmacen(s, 'codigo');
    a.guardar(cambiarPreferencias(progresoInicial(), { tema: 'oscuro' }));
    expect(s.datos.has('daily:codigo:v1')).toBe(true);
    expect(crearAlmacen(s, 'codigo').leer().preferencias.tema).toBe('oscuro');
    expect(crearAlmacen(s, 'otro').leer().preferencias.tema).toBe('sistema');
  });

  it('si el navegador no deja guardar, sigue en memoria', () => {
    const s = memoria();
    const fallando = { ...s, getItem: () => { throw new Error('bloqueado'); }, setItem: () => { throw new Error('lleno'); } };
    const a = crearAlmacen(fallando, 'codigo');
    expect(a.leer()).toEqual(progresoInicial());
    expect(a.persistente).toBe(false);
    const p = cambiarPreferencias(progresoInicial(), { daltonico: true });
    a.guardar(p);
    expect(a.leer()).toEqual(p);
  });

  it('el guardado que falla después de leer bien se nota', () => {
    const s = memoria();
    const lleno = { ...s, setItem: () => { throw new Error('lleno'); } };
    const a = crearAlmacen(lleno, 'codigo');
    a.guardar(progresoInicial());
    expect(a.persistente).toBe(false);
  });

  it('sin almacenamiento usa memoria', () => {
    const a = crearAlmacen(null, 'codigo');
    expect(a.persistente).toBe(false);
    expect(a.leer()).toEqual(progresoInicial());
  });

  it('fuera del navegador no hay localStorage', () => {
    expect(almacenamientoDelNavegador()).toBeNull();
  });
});
