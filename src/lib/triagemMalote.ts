// Regras do malote da Triagem Lab (T02). A gravação e as recusas definitivas são do banco (triagem_malote_*);
// aqui ficam só os avisos que pedem confirmação e a apresentação.
import { imprimirEtiquetas, servidorImpressaoAtivo, TIPOS_DOCUMENTO, type DadosEtiqueta } from '@/lib/impressaoLocal'

export type StatusMalote = 'aberto' | 'fechado' | 'em_transito' | 'recebido' | 'recebido_divergencia' | 'cancelado'
export const STATUS_MALOTE: Record<StatusMalote, string> = {
  aberto: 'Aberto', fechado: 'Fechado', em_transito: 'Em trânsito', recebido: 'Recebido',
  recebido_divergencia: 'Recebido com divergência', cancelado: 'Cancelado',
}
export const STATUS_TUBO: Record<string, string> = { no_malote: 'No malote', recebido: 'Recebido', faltante: 'Faltante', removido: 'Removido' }

export interface Condicao { id: string; nome: string; temp_min: number | null; temp_max: number | null; cor: string }
export type TipoCondicao = 'ambiente' | 'refrigerado' | 'congelado' | null

const norm = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

/** Qual estabilidade usar, pelo nome da condição (Ambiente / Refrigerado / Congelado). */
export function tipoCondicao(nome: unknown): TipoCondicao {
  const n = norm(nome)
  if (n.includes('congel')) return 'congelado'
  if (n.includes('refrig') || n.includes('gelad')) return 'refrigerado'
  if (n.includes('ambient')) return 'ambiente'
  return null
}

export function temperaturaForaDaFaixa(temp: number, c: Pick<Condicao, 'temp_min' | 'temp_max'>): boolean {
  return (c.temp_min != null && temp < Number(c.temp_min)) || (c.temp_max != null && temp > Number(c.temp_max))
}

export interface Estabilidade { estab_ambiente_h?: number | null; estab_refrigerado_h?: number | null; estab_congelado_h?: number | null }

/** Horas de estabilidade na condição: o exame sobrescreve o material; vale a menor entre os exames do tubo. */
export function horasEstabilidade(tipo: TipoCondicao, material: Estabilidade | null, exames: Estabilidade[]): number | null {
  if (!tipo) return null
  const campo = `estab_${tipo}_h` as keyof Estabilidade
  const doExame = exames.map(e => e?.[campo]).filter((v): v is number => v != null && Number(v) > 0).map(Number)
  if (doExame.length) return Math.min(...doExame)
  const m = material?.[campo]
  return m != null && Number(m) > 0 ? Number(m) : null
}

/** Aviso de estabilidade: amarelo passou de 80%, vermelho passou de 100%. */
export function avisoEstabilidade(coletadoEm: string | null, horas: number | null, agora = Date.now()): 'amarelo' | 'vermelho' | null {
  if (!coletadoEm || !horas) return null
  const t = new Date(coletadoEm).getTime()
  if (Number.isNaN(t)) return null
  const pct = (agora - t) / (horas * 3_600_000)
  if (pct > 1) return 'vermelho'
  if (pct > 0.8) return 'amarelo'
  return null
}

/** Próximo horário de saída da rota (os horários são os do cliente; sem horário = null). */
export function proximaSaida(horarios: string[], dias: number[] | null, agora = new Date()): Date | null {
  const hs = [...(horarios || [])].filter(h => /^\d{2}:\d{2}$/.test(h)).sort()
  if (!hs.length) return null
  for (let d = 0; d < 8; d++) {
    const dia = new Date(agora); dia.setDate(agora.getDate() + d)
    if (dias?.length && !dias.includes(dia.getDay())) continue
    for (const h of hs) {
      const [hh, mm] = h.split(':').map(Number)
      const c = new Date(dia); c.setHours(hh, mm, 0, 0)
      if (c.getTime() > agora.getTime()) return c
    }
  }
  return null
}

export function tempoDesde(iso: string | null | undefined, agora = Date.now()): string {
  if (!iso) return '—'
  const min = Math.max(0, Math.floor((agora - new Date(iso).getTime()) / 60_000))
  if (min < 60) return `${min} min`
  const h = Math.floor(min / 60)
  return h < 48 ? `${h} h ${min % 60} min` : `${Math.floor(h / 24)} d ${h % 24} h`
}

export const fmtDataHora = (iso: string | null | undefined) => iso
  ? new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' })
  : '—'

export interface MaloteEtiqueta {
  numero: number; origem: string; destino: string; rota: string | null; saida_prevista: string | null
  condicao: string; tubos: number; fechado_em: string | null
}

/** Etiqueta do malote: código de barras = "MAL" + nº, na impressora das etiquetas de tubo. */
export function dadosEtiquetaMalote(m: MaloteEtiqueta, laboratorio?: string | null): DadosEtiqueta {
  const codigo = `MAL${m.numero}`
  return {
    codigoAmostra: codigo,
    codigoAlfanumerico: codigo,
    paciente: `MALOTE Nº ${m.numero} · ${m.origem} → ${m.destino}`.toUpperCase(),
    tipoAmostra: `${m.condicao} · ${m.tubos} tubo(s)`,
    painel: [m.rota || 'Avulso', m.saida_prevista ? fmtDataHora(m.saida_prevista).slice(-5) : null].filter(Boolean).join(' '),
    dataHora: `Fechado ${fmtDataHora(m.fechado_em)}`,
    laboratorio: laboratorio || undefined,
    fimPedido: true,
  }
}

export async function imprimirEtiquetaMalote(m: MaloteEtiqueta, laboratorio?: string | null): Promise<string> {
  if (!(await servidorImpressaoAtivo())) {
    throw new Error('Servidor de Impressão AisAxius não está aberto. Abra o programa na bandeja do Windows e tente de novo.')
  }
  const r = await imprimirEtiquetas(TIPOS_DOCUMENTO.etiquetaCliente, [dadosEtiquetaMalote(m, laboratorio)])
  return r.mensagem || `Etiqueta do malote Nº ${m.numero} enviada para impressão`
}
