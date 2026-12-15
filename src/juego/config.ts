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
  // "presente" (🟨) = a un lugar de su posición. Su color está en estilos.css: lleva texto oscuro, no blanco.
  emojis: { correcto: '🟩', presente: '🟨', ausente: '🟥' },
  tutorial: {
    parrafos: [
      'Arrastra las 6 comunas del día para ordenarlas de norte a sur y toca «Comprobar». Tienes 6 intentos.',
      '✓ Verde: está en su lugar y queda fija.',
      '↕ Amarillo (naranja en modo daltónico): le falta un solo lugar, hacia arriba o hacia abajo.',
      '✗ Rojo: está más lejos.',
      'Si mueves una comuna ya probada, una etiqueta de color te recuerda en qué lugar estaba.',
      '💡 Pistas: siempre ves los habitantes y la superficie. Tras el intento 2 aparece la región y tras el 4, la provincia.',
      'De lunes a viernes las comunas están cada vez más cerca. El fin de semana son todas de una misma región, y la provincia aparece tras el intento 2.',
      'Cuenta la latitud de la cabecera comunal (la ciudad o pueblo sede). Con teclado: selecciona una comuna y usa ↑ y ↓.',
    ],
  },
  racha: 'ganar',
};
