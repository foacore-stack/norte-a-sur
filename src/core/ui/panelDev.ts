/** Panel flotante del modo DEV: moverse entre días, práctica aleatoria, reiniciar y ver la solución. */

import { el } from './dom';

export interface AccionesDev {
  irANumero(numero: number): void;
  irAFecha(fecha: string): void;
  irAHoy(): void;
  aleatorio(): void;
  reiniciar(): void;
  solucion(): string;
}

export interface InfoDev {
  numero: number | null;
  fecha: string | null;
}

export interface PanelDev {
  actualizar(info: InfoDev): void;
}

export function crearPanelDev(acciones: AccionesDev): PanelDev {
  let info: InfoDev = { numero: null, fecha: null };

  const estado = el('p', { class: 'panel-dev-estado', 'aria-live': 'polite' });
  const numero = el('input', { type: 'number', id: 'dev-numero', step: '1', inputmode: 'numeric' });
  const fecha = el('input', { type: 'date', id: 'dev-fecha' });
  const solucion = el('p', { class: 'panel-dev-solucion', hidden: true });

  const boton = (texto: string, accion: () => void, etiqueta?: string) => {
    const b = el('button', { type: 'button', class: 'boton boton-chico', 'aria-label': etiqueta }, texto);
    b.addEventListener('click', accion);
    return b;
  };

  const anterior = boton('◀', () => acciones.irANumero((info.numero ?? 1) - 1), 'Día anterior');
  const siguiente = boton('▶', () => acciones.irANumero((info.numero ?? 0) + 1), 'Día siguiente');
  numero.addEventListener('change', () => {
    const n = Number(numero.value);
    if (Number.isInteger(n)) acciones.irANumero(n);
  });
  fecha.addEventListener('change', () => {
    if (/^\d{4}-\d{2}-\d{2}$/.test(fecha.value)) acciones.irAFecha(fecha.value);
  });

  const verSolucion = boton('Ver solución', () => {
    solucion.hidden = !solucion.hidden;
    solucion.textContent = `Solución: ${acciones.solucion()}`;
    verSolucion.textContent = solucion.hidden ? 'Ver solución' : 'Ocultar solución';
  });

  const panel = el(
    'section',
    { class: 'panel-dev', id: 'panel-dev', 'aria-label': 'Panel de desarrollo', hidden: true },
    el('h2', {}, 'Modo DEV'),
    estado,
    el('div', { class: 'panel-dev-fila' }, anterior, el('label', { for: 'dev-numero' }, 'N.º'), numero, siguiente),
    el('div', { class: 'panel-dev-fila' }, el('label', { for: 'dev-fecha' }, 'Fecha'), fecha),
    el(
      'div',
      { class: 'panel-dev-fila' },
      boton('Hoy', acciones.irAHoy),
      boton('Aleatorio', acciones.aleatorio, 'Puzzle aleatorio con semilla nueva'),
      boton('Reiniciar', acciones.reiniciar, 'Reiniciar esta partida'),
      verSolucion,
    ),
    solucion,
    el('p', { class: 'panel-dev-nota' }, 'En modo DEV no se guardan partidas, estadísticas ni racha, y no se envía analítica.'),
  );

  const abrir = el('button', { type: 'button', class: 'boton-dev', 'aria-expanded': 'false', 'aria-controls': 'panel-dev' }, 'DEV');
  abrir.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    abrir.setAttribute('aria-expanded', String(!panel.hidden));
  });

  document.body.append(panel, abrir);

  return {
    actualizar(nueva) {
      info = nueva;
      estado.textContent = nueva.numero === null ? 'Partida de práctica (semilla aleatoria)' : `Puzzle #${nueva.numero} · ${nueva.fecha}`;
      numero.value = nueva.numero === null ? '' : String(nueva.numero);
      fecha.value = nueva.fecha ?? '';
      solucion.hidden = true;
      verSolucion.textContent = 'Ver solución';
    },
  };
}
