/// <reference types="vitest" />
import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite';
import { config } from './src/juego/config';

/** Token de Cloudflare Web Analytics. Sin token no se carga nada ni se permite en la CSP. */
const tokenAnalitica = (process.env['VITE_CF_ANALYTICS_TOKEN'] ?? '').trim();
/** URL pública del sitio (ej. "https://usuario.github.io/mi-juego/"), para og:url. Opcional. */
const urlSitio = (process.env['VITE_URL_SITIO'] ?? '').trim();

const escapar = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Política de seguridad del sitio publicado: la página solo carga sus propios archivos.
 * Con token de analítica se permite además el script de Cloudflare y su envío.
 */
function politicaSeguridad(): string {
  const cf = tokenAnalitica !== '';
  return [
    "default-src 'none'",
    `script-src 'self'${cf ? ' https://static.cloudflareinsights.com' : ''}`,
    "style-src 'self'",
    "img-src 'self' blob:",
    cf ? 'connect-src https://cloudflareinsights.com' : '',
    "manifest-src 'self'",
    "base-uri 'none'",
    "form-action 'none'",
  ]
    .filter(Boolean)
    .join('; ');
}

/** Rellena index.html con los datos del juego y, al compilar, agrega CSP, manifiesto y og:url. */
function paginaDelJuego(): Plugin {
  return {
    name: 'pagina-del-juego',
    transformIndexHtml: {
      order: 'pre',
      handler(html, contexto) {
        const pagina = html
          .replaceAll('__NOMBRE__', escapar(config.nombre))
          .replaceAll('__DESCRIPCION__', escapar(config.descripcion));
        if (contexto.server) return pagina;
        const etiquetas: HtmlTagDescriptor[] = [
          { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: politicaSeguridad() }, injectTo: 'head-prepend' },
          { tag: 'link', attrs: { rel: 'manifest', href: './manifest.webmanifest' }, injectTo: 'head' },
        ];
        if (urlSitio) {
          etiquetas.push({ tag: 'meta', attrs: { property: 'og:url', content: urlSitio.endsWith('/') ? urlSitio : `${urlSitio}/` }, injectTo: 'head' });
        }
        return { html: pagina, tags: etiquetas };
      },
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'manifest.webmanifest',
        source: JSON.stringify(
          {
            name: config.nombre,
            short_name: config.nombre,
            description: config.descripcion,
            lang: 'es-CL',
            start_url: './',
            scope: './',
            display: 'standalone',
            background_color: '#ffffff',
            theme_color: config.colores.acento,
            icons: [{ src: 'icono.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
          },
          null,
          2,
        ),
      });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [paginaDelJuego()],
  test: {
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/core/*.ts', 'src/juego/logica.ts'],
      exclude: ['src/core/tipos.ts', 'src/core/analitica.ts', 'src/core/portapapeles.ts'],
      thresholds: { lines: 90, functions: 90, branches: 85, statements: 90 },
    },
  },
});
