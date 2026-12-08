import { afterEach, describe, expect, it } from 'vitest';
import { prepararImpressaoLaudo } from './laudoImpressaoBrowser';

afterEach(() => document.body.replaceChildren());

describe('documento isolado de impressão do laudo', () => {
  it('leva somente o laudo, sem os elementos da tela', async () => {
    const source = document.createElement('div');
    source.innerHTML = '<div class="laudo-page">Resultado 88 mg/dL</div>';
    document.body.innerHTML = '<div>Conteúdo da recepção</div>';
    const frame = await prepararImpressaoLaudo(source);
    expect(frame.contentDocument?.body.textContent).toBe('Resultado 88 mg/dL');
    expect(document.body.classList.contains('printing-laudo')).toBe(false);
  });
  it('preserva todas as folhas e os valores sem criar outra folha', async () => {
    const source = document.createElement('div');
    source.innerHTML = '<div class="laudo-print-wrapper"><div class="laudo-page">88 mg/dL</div><div class="laudo-page">5,4 %</div></div>';
    const frame = await prepararImpressaoLaudo(source);
    expect(frame.contentDocument?.querySelectorAll('.laudo-page').length).toBe(2);
    expect(frame.contentDocument?.body.textContent).toBe('88 mg/dL5,4 %');
  });
});