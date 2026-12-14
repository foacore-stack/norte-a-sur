/**
 * Guarda el progreso en localStorage bajo una clave por juego ("daily:<id>:v1"), así varios juegos
 * del mismo dominio (ej. usuario.github.io) no se pisan. Si el navegador no deja guardar (modo
 * privado, sin espacio), sigue funcionando en memoria hasta cerrar la pestaña.
 */

import { parsearProgreso, type Progreso } from './progreso';

export interface AlmacenamientoSimple {
  getItem(clave: string): string | null;
  setItem(clave: string, valor: string): void;
  removeItem(clave: string): void;
}

export interface Almacen {
  leer(): Progreso;
  guardar(progreso: Progreso): void;
  /** false si se está usando solo la memoria. */
  readonly persistente: boolean;
}

export const claveProgreso = (idJuego: string) => `daily:${idJuego}:v1`;

export function crearAlmacen(almacenamiento: AlmacenamientoSimple | null, idJuego: string): Almacen {
  const clave = claveProgreso(idJuego);
  let persistente = almacenamiento !== null;
  let enMemoria: Progreso | null = null;

  return {
    get persistente() {
      return persistente;
    },
    leer() {
      if (enMemoria) return enMemoria;
      let json: string | null = null;
      if (almacenamiento && persistente) {
        try {
          json = almacenamiento.getItem(clave);
        } catch {
          persistente = false;
        }
      }
      enMemoria = parsearProgreso(json);
      return enMemoria;
    },
    guardar(progreso) {
      enMemoria = progreso;
      if (!almacenamiento || !persistente) return;
      try {
        almacenamiento.setItem(clave, JSON.stringify(progreso));
      } catch {
        persistente = false;
      }
    },
  };
}

/** localStorage si existe y deja escribir; si no, null. */
export function almacenamientoDelNavegador(): AlmacenamientoSimple | null {
  try {
    const s = window.localStorage;
    const prueba = '__daily_prueba__';
    s.setItem(prueba, prueba);
    s.removeItem(prueba);
    return s;
  } catch {
    return null;
  }
}
