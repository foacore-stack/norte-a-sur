/**
 * Arma la página completa alrededor del juego: cabecera, tutorial, estadísticas con cuenta
 * regresiva, ajustes (tema y modo daltónico), avisos, cambio de día y modo DEV.
 */

import { almacenamientoDelNavegador, crearAlmacen } from '../almacen';
import { cargarAnalitica } from '../analitica';
import { COLORES_DALTONICO, EMOJIS_DALTONICO } from '../color';
import { formatearCuenta, textoCompartir } from '../compartir';
import { detectarDev } from '../dev';
import { fechaDePuzzle, fechaEnZona, inicioDelDia, numeroDePuzzle, proximoCambio } from '../fecha';
import { compartirResultado } from '../portapapeles';
import {
  borrarPartida,
  cambiarPreferencias,
  firmaPuzzle,
  guardarPartida,
  leerPartida,
  progresoInicial,
  type Preferencias,
  type Tema,
} from '../progreso';
import { estadisticas } from '../racha';
import { crearRng, semillaDelPuzzle, semillaDePractica } from '../rng';
import type { JuegoDiario } from '../tipos';
import { crearDialogo } from './dialogo';
import { el } from './dom';
import { crearPanelDev, type PanelDev } from './panelDev';

type Seleccion = { tipo: 'hoy' } | { tipo: 'numero'; numero: number } | { tipo: 'practica'; semilla: string };

interface Activo<P> {
  puzzle: P;
  /** null en práctica. */
  numero: number | null;
  fecha: string | null;
  clave: string;
  firma: string;
  esHoy: boolean;
}

const TEMAS: { valor: Tema; nombre: string }[] = [
  { valor: 'sistema', nombre: 'El del sistema' },
  { valor: 'claro', nombre: 'Claro' },
  { valor: 'oscuro', nombre: 'Oscuro' },
];

const fechaLarga = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

