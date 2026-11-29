import type { HeadersInput } from './request-headers';

/** Configuração global do envio imediato de arquivo (`configure({ upload })`). */
export interface UploadConfig {
  /**
   * Cabeçalhos do envio (ex.: `{ 'X-XSRF-TOKEN': '...' }`); função: lida a cada envio. Só vão para
   * URL de mesma origem. O token de `<meta name="csrf-token">` já é enviado sem configurar nada.
   */
  headers?: HeadersInput;
}

let config: UploadConfig = {};

export function getUploadConfig(): UploadConfig {
  return config;
}

export function setUploadConfig(value: UploadConfig | undefined): void {
  if (value) config = { ...config, ...value };
}

export function resetUploadConfig(): void {
  config = {};
}
