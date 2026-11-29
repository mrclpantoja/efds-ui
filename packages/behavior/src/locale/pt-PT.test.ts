import { afterEach, describe, expect, it } from 'vitest';
import {
  defaultMessages,
  format,
  getLocale,
  getMessages,
  resetLocale,
  resetMessages,
} from '../core/config';
import { defaultFilesTexts } from '../files/texts';
import { configure } from '../setup';
import { describeColumnFilter } from '../core/filter-text';
import { formatCurrency, formatDate } from '../core/format';
import { cellText, toCell } from '../export/model';
import { LOCALE_PT_PT, messagesPtPT } from './pt-PT';

const plain = (text: string) =>
  text.replace(new RegExp(`[${String.fromCharCode(160)}${String.fromCharCode(8239)}]`, 'g'), ' ');
const tokens = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

afterEach(() => {
  resetLocale();
  resetMessages();
});

describe('pt-PT (experimental)', () => {
  it('só traz chaves que existem no conjunto padrão e preserva os {marcadores}', () => {
    const base = { ...defaultMessages, ...defaultFilesTexts } as unknown as Record<string, string>;
    for (const [key, text] of Object.entries(messagesPtPT)) {
      expect(base[key], `chave desconhecida: ${key}`).toBeTypeOf('string');
      expect(tokens(text as string), key).toEqual(tokens(base[key] as string));
    }
  });

  it('usa o registo europeu: ecrã, ficheiro, guardar, eliminar, palavra-passe, carregar', () => {
    const pt = messagesPtPT as Record<string, string>;
    expect(pt.viewerFullscreen).toBe('Ecrã inteiro');
    expect(pt.viewerDownload).toBe('Descarregar');
    expect(pt.submitSuccess).toBe('Guardado');
    expect(pt.treeMenuDelete).toBe('Eliminar');
    expect(pt.passwordShow).toBe('Mostrar palavra-passe');
    expect(pt.uploadSending).toBe('A carregar {percent}%');
    expect(pt.filesLabel).toBe('Gestor de ficheiros');
    expect(pt.filesTrash).toBe('Reciclagem');
  });

  it('não sobra gerúndio brasileiro nem "arquivo", "salvar" ou "excluir" nos textos', () => {
    const texts = Object.values(messagesPtPT) as string[];
    const joined = texts.join('\n');
    expect(joined).not.toMatch(/\b(arquivos?|salv\w+|exclu\w+|lixeira|senha|celular)\b/i);
    expect(joined).not.toMatch(/\b(Carregando|Enviando|Buscando|Salvando)\b/);
  });

  it('configure aplica locale e mensagens; sem ele o pt-BR segue intacto', () => {
    expect(getLocale()).toBe('pt-BR');
    expect(getMessages().viewerFullscreen).toBe('Tela cheia');
    configure({ locale: LOCALE_PT_PT, messages: messagesPtPT });
    expect(getLocale()).toBe('pt-PT');
    expect(getMessages().viewerFullscreen).toBe('Ecrã inteiro');
    expect(format(getMessages().uploadSending, { percent: 40 })).toBe('A carregar 40%');
    // O que não foi traduzido continua o padrão.
    expect(getMessages().dateToday).toBe('Hoje');
    resetLocale();
    resetMessages();
    expect(getMessages().viewerFullscreen).toBe('Tela cheia');
  });

  describe('moeda e datas por locale', () => {
    it('pt-BR continua em real; pt-PT passa ao euro', () => {
      expect(plain(formatCurrency(1280.5))).toBe('R$ 1.280,50');
      configure({ locale: 'pt-PT' });
      const euro = plain(formatCurrency(1280.5));
      expect(euro).toContain('€');
      expect(euro).not.toContain('R$');
      // Moeda escolhida pelo autor vence o padrão do locale.
      expect(plain(formatCurrency(10, { currency: 'USD' }))).toContain('US$');
    });

    it('datas continuam dd/mm/aaaa', () => {
      configure({ locale: 'pt-PT' });
      expect(formatDate('2026-03-15')).toBe('15/03/2026');
    });

    it('chip do filtro por coluna usa o euro em pt-PT', () => {
      expect(describeColumnFilter({ gte: '100' }, { type: 'currency' })).toContain('R$');
      configure({ locale: 'pt-PT' });
      const text = describeColumnFilter({ gte: '100' }, { type: 'currency' });
      expect(text).toContain('€');
      expect(text).not.toContain('R$');
    });

    it('exportação (vista do PDF) escreve o euro depois do valor', () => {
      const cell = toCell(1234.5, 'currency');
      expect(cellText(cell, 'currency', 'view')).toMatch(/^R\$ 1\.234,50$/);
      expect(cellText(toCell(-5, 'currency'), 'currency', 'view', 'pt-PT')).toMatch(/^-5,00 €$/);
      expect(cellText(cell, 'currency', 'view', 'pt-PT')).toMatch(/€$/);
      // CSV não leva símbolo em nenhum locale.
      expect(cellText(cell, 'currency', 'csv', 'pt-PT')).not.toMatch(/€|R\$/);
    });
  });
});