export function arrancar<P, E>(juego: JuegoDiario<P, E>, raiz: HTMLElement | null = document.getElementById('app')): void {
  if (!raiz) throw new Error('Falta el elemento #app');
  const { config } = juego;
  const criterio = config.racha ?? 'ganar';
  const dev = detectarDev(new URL(location.href));

  // En DEV no se escribe nada en el navegador: todo vive en memoria, partiendo de las preferencias reales.
  const real = crearAlmacen(almacenamientoDelNavegador(), config.id);
  const almacen = dev ? crearAlmacen(null, config.id) : real;
  if (dev) almacen.guardar({ ...progresoInicial(), preferencias: real.leer().preferencias });

  // ---------- Apariencia ----------
  const html = document.documentElement;
  for (const [nombre, valor] of Object.entries(config.colores)) if (valor) html.style.setProperty(`--juego-${nombre}`, valor);
  html.style.setProperty('--dalt-correcto', COLORES_DALTONICO.correcto);
  html.style.setProperty('--dalt-presente', COLORES_DALTONICO.presente);
  document.title = dev ? `[DEV] ${config.nombre}` : config.nombre;

  const preferencias = () => almacen.leer().preferencias;
  function aplicarPreferencias(p: Preferencias): void {
    if (p.tema === 'sistema') delete html.dataset['tema'];
    else html.dataset['tema'] = p.tema;
    if (p.daltonico) html.dataset['daltonico'] = '';
    else delete html.dataset['daltonico'];
  }
  function cambiar(cambios: Partial<Preferencias>): void {
    almacen.guardar(cambiarPreferencias(almacen.leer(), cambios));
    if (dev) real.guardar(cambiarPreferencias(real.leer(), cambios)); // las preferencias sí valen fuera de DEV
    aplicarPreferencias(preferencias());
  }
  aplicarPreferencias(preferencias());

  // ---------- Avisos ----------
  const aviso = el('div', { class: 'aviso', role: 'status', 'aria-live': 'polite' });
  let ocultarAviso: ReturnType<typeof setTimeout> | undefined;
  function avisar(texto: string): void {
    // Dentro del diálogo abierto, si hay uno: los modales tapan el resto de la página.
    (document.querySelector('dialog[open]') ?? document.body).append(aviso);
    aviso.textContent = texto;
    aviso.classList.toggle('visible', texto !== '');
    clearTimeout(ocultarAviso);
    ocultarAviso = setTimeout(() => aviso.classList.remove('visible'), 2200);
  }

  // ---------- Cabecera y zona de juego ----------
  const numeroEl = el('span', { class: 'numero' });
  const iconos = (texto: string, etiqueta: string, accion: () => void) => {
    const b = el('button', { type: 'button', class: 'boton-icono', 'aria-label': etiqueta, title: etiqueta, 'aria-haspopup': 'dialog' }, texto);
    b.addEventListener('click', accion);
    return b;
  };
  const zona = el('main', { class: 'juego', id: 'juego' });
  raiz.replaceChildren(
    el(
      'header',
      { class: 'cabecera' },
      el('div', { class: 'cabecera-lado' }, iconos('?', 'Cómo jugar', () => tutorial.abrir())),
      el('div', { class: 'cabecera-titulo' }, el('h1', {}, config.nombre), numeroEl, dev ? el('span', { class: 'etiqueta-dev' }, 'DEV') : null),
      el(
        'div',
        { class: 'cabecera-lado' },
        iconos('📊', 'Estadísticas', () => abrirEstadisticas()),
        iconos('⚙', 'Ajustes', () => pintarAjustes()),
      ),
    ),
    zona,
  );

  // ---------- Tutorial ----------
  const tutorial = crearDialogo('Cómo jugar', () => {
    if (!preferencias().vioTutorial) cambiar({ vioTutorial: true });
  });
  tutorial.cuerpo.append(
    ...config.tutorial.parrafos.map((p) => el('p', {}, p)),
    ...(juego.ejemploTutorial ? [juego.ejemploTutorial()] : []),
    el('div', { class: 'dialogo-acciones' }, botonPrincipal('¡A jugar!', () => tutorial.cerrar())),
  );

  // ---------- Ajustes ----------
  const ajustes = crearDialogo('Ajustes');
  function pintarAjustes(): void {
    const p = preferencias();
    const grupo = el('fieldset', { class: 'opciones' }, el('legend', {}, 'Tema'));
    for (const t of TEMAS) {
      const radio = el('input', { type: 'radio', name: 'tema', value: t.valor, checked: p.tema === t.valor });
      radio.addEventListener('change', () => radio.checked && cambiar({ tema: t.valor }));
      grupo.append(el('label', { class: 'opcion' }, radio, t.nombre));
    }
    const daltonico = el('input', { type: 'checkbox', checked: p.daltonico });
    daltonico.addEventListener('change', () => cambiar({ daltonico: daltonico.checked }));
    ajustes.cuerpo.replaceChildren(
      grupo,
      el(
        'label',
        { class: 'opcion opcion-interruptor' },
        daltonico,
        el('span', {}, 'Modo daltónico', el('small', {}, 'Azul y naranja en vez de verde y amarillo, también al compartir.')),
      ),
      el('p', { class: 'nota' }, almacen.persistente || dev ? 'Tu progreso se guarda solo en este navegador.' : 'Este navegador no deja guardar: tu progreso se perderá al cerrar la página.'),
    );
    ajustes.abrir();
  }

  // ---------- Estadísticas, fin de partida y cuenta regresiva ----------
  const dialogoEstadisticas = crearDialogo('Estadísticas');

  function abrirEstadisticas(): void {
    pintarEstadisticas();
    dialogoEstadisticas.abrir();
  }

  function pintarEstadisticas(): void {
    const partida = leerPartida(almacen.leer(), activo.clave, activo.firma);
    const contenido: Node[] = [];
    dialogoEstadisticas.titular(partida?.terminado ? 'Resultado' : 'Estadísticas');
    if (partida?.terminado) {
      contenido.push(
        el(
          'div',
          { class: 'veredicto', 'data-resultado': partida.gano ? 'gano' : 'perdio' },
          el('strong', {}, partida.gano ? '🎉 ¡Ganaste!' : '😞 Perdiste'),
          el('span', {}, partida.gano ? `Resultado: ${partida.marcador}` : 'Esta vez no salió. ¡Mañana hay otro!'),
        ),
      );
      if (!partida.gano) contenido.push(el('p', { class: 'solucion' }, `La solución era: ${juego.solucion(activo.puzzle)}`));
    }
    // Compartir va antes de las estadísticas: primero lo de hoy, después el historial.
    if (partida?.terminado) contenido.push(botonPrincipal('Compartir', () => void compartir()));
    if (dev) {
      contenido.push(el('p', { class: 'nota' }, 'Modo DEV: no se guardan estadísticas ni racha.'));
    } else if (activo.numero !== null) {
      const e = estadisticas(almacen.leer().partidas, activo.numero, criterio);
      const dato = (valor: number | string, nombre: string) =>
        el('div', { class: 'dato' }, el('span', { class: 'dato-valor' }, String(valor)), el('span', { class: 'dato-nombre' }, nombre));
      if (partida?.terminado) contenido.push(el('h3', { class: 'datos-titulo' }, 'Tu historial'));
      contenido.push(
        el(
          'div',
          { class: 'datos' },
          dato(e.jugadas, 'Días jugados'),
          dato(`${e.porcentajeGanadas}%`, 'Ganados'),
          dato(e.rachaActual, 'Racha actual'),
          dato(e.rachaMaxima, 'Mejor racha'),
        ),
        el('p', { class: 'nota' }, criterio === 'ganar' ? 'Racha: días seguidos ganando.' : 'Racha: días seguidos jugando.'),
      );
    }
    if (activo.esHoy || activo.numero === null || dev) {
      contenido.push(
        el('p', { class: 'cuenta-titulo' }, 'Próximo puzzle en'),
        el('p', { class: 'cuenta', 'data-hasta': String(cambio) }, formatearCuenta(cambio - Date.now())),
      );
    }
    dialogoEstadisticas.cuerpo.replaceChildren(...contenido);
  }

  async function compartir(): Promise<void> {
    const partida = leerPartida(almacen.leer(), activo.clave, activo.firma);
    if (!partida?.terminado || !juego.esEstado(partida.estado)) return;
    const emojis = preferencias().daltonico ? { ...config.emojis, ...EMOJIS_DALTONICO } : config.emojis;
    const texto = textoCompartir({
      nombre: config.nombre,
      numero: activo.numero,
      marcador: partida.marcador,
      emojis: juego.emojis(activo.puzzle, partida.estado, emojis),
      url: `${location.origin}${location.pathname}`,
    });
    const r = await compartirResultado(texto);
    if (r === 'copiado') avisar('Resultado copiado: pégalo donde quieras');
    else if (r === 'error') avisar('No se pudo compartir en este navegador');
  }

  function botonPrincipal(texto: string, accion: () => void): HTMLButtonElement {
    const b = el('button', { type: 'button', class: 'boton boton-principal' }, texto);
    b.addEventListener('click', accion);
    return b;
  }

  // ---------- Puzzle activo ----------
  let seleccion: Seleccion = { tipo: 'hoy' };
  let activo: Activo<P>;
  let terminado = false;
  let limpiar: (() => void) | void;
  let cambio = proximoCambio();
  let panel: PanelDev | null = null;

  function resolver(sel: Seleccion): Activo<P> {
    if (sel.tipo === 'practica') {
      const puzzle = juego.generatePuzzle(crearRng(semillaDePractica(config.id, sel.semilla)), 0);
      return { puzzle, numero: null, fecha: null, clave: `aleatorio:${sel.semilla}`, firma: firmaPuzzle(puzzle), esHoy: false };
    }
    const hoy = fechaEnZona();
    const fecha = sel.tipo === 'hoy' ? hoy : fechaDePuzzle(sel.numero, config.lanzamiento);
    const numero = numeroDePuzzle(fecha, config.lanzamiento);
    const puzzle = juego.generatePuzzle(crearRng(semillaDelPuzzle(config.id, fecha)), numero);
    return { puzzle, numero, fecha, clave: String(numero), firma: firmaPuzzle(puzzle), esHoy: fecha === hoy };
  }

  function montar(): void {
    if (typeof limpiar === 'function') limpiar();
    limpiar = undefined;
    activo = resolver(seleccion);
    panel?.actualizar({ numero: activo.numero, fecha: activo.fecha });
    numeroEl.textContent = activo.numero === null ? 'Práctica' : `#${activo.numero}`;
    zona.replaceChildren();

    if (!dev && activo.numero !== null && activo.numero < 1) {
      const inicio = inicioDelDia(config.lanzamiento);
      numeroEl.textContent = '';
      zona.append(
        el('p', { class: 'antes' }, `El primer puzzle sale el ${fechaLarga.format(new Date(`${config.lanzamiento}T00:00:00Z`))}.`),
        el('p', { class: 'cuenta', 'data-hasta': String(inicio) }, formatearCuenta(inicio - Date.now())),
      );
      return;
    }

    const actual = activo;
    const partida = leerPartida(almacen.leer(), actual.clave, actual.firma);
    const estado = partida && juego.esEstado(partida.estado) ? partida.estado : juego.estadoInicial(actual.puzzle);
    const r = juego.resultado(actual.puzzle, estado);
    terminado = r.terminado;
    // Si las reglas cambiaron (p. ej. más intentos), una partida guardada como terminada puede seguir.
    if (partida && partida.terminado !== terminado) {
      almacen.guardar(guardarPartida(almacen.leer(), actual.clave, { ...partida, estado, ...r }));
    }

    limpiar = juego.pantalla(zona, {
      puzzle: actual.puzzle,
      estado,
      avisar,
      actualizar(nuevo) {
        if (actual !== activo) return; // una pantalla anterior que quedó viva
        const r = juego.resultado(actual.puzzle, nuevo);
        almacen.guardar(guardarPartida(almacen.leer(), actual.clave, { firma: actual.firma, estado: nuevo, ...r, actualizado: Date.now() }));
        if (r.terminado && !terminado) setTimeout(() => actual === activo && abrirEstadisticas(), 1200);
        terminado = r.terminado;
      },
    });
  }

  // ---------- Reloj: cuenta regresiva y cambio de día ----------
  function tic(): void {
    const ahora = Date.now();
    for (const nodo of document.querySelectorAll<HTMLElement>('[data-hasta]')) {
      nodo.textContent = formatearCuenta(Number(nodo.dataset['hasta']) - ahora);
    }
    if (ahora >= cambio) {
      cambio = proximoCambio(ahora);
      if (seleccion.tipo === 'hoy') {
        montar();
        if (dialogoEstadisticas.abierto()) pintarEstadisticas();
      }
    }
  }
  setInterval(tic, 1000);
  document.addEventListener('visibilitychange', () => !document.hidden && tic());

  // ---------- Modo DEV ----------
  if (dev) {
    const ir = (sel: Seleccion) => {
      seleccion = sel;
      montar();
    };
    panel = crearPanelDev({
      irANumero: (numero) => ir({ tipo: 'numero', numero }),
      irAFecha: (fecha) => ir({ tipo: 'numero', numero: numeroDePuzzle(fecha, config.lanzamiento) }),
      irAHoy: () => ir({ tipo: 'hoy' }),
      aleatorio: () => ir({ tipo: 'practica', semilla: Math.random().toString(36).slice(2, 10) }),
      reiniciar: () => {
        almacen.guardar(borrarPartida(almacen.leer(), activo.clave));
        montar();
        avisar('Partida reiniciada');
      },
      solucion: () => juego.solucion(activo.puzzle),
    });
  }

  montar();
  cargarAnalitica(dev);

  if (!preferencias().vioTutorial) tutorial.abrir();
  else if (terminado) setTimeout(() => !document.querySelector('dialog[open]') && abrirEstadisticas(), 400);
}
