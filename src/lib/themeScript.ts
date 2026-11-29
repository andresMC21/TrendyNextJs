// Sin 'use client': el layout (Server Component) importa este archivo para
// inyectar el script del <head>. Si estuviera en theme.ts, que es de cliente,
// el layout recibiría una referencia y no el texto del script.
export const THEME_KEY = 'trendy.theme';

/**
 * Se ejecuta en el <head>, antes de pintar, para aplicar el tema guardado y
 * evitar el parpadeo. Debe mantenerse equivalente a applyTheme() de theme.ts.
 */
export const THEME_INIT_SCRIPT = `(function(){var d=document.documentElement;var t='light';try{var v=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(v==='dark'||v==='light')t=v;}catch(e){}d.dataset.theme=t;d.classList.toggle('night',t==='dark');})();`;
