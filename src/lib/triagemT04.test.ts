import { beforeEach, describe, expect, it, vi } from 'vitest'
const mocks = vi.hoisted(() => ({ conectado: vi.fn(), imprimir: vi.fn(), cadastro: vi.fn() }))
vi.mock('@/lib/impressaoLocal', () => ({ servidorImpressaoAtivo: mocks.conectado, imprimirEtiquetas: mocks.imprimir, TIPOS_DOCUMENTO: { etiquetaCliente: 'etiqueta_cliente' } }))
vi.mock('@/lib/cadastroEtiqueta', () => ({ carregarCadastroEtiqueta: mocks.cadastro }))
import { dadosEtiquetaAliquota, imprimirAliquotas, type TuboTriagemT04 } from './triagemT04'

const catalogo = { exames: [{ id: 'tsh', name: 'TSH', internalCode: 'TSH', workbenchId: 'hormonio' }], bancadas: [{ id: 'hormonio', name: 'Hormônio' }] }
const filho = { codigo_amostra: '1-01-1-1-A1', codigo_alfanumerico: 'GH76DNAC2-A1', exame_ids: ['tsh'], destinos: [{ nome: 'Hormônio' }], triado_em: '2026-11-29T04:00:00Z',
  dados_tubo: { mae: 'GH76DNAC2', paciente: 'PACIENTE FICTÍCIO', pedido: '1-01', material: 'Soro', recipiente: 'Microtubo', exames: [{ id: 'tsh', name: 'TSH', code: 'TSH' }, { id: 'glicose', name: 'Glicose', code: 'GLI' }] } } as TuboTriagemT04
beforeEach(() => { vi.clearAllMocks(); mocks.cadastro.mockResolvedValue(catalogo); mocks.conectado.mockResolvedValue(true); mocks.imprimir.mockResolvedValue({ etiquetas: 1 }) })
describe('Etiqueta secundária da alíquota', () => {
  it('usa o código próprio do filho, mantém o pedido e imprime só TSH', () => {
    expect(dadosEtiquetaAliquota(filho, catalogo)).toMatchObject({ codigoAmostra: '1-01-1-1-A1', codigoAlfanumerico: 'GH76DNAC2-A1', codigoExterno: '1-01', exames: 'TSH', painel: 'Hormônio', paciente: 'PACIENTE FICTÍCIO', tipoAmostra: 'Soro (Microtubo)', laboratorio: 'ALÍQUOTA de GH76DNAC2' })
  })
  it('sem serviço local não envia nem tenta carregar o catálogo', async () => {
    mocks.conectado.mockResolvedValue(false)
    await expect(imprimirAliquotas('teste', [filho])).rejects.toThrow('Nenhuma etiqueta foi enviada')
    expect(mocks.imprimir).not.toHaveBeenCalled(); expect(mocks.cadastro).not.toHaveBeenCalled()
  })
  it('se o catálogo falhar não envia etiqueta com dados incompletos', async () => {
    mocks.cadastro.mockRejectedValue(new Error('Cadastro indisponível'))
    await expect(imprimirAliquotas('teste', [filho])).rejects.toThrow('Cadastro indisponível')
    expect(mocks.imprimir).not.toHaveBeenCalled()
  })
  it('não repete automaticamente quando a resposta da impressão se perde', async () => {
    mocks.imprimir.mockRejectedValue(new Error('Sem confirmação'))
    await expect(imprimirAliquotas('teste', [filho])).rejects.toThrow('Sem confirmação')
    expect(mocks.imprimir).toHaveBeenCalledTimes(1)
  })
})