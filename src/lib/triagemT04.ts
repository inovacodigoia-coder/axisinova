import { supabase } from '@/integrations/supabase/client'
import { carregarCadastroEtiqueta, type CadastroEtiqueta } from '@/lib/cadastroEtiqueta'
import { resolvedoresEtiqueta } from '@/lib/tubos'
import { imprimirEtiquetas, servidorImpressaoAtivo, TIPOS_DOCUMENTO, type DadosEtiqueta } from '@/lib/impressaoLocal'

export interface TuboTriagemT04 {
  id: string; order_id: string; codigo_amostra: string; codigo_alfanumerico: string; tubo_indice: number
  resultado: 'aceito' | 'aceito_ressalva' | 'rejeitado'; exame_ids: string[]; destinos: any[]
  aliquota_mae_id: string | null; origem_id: string | null; coletor: any; dados_tubo: any
  malote_tubo_id?: string | null
  motivo_texto: string | null; justificativa: string | null; triado_em: string; triado_por_nome: string | null
  recoleta_estado: 'pendente' | 'realizada' | 'desfeita' | null
  paciente_avisado_em: string | null; paciente_avisado_nome: string | null
}

export async function t04Rpc<T = any>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await (supabase as any).rpc(name, args)
  if (error) throw error
  return data as T
}

/** Only presentation: canonical codes and assignments always come back from the guarded RPC. */
export function dadosEtiquetaAliquota(t: TuboTriagemT04, cadastro: CadastroEtiqueta): DadosEtiqueta {
  const exames = (t.dados_tubo?.exames || []).filter((e: any) => t.exame_ids.includes(String(e.examId || e.id)))
  if (!exames.length || !t.dados_tubo?.mae) throw new Error('Alíquota sem exames ou sem vínculo com o tubo mãe.')
  const resolvedores = resolvedoresEtiqueta(cadastro.exames, cadastro.bancadas)
  return {
    codigoAmostra: t.codigo_amostra, codigoAlfanumerico: t.codigo_alfanumerico,
    codigoExterno: t.dados_tubo.pedido || undefined, paciente: t.dados_tubo.paciente || undefined,
    painel: (t.destinos || []).map(d => d.nome).filter(Boolean).join(' / ') || resolvedores.bancadaDoTubo(exames),
    exames: exames.map(resolvedores.codigoDoExame).join(' '),
    tipoAmostra: `${t.dados_tubo.material || ''} (${t.dados_tubo.recipiente || ''})`,
    laboratorio: `ALÍQUOTA de ${t.dados_tubo.mae}`,
    dataHora: new Date(t.triado_em).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }),
  }
}

/** Reprints are explicit; an uncertain local-server response must never trigger an automatic second job. */
export async function imprimirAliquotas(companyId: string, tubos: TuboTriagemT04[]) {
  if (!await servidorImpressaoAtivo()) throw new Error('Abra o AisAxius para imprimir a etiqueta da alíquota. Nenhuma etiqueta foi enviada.')
  const cadastro = await carregarCadastroEtiqueta(companyId)
  const etiquetas = tubos.map(t => dadosEtiquetaAliquota(t, cadastro))
  if (!etiquetas.length) throw new Error('Nenhuma alíquota selecionada.')
  return imprimirEtiquetas(TIPOS_DOCUMENTO.etiquetaCliente, etiquetas)
}