/** Colores comunes y contraste WCAG. */

/** Modo daltónico: el verde pasa a azul y el amarillo a naranja (ambos legibles con texto blanco). */
export const COLORES_DALTONICO = { correcto: '#1d5fbf', presente: '#b35400' } as const;
export const EMOJIS_DALTONICO = { correcto: '🟦', presente: '🟧' } as const;

export const esColorHex = (c: string) => /^#[0-9a-fA-F]{6}$/.test(c);

function luminancia(hex: string): number {
  const canal = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5);
}

/** Razón de contraste entre dos colores "#rrggbb" (de 1 a 21). */
export function contraste(a: string, b: string): number {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x) as [number, number];
  return (claro + 0.05) / (oscuro + 0.05);
}
