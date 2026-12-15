/** Diálogo modal nativo con título, botón de cerrar y cierre al tocar el fondo. */

import { el } from './dom';

export interface Dialogo {
  elemento: HTMLDialogElement;
  cuerpo: HTMLDivElement;
  abrir(): void;
  cerrar(): void;
  /** Cambia el título. */
  titular(titulo: string): void;
  abierto(): boolean;
}

let contador = 0;

export function crearDialogo(titulo: string, alCerrar?: () => void): Dialogo {
  const id = `dialogo-${++contador}`;
  const cuerpo = el('div', { class: 'dialogo-cuerpo' });
  const cerrar = el('button', { type: 'button', class: 'boton-icono dialogo-cerrar', 'aria-label': 'Cerrar' }, '✕');
  const encabezado = el('h2', { id, tabindex: '-1', autofocus: true }, titulo);
  const elemento = el(
    'dialog',
    { class: 'dialogo', 'aria-labelledby': id },
    el(
      'div',
      { class: 'dialogo-contenido' },
      el('div', { class: 'dialogo-cabecera' }, encabezado, cerrar),
      cuerpo,
    ),
  );
  cerrar.addEventListener('click', () => elemento.close());
  elemento.addEventListener('click', (evento) => {
    if (evento.target === elemento) elemento.close();
  });
  if (alCerrar) elemento.addEventListener('close', alCerrar);
  document.body.append(elemento);

  return {
    elemento,
    cuerpo,
    abrir() {
      if (elemento.open) return;
      if (typeof elemento.showModal === 'function') elemento.showModal();
      else elemento.setAttribute('open', '');
    },
    cerrar: () => elemento.close(),
    titular: (nuevo) => (encabezado.textContent = nuevo),
    abierto: () => elemento.open,
  };
}
