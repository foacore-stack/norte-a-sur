/**
 * Pantalla de "Norte a Sur": columna de tarjetas que se ordenan arrastrando (dedo o mouse, con
 * Pointer Events) o con el teclado (flechas ↑ y ↓). Al terminar muestra el orden correcto.
 */

import type { ContextoPantalla } from '../core/tipos';
import { el } from '../core/ui/dom';
import { comuna } from './datos';
import {
  CANTIDAD,
  comprobar,
  dificultad,
  distanciaKm,
  fijas,
  INTENTOS,
  marcas,
  mover,
  ordenCorrecto,
  resultado,
  yaProbado,
  type Estado,
  type Puzzle,
} from './logica';

const km = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 });

/** Ejemplo para el tutorial: una tarjeta fija (verde) y dos por mover (rojas). */
export function ejemploTutorial(): Node {
  const tarjeta = (nombre: string, estado: 'correcto' | 'ausente', icono: string) =>
    el('li', { class: 'tarjeta', 'data-estado': estado }, el('span', { class: 'tarjeta-nombre' }, nombre), el('span', { class: 'tarjeta-icono', 'aria-hidden': 'true' }, icono));
  return el(
    'div',
    { class: 'ejemplo' },
    el(
      'ol',
      { class: 'columna columna-ejemplo', 'aria-label': 'Ejemplo después de comprobar' },
      tarjeta('Iquique', 'correcto', '✓'),
      tarjeta('Temuco', 'ausente', '✗'),
      tarjeta('Copiapó', 'ausente', '✗'),
    ),
    el('p', {}, el('small', {}, 'Iquique quedó fija en su lugar. Temuco y Copiapó están al revés: hay que cambiarlas.')),
  );
}

interface Arrastre {
  puntero: number;
  tarjeta: HTMLElement;
  indice: number;
  objetivo: number;
  inicioY: number;
  paso: number;
}

