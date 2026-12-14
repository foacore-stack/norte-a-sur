/** Compartir: hoja del sistema en celulares (Web Share API) y portapapeles en el resto. */

export type ResultadoCompartir = 'compartido' | 'copiado' | 'cancelado' | 'error';

const esTactil = () => window.matchMedia?.('(pointer: coarse)').matches ?? false;

export async function copiarTexto(texto: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(texto);
      return true;
    }
  } catch {
    // Sin permiso o sin contexto seguro: se intenta el método antiguo.
  }
  try {
    const campo = document.createElement('textarea');
    campo.value = texto;
    campo.setAttribute('readonly', '');
    campo.style.position = 'fixed';
    campo.style.opacity = '0';
    document.body.append(campo);
    campo.select();
    const ok = document.execCommand('copy');
    campo.remove();
    return ok;
  } catch {
    return false;
  }
}

export async function compartirResultado(texto: string): Promise<ResultadoCompartir> {
  if (esTactil() && typeof navigator.share === 'function') {
    try {
      await navigator.share({ text: texto });
      return 'compartido';
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelado';
      // Otro error: se intenta copiar.
    }
  }
  return (await copiarTexto(texto)) ? 'copiado' : 'error';
}
