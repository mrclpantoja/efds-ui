/* Modo claro ou escuro guardado neste navegador. No <head> sem defer: vale antes do primeiro desenho. */
(function () {
  'use strict';
  try {
    if (localStorage.getItem('observatorio-modo') === 'dark') {
      document.documentElement.setAttribute('data-mode', 'dark');
    }
  } catch {
    // Sem armazenamento (janela privada, bloqueio): fica o modo claro.
  }
})();