export function pantalla(contenedor: HTMLElement, ctx: ContextoPantalla<Puzzle, Estado>): () => void {
  const p = ctx.puzzle;
  let estado = ctx.estado;
  let arrastre: Arrastre | null = null;

  const d = dificultad(p);
  const cabecera = el(
    'div',
    { class: 'nas-cabecera' },
    el('p', { class: 'nas-dificultad' }, d.titulo),
    p.region ? el('p', { class: 'nas-region' }, `Región: ${p.region}`) : null,
  );
  const contador = el('p', { class: 'nas-contador' });
  const lista = el('ol', { class: 'columna', 'aria-label': 'Comunas, de norte (arriba) a sur (abajo)', 'aria-describedby': 'nas-ayuda' });
  const ayuda = el('p', { id: 'nas-ayuda', class: 'sr' }, 'Arrastra las comunas, o selecciónalas y usa las flechas arriba y abajo para moverlas.');
  const boton = el('button', { type: 'button', class: 'boton boton-principal nas-comprobar' }, 'Comprobar');
  const anuncio = el('p', { class: 'sr', 'aria-live': 'polite' });
  const juego = el(
    'div',
    { class: 'nas-juego' },
    el('p', { class: 'polo', 'aria-hidden': 'true' }, '⬆️ NORTE'),
    lista,
    el('p', { class: 'polo', 'aria-hidden': 'true' }, '⬇️ SUR'),
    boton,
  );
  const final = el('section', { class: 'nas-final', 'aria-labelledby': 'nas-final-titulo', hidden: true });
  contenedor.append(cabecera, contador, juego, final, ayuda, anuncio);

  const anunciar = (texto: string) => {
    anuncio.textContent = '';
    // Un instante después, para que el lector de pantalla note el cambio aunque el texto se repita.
    setTimeout(() => (anuncio.textContent = texto), 50);
  };

  function guardar(nuevo: Estado): void {
    estado = nuevo;
    ctx.actualizar(estado);
  }

  // ---------- Dibujo ----------

  function pintar(): void {
    const r = resultado(p, estado);
    if (r.terminado) {
      pintarFinal();
      return;
    }
    const fija = fijas(p, estado);
    const probado = yaProbado(estado);
    const ultimas = probado ? marcas(p, estado.orden) : [];
    contador.textContent = `Intento ${estado.intentos.length + 1} de ${INTENTOS}`;

    lista.replaceChildren(
      ...estado.orden.map((codigo, i) => {
        const c = comuna(codigo);
        const esFija = fija.has(i);
        const marca = esFija ? 'correcto' : probado && ultimas[i] === false ? 'ausente' : undefined;
        const detalle = esFija ? ', en su lugar (fija)' : marca === 'ausente' ? ', no está en su lugar' : '';
        return el(
          'li',
          {
            class: esFija ? 'tarjeta fija' : 'tarjeta',
            'data-indice': String(i),
            'data-estado': marca,
            tabindex: '0',
            'aria-label': `${c.nombre}, posición ${i + 1} de ${CANTIDAD}${detalle}`,
          },
          el('span', { class: 'tarjeta-nombre' }, c.nombre),
          el('span', { class: 'tarjeta-icono', 'aria-hidden': 'true' }, esFija ? '✓' : marca === 'ausente' ? '✗' : '⠿'),
        );
      }),
    );
  }

  function pintarFinal(): void {
    juego.hidden = true;
    const r = resultado(p, estado);
    contador.textContent = r.gano ? `¡Lo lograste en ${estado.intentos.length} de ${INTENTOS}!` : 'Se acabaron los intentos';
    const correctas = ordenCorrecto(p).map(comuna);
    final.replaceChildren(
      el('h2', { id: 'nas-final-titulo' }, 'Orden correcto'),
      el('p', { class: 'polo', 'aria-hidden': 'true' }, '⬆️ NORTE'),
      el(
        'ol',
        { class: 'nas-solucion' },
        ...correctas.map((c, i) => {
          const siguiente = correctas[i + 1];
          return el(
            'li',
            {},
            el(
              'div',
              { class: 'nas-solucion-comuna' },
              el('strong', {}, c.nombre),
              el('span', {}, c.region + (c.cabecera && c.cabecera !== c.nombre ? ` · cabecera: ${c.cabecera}` : '')),
            ),
            siguiente ? el('p', { class: 'nas-tramo' }, `↓ ${km.format(distanciaKm(c, siguiente))} km hasta ${siguiente.nombre}`) : null,
          );
        }),
      ),
      el('p', { class: 'polo', 'aria-hidden': 'true' }, '⬇️ SUR'),
    );
    final.hidden = false;
  }

  // ---------- Acciones ----------

  function moverA(desde: number, hasta: number): void {
    const orden = mover(p, estado, desde, hasta);
    if (orden === estado.orden) return;
    guardar({ ...estado, orden });
    pintar();
  }

  boton.addEventListener('click', () => {
    if (yaProbado(estado)) {
      ctx.avisar('Mueve alguna comuna antes de comprobar');
      return;
    }
    guardar(comprobar(p, estado));
    pintar();
    const enSuLugar = marcas(p, estado.intentos.at(-1) ?? []).filter(Boolean).length;
    if (!resultado(p, estado).terminado) anunciar(`${enSuLugar} de ${CANTIDAD} en su lugar`);
  });

  // ---------- Teclado: flechas ↑ y ↓ sobre una tarjeta ----------

  lista.addEventListener('keydown', (evento) => {
    if (evento.key !== 'ArrowUp' && evento.key !== 'ArrowDown') return;
    const tarjeta = (evento.target as Element).closest<HTMLElement>('.tarjeta');
    if (!tarjeta) return;
    evento.preventDefault();
    if (tarjeta.classList.contains('fija')) {
      anunciar('Esta comuna está en su lugar y no se puede mover');
      return;
    }
    const desde = Number(tarjeta.dataset['indice']);
    const fija = fijas(p, estado);
    const paso = evento.key === 'ArrowUp' ? -1 : 1;
    let hasta = desde + paso;
    while (hasta >= 0 && hasta < CANTIDAD && fija.has(hasta)) hasta += paso;
    if (hasta < 0 || hasta >= CANTIDAD) return;
    const codigo = estado.orden[desde]!;
    moverA(desde, hasta);
    lista.querySelector<HTMLElement>(`[data-indice="${hasta}"]`)?.focus();
    anunciar(`${comuna(codigo).nombre}, ahora en la posición ${hasta + 1} de ${CANTIDAD}`);
  });

  // ---------- Arrastrar (dedo o mouse) ----------

  /** La posición libre más cercana a `bruto`; si empata, la que sigue la dirección del movimiento. */
  function destinoLibre(bruto: number, indice: number): number {
    const fija = fijas(p, estado);
    if (!fija.has(bruto)) return bruto;
    const hacia = bruto > indice ? -1 : 1;
    for (let d = 1; d < CANTIDAD; d++) {
      for (const candidato of [bruto + hacia * d, bruto - hacia * d]) {
        if (candidato >= 0 && candidato < CANTIDAD && !fija.has(candidato)) return candidato;
      }
    }
    return indice;
  }

  function tarjetas(): HTMLElement[] {
    return [...lista.querySelectorAll<HTMLElement>('.tarjeta')];
  }

  lista.addEventListener('pointerdown', (evento) => {
    if (arrastre || (evento.pointerType === 'mouse' && evento.button !== 0)) return;
    const tarjeta = (evento.target as Element).closest<HTMLElement>('.tarjeta');
    if (!tarjeta || tarjeta.classList.contains('fija')) return;
    const todas = tarjetas();
    const paso = todas.length > 1 ? todas[1]!.offsetTop - todas[0]!.offsetTop : tarjeta.offsetHeight;
    const indice = Number(tarjeta.dataset['indice']);
    arrastre = { puntero: evento.pointerId, tarjeta, indice, objetivo: indice, inicioY: evento.clientY, paso };
    try {
      tarjeta.setPointerCapture(evento.pointerId);
    } catch {
      // Sin captura el arrastre igual funciona mientras el puntero siga sobre la columna.
    }
    tarjeta.classList.add('arrastrando');
    lista.classList.add('ordenando');
    evento.preventDefault();
  });

  lista.addEventListener('pointermove', (evento) => {
    if (!arrastre || evento.pointerId !== arrastre.puntero) return;
    const { tarjeta, indice, paso } = arrastre;
    const dy = Math.min(Math.max(evento.clientY - arrastre.inicioY, -indice * paso), (CANTIDAD - 1 - indice) * paso);
    tarjeta.style.transform = `translateY(${dy}px)`;
    const bruto = Math.min(Math.max(Math.round(indice + dy / paso), 0), CANTIDAD - 1);
    arrastre.objetivo = destinoLibre(bruto, indice);
    const provisional = mover(p, estado, indice, arrastre.objetivo);
    for (const otra of tarjetas()) {
      if (otra === tarjeta) continue;
      const actual = Number(otra.dataset['indice']);
      const nueva = provisional.indexOf(estado.orden[actual]!);
      otra.style.transform = nueva === actual ? '' : `translateY(${(nueva - actual) * paso}px)`;
    }
  });

  function terminarArrastre(evento: PointerEvent, confirmar: boolean): void {
    if (!arrastre || evento.pointerId !== arrastre.puntero) return;
    const { indice, objetivo, tarjeta } = arrastre;
    arrastre = null;
    lista.classList.remove('ordenando');
    tarjeta.classList.remove('arrastrando');
    for (const t of tarjetas()) t.style.transform = '';
    if (confirmar && objetivo !== indice) {
      const codigo = estado.orden[indice]!;
      moverA(indice, objetivo);
      anunciar(`${comuna(codigo).nombre}, ahora en la posición ${objetivo + 1} de ${CANTIDAD}`);
    }
  }

  lista.addEventListener('pointerup', (evento) => terminarArrastre(evento, true));
  lista.addEventListener('pointercancel', (evento) => terminarArrastre(evento, false));
  lista.addEventListener('lostpointercapture', (evento) => terminarArrastre(evento, true));

  // Respaldo para Safari en iPhone antiguo: mientras se arrastra, la página no se desplaza.
  const sinDesplazar = (evento: TouchEvent) => {
    if (arrastre) evento.preventDefault();
  };
  lista.addEventListener('touchmove', sinDesplazar, { passive: false });

  pintar();
  return () => lista.removeEventListener('touchmove', sinDesplazar);
}
