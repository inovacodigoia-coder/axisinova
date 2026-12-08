import { afterEach, describe, expect, it, vi } from 'vitest';
import { medirDivisoesLaudo } from './laudoPaginacao';

afterEach(() => { vi.restoreAllMocks(); document.body.replaceChildren(); });

function documentWithHeights(heights: number[]) {
  const root = document.createElement('div');
  const page = document.createElement('div');
  page.className = 'laudo-page';
  const body = document.createElement('div');
  body.className = 'laudo-body';
  heights.forEach(height => {
    const exam = document.createElement('div');
    exam.dataset.height = String(height);
    body.appendChild(exam);
  });
  page.appendChild(body);
  root.appendChild(page);
  document.body.appendChild(root);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    // 400 px account for identity, margins and the full stamp/footer.
    const height = 400 + Array.from(this.querySelectorAll<HTMLElement>('[data-height]')).reduce((sum, node) => sum + Number(node.dataset.height), 0);
    return { width: 794, height, top: 0, bottom: height, left: 0, right: 794, x: 0, y: 0, toJSON: () => ({}) };
  });
  return root;
}

describe('paginação do laudo com espaço para o carimbo', () => {
  it('move o último exame quando as referências longas não deixam espaço para o rodapé', () => {
    const root = documentWithHeights([180, 180, 300, 200]);
    expect(medirDivisoesLaudo(root)).toEqual([[3, 1]]);
    expect(root.querySelector('.laudo-body')?.children.length).toBe(4);
  });
  it('mantém os exames juntos quando cabe o rodapé inteiro', () => {
    expect(medirDivisoesLaudo(documentWithHeights([180, 180, 200]))).toEqual([[3]]);
  });
  it('mantém TGO, TGP, ureia e creatinina juntos sem um limite estimado de 470 px', () => {
    expect(medirDivisoesLaudo(documentWithHeights([200, 200, 100, 100]))).toEqual([[4]]);
  });
  it('não cria uma folha vazia quando um único exame excede a folha', () => {
    expect(medirDivisoesLaudo(documentWithHeights([1400]))).toEqual([[1]]);
  });
});