/**
 * Configuración del juego. Solo datos (sin DOM): también la lee vite.config.ts para el título,
 * la descripción y el manifiesto del sitio.
 */

import type { ConfigJuego } from '../core/tipos';

export const config: ConfigJuego = {
  id: 'norte-a-sur',
  nombre: 'Norte a Sur',
  descripcion: 'Ordena 6 comunas de Chile de norte a sur. Un desafío nuevo cada día.',
  lanzamiento: '2026-12-14',
  colores: {
    acento: '#1f5f8b',
    correcto: '#2f7d32',
    ausente: '#b3261e',
  },
  // Este juego no usa "presente": solo hay posición correcta (🟩) o incorrecta (🟥).
  emojis: { correcto: '🟩', presente: '🟨', ausente: '🟥' },
  tutorial: {
    parrafos: [
      'Cada día hay 6 comunas de Chile. Arrástralas para ordenarlas de norte a sur y toca «Comprobar».',
      'Tienes 4 intentos. Después de cada uno, las comunas en su lugar se marcan en verde y quedan fijas; las que están mal, en rojo.',
      'Se ordena según la latitud de la cabecera comunal (la ciudad o pueblo sede de la comuna).',
      'La dificultad sube durante la semana: el lunes las comunas están muy separadas y el viernes muy cercanas. El fin de semana es un desafío regional, con las 6 comunas de una misma región.',
      'También puedes mover una comuna con el teclado: selecciónala y usa las flechas ↑ y ↓.',
    ],
  },
  racha: 'ganar',
};
