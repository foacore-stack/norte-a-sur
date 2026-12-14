import { describe, expect, it } from 'vitest';
import {
  diasEntre,
  fechaDePuzzle,
  fechaEnZona,
  inicioDelDia,
  numeroDePuzzle,
  proximoCambio,
  sumarDias,
  validarFecha,
} from '../src/core/fecha';

const HORA = 3_600_000;

describe('fechaEnZona (America/Santiago)', () => {
  it('en verano (UTC-3) las 02:30 UTC todavía son el día anterior', () => {
    expect(fechaEnZona(Date.parse('2026-12-14T02:30:00Z'))).toBe('2026-12-13');
    expect(fechaEnZona(Date.parse('2026-12-14T03:30:00Z'))).toBe('2026-12-14');
  });

  it('en invierno (UTC-4) las 03:30 UTC todavía son el día anterior', () => {
    expect(fechaEnZona(Date.parse('2026-07-01T03:30:00Z'))).toBe('2026-06-30');
    expect(fechaEnZona(Date.parse('2026-07-01T04:30:00Z'))).toBe('2026-07-01');
  });

  it('acepta otra zona', () => {
    expect(fechaEnZona(Date.parse('2026-12-14T02:30:00Z'), 'UTC')).toBe('2026-12-14');
  });
});

describe('inicioDelDia', () => {
  it('es medianoche de Santiago', () => {
    expect(inicioDelDia('2026-12-14')).toBe(Date.parse('2026-12-14T03:00:00Z'));
    expect(inicioDelDia('2026-07-01')).toBe(Date.parse('2026-07-01T04:00:00Z'));
  });

  it('en todo un año: cada día empieza donde termina el anterior y dura 23, 24 o 25 horas', () => {
    const duraciones = new Set<number>();
    let fecha = '2026-01-01';
    for (let i = 0; i < 366; i++) {
      const inicio = inicioDelDia(fecha);
      const siguiente = inicioDelDia(sumarDias(fecha, 1));
      expect(fechaEnZona(inicio)).toBe(fecha);
      expect(fechaEnZona(inicio - 1)).toBe(sumarDias(fecha, -1));
      expect(fechaEnZona(siguiente - 1)).toBe(fecha);
      const horas = (siguiente - inicio) / HORA;
      expect([23, 24, 25]).toContain(horas);
      duraciones.add(horas);
      fecha = sumarDias(fecha, 1);
    }
    // Chile cambia de horario dos veces al año: debe haber un día corto y uno largo.
    expect(duraciones).toEqual(new Set([23, 24, 25]));
  });
});

describe('proximoCambio', () => {
  it('es la próxima medianoche de Santiago', () => {
    const ahora = Date.parse('2026-12-14T15:00:00Z'); // 12:00 en Santiago
    expect(proximoCambio(ahora)).toBe(Date.parse('2026-12-15T03:00:00Z'));
  });

  it('justo en la medianoche ya apunta a la siguiente', () => {
    const medianoche = Date.parse('2026-12-15T03:00:00Z');
    expect(proximoCambio(medianoche)).toBe(Date.parse('2026-12-16T03:00:00Z'));
  });
});

describe('número de puzzle', () => {
  it('el día de lanzamiento es el #1', () => {
    expect(numeroDePuzzle('2026-12-01', '2026-12-01')).toBe(1);
    expect(numeroDePuzzle('2026-12-14', '2026-12-01')).toBe(14);
    expect(numeroDePuzzle('2026-11-30', '2026-12-01')).toBe(0);
  });

  it('ida y vuelta con la fecha, cruzando años y cambios de horario', () => {
    for (const n of [1, 30, 100, 365, 366, 1000]) {
      expect(numeroDePuzzle(fechaDePuzzle(n, '2026-03-15'), '2026-03-15')).toBe(n);
    }
  });

  it('diasEntre cuenta días de calendario', () => {
    expect(diasEntre('2026-04-04', '2026-04-05')).toBe(1); // día de 25 h
    expect(diasEntre('2026-12-31', '2027-01-01')).toBe(1);
    expect(diasEntre('2028-02-28', '2028-03-01')).toBe(2);
  });
});

describe('validarFecha', () => {
  it.each(['2026-02-30', '2026-13-01', '26-01-01', '2026-1-1', ''])('rechaza "%s"', (f) => {
    expect(() => validarFecha(f)).toThrow(/Fecha inválida/);
  });
});
