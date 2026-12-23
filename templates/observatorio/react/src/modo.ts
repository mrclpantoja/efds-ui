/** Modo claro ou escuro guardado neste navegador, na mesma chave da versão HTML (assets/tema.js). */
const CHAVE = 'observatorio-modo';

export const modoEscuro = () => document.documentElement.dataset.mode === 'dark';

export function aplicarModo(escuro: boolean) {
  document.documentElement.dataset.mode = escuro ? 'dark' : 'light';
  try {
    localStorage.setItem(CHAVE, escuro ? 'dark' : 'light');
  } catch {
    // Sem armazenamento (janela privada, bloqueio): a escolha vale só nesta página.
  }
}

export function aplicarModoGuardado() {
  try {
    if (localStorage.getItem(CHAVE) === 'dark') document.documentElement.dataset.mode = 'dark';
  } catch {
    // Sem armazenamento: fica o modo claro.
  }
}
