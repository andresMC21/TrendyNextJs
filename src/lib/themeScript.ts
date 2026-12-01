export const THEME_KEY = 'trendy.theme';

export const THEME_INIT_SCRIPT = `(function(){var d=document.documentElement;var t='light';try{var v=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(v==='dark'||v==='light')t=v;}catch(e){}d.dataset.theme=t;d.classList.toggle('night',t==='dark');})();`;
