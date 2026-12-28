/* Claro u oscuro. Va en la cabecera para que la página no parpadee al abrirse.
   Mientras no se toque el botón, sigue el tema del dispositivo. */
'use strict';
const Tema = (() => {
  const CLAVE = 'zantex-party-tema', noche = matchMedia('(prefers-color-scheme: dark)');
  let elegido = null; try { elegido = localStorage.getItem(CLAVE); } catch { /* sin almacenamiento */ }
  const T = {
    alCambiar: null,
    actual: () => elegido === 'claro' || elegido === 'oscuro' ? elegido : noche.matches ? 'oscuro' : 'claro',
    alternar() { elegido = T.actual() === 'oscuro' ? 'claro' : 'oscuro'; try { localStorage.setItem(CLAVE, elegido); } catch { /* vale solo para esta visita */ } poner(); }
  };
  function poner() {
    document.documentElement.dataset.tema = T.actual();
    document.querySelector('meta[name="theme-color"]').content = T.actual() === 'oscuro' ? '#1f1816' : '#e9e1e5';
    T.alCambiar?.();
  }
  noche.addEventListener('change', poner);
  addEventListener('storage', e => { if (e.key === CLAVE) { elegido = e.newValue; poner(); } }); // las demás pestañas, como la de la tele
  poner(); return T;
})();
