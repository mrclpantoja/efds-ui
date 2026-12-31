/** O `#` do endereço como texto (sem o `#`, decodificado). */
export function readHash(): string {
  const raw = location.hash.slice(1);
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

/**
 * Troca o `#` sem rolar a página nem criar entrada no histórico. Preserva `history.state` (os
 * roteadores guardam a página nele).
 */
export function writeHash(value: string): void {
  if (readHash() === value) return;
  history.replaceState(history.state, '', `#${encodeURIComponent(value)}`);
}
