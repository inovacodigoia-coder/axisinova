import { describe, expect, it } from 'vitest'
import {
  filtrarMotivosPorTela,
  telasIniciaisPorTipo,
  validarApareceEm,
  type MotivoColeta,
} from './motivosColeta'

const semente = (tipo: string, descricao: string): MotivoColeta => ({
  tipo,
  descricao,
  categoria: null,
  gera_recoleta: tipo === 'rejeitar',
  texto_ressalva: null,
  exige_justificativa: false,
  ativo: true,
  ...telasIniciaisPorTipo(tipo),
})

const motivos = [
  semente('cancelar', 'Jejum inadequado'),
  semente('adiar', 'Insumo indisponível'),
  semente('rejeitar', 'Amostra hemolisada'),
  semente('rejeitar', 'Amostra coagulada'),
  semente('rejeitar', 'Volume insuficiente'),
  semente('rejeitar', 'Sem identificação / identificação ilegível'),
  semente('rejeitar', 'Identificação divergente do pedido'),
  semente('rejeitar', 'Tubo ou material inadequado'),
  semente('rejeitar', 'Vazamento / tubo quebrado'),
  semente('rejeitar', 'Temperatura de transporte fora da faixa'),
  semente('rejeitar', 'Estabilidade vencida'),
  semente('ressalva', 'Hemólise leve'),
  semente('ressalva', 'Lipemia'),
  semente('ressalva', 'Icterícia'),
  semente('ressalva', 'Temperatura fora da faixa em amostra insubstituível'),
  semente('ressalva', 'Estabilidade vencida em amostra insubstituível'),
]

describe('Motivos de Coleta — Aparece em', () => {
  it('no filtro Coleta, os 16 motivos iniciais mostram somente Insumo indisponível e Jejum inadequado', () => {
    expect(filtrarMotivosPorTela(motivos, 'coleta').map(m => m.descricao).sort()).toEqual([
      'Insumo indisponível',
      'Jejum inadequado',
    ])
  })

  it('Volume insuficiente marcado também para Coleta aparece nas duas seções', () => {
    const alterados = motivos.map(m => m.descricao === 'Volume insuficiente' ? { ...m, aparece_coleta: true } : m)
    expect(filtrarMotivosPorTela(alterados, 'coleta').some(m => m.descricao === 'Volume insuficiente')).toBe(true)
    expect(filtrarMotivosPorTela(alterados, 'triagem').some(m => m.descricao === 'Volume insuficiente')).toBe(true)
  })

  it('recusa Coleta em Lipemia, que é Ressalva', () => {
    const lipemia = motivos.find(m => m.descricao === 'Lipemia')!
    expect(validarApareceEm({ ...lipemia, aparece_coleta: true })).toBe('Ressalva só pode ser usada na Triagem Lab')
  })

  it('exige ao menos uma tela e não mostra motivo inativo na consulta operacional', () => {
    expect(validarApareceEm({ tipo: 'rejeitar', aparece_coleta: false, aparece_triagem: false })).toBe('Marque ao menos uma tela em "Aparece em"')
    const inativo = { ...motivos[0], ativo: false }
    expect(filtrarMotivosPorTela([inativo], 'coleta', true)).toEqual([])
  })
})
