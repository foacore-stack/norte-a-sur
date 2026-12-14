/**
 * Cloudflare Web Analytics (sin cookies). Se carga solo si hay token y no es modo DEV.
 * El token viene de VITE_CF_ANALYTICS_TOKEN al compilar; la CSP del sitio solo permite Cloudflare
 * cuando ese token existe (ver vite.config.ts).
 */

import { debeCargarAnalitica } from './dev';

export const TOKEN_ANALITICA: string = (import.meta.env.VITE_CF_ANALYTICS_TOKEN ?? '').trim();

export function cargarAnalitica(dev: boolean, token = TOKEN_ANALITICA): boolean {
  if (!debeCargarAnalitica(token, dev)) return false;
  const script = document.createElement('script');
  script.defer = true;
  script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  script.dataset['cfBeacon'] = JSON.stringify({ token });
  document.head.append(script);
  return true;
}
