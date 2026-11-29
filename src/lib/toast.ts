export type ToastAction = { label: string; run: () => void };
/** Muestra un aviso. Solo funciona en el navegador (llamarla desde eventos o efectos). */
export function notify(message: string, action?: ToastAction) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('trendy:toast', { detail: { message, action } }));
}
