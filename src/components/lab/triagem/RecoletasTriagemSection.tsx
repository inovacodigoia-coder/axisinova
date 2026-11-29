import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, RotateCw } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/context/AuthContext'
import { useCompanyContext } from '@/context/CompanyContext'
import { useTriagemT04Ativo } from '@/hooks/useTriagemT04'
import { t04Rpc, type TuboTriagemT04 } from '@/lib/triagemT04'
import { buscarEmBlocos } from '@/lib/buscarEmBlocos'
import { supabase } from '@/integrations/supabase/client'
import { fmtDataHora } from '@/lib/triagemMalote'
import { erroTexto } from './MalotesTab'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

export function RecoletasTriagemSection() {
  const { user } = useAuth()
  const { activeOrigin } = useCompanyContext()
  const ativo = useTriagemT04Ativo()
  const qc = useQueryClient()
  const [unidade, setUnidade] = useState('')
  const [horarios, setHorarios] = useState<Record<string, string>>({})
  const [salvando, setSalvando] = useState<string | null>(null)
  const unidades = useQuery({ queryKey: ['triagem-t04-unidades', user?.companyId], enabled: ativo.data === true,
    queryFn: () => t04Rpc<{ id: string; nome: string }[]>('triagem_t04_unidades') })
  useEffect(() => {
    if (unidade || !unidades.data?.length) return
    setUnidade(unidades.data.find(u => u.id === activeOrigin?.id)?.id || unidades.data[0].id)
  }, [unidades.data, activeOrigin?.id, unidade])
  const fila = useQuery({ queryKey: ['triagem-t04-recoletas', user?.companyId, unidade], enabled: ativo.data === true && !!unidade,
    refetchOnWindowFocus: true, staleTime: 10_000,
    queryFn: async () => (await buscarEmBlocos<TuboTriagemT04>((de, ate) => (supabase as any)
      .rpc('triagem_t04_recoletas', { p_origem: unidade }).range(de, ate), { tela: 'Recoletas' })).linhas })
  const executar = async (t: TuboTriagemT04, coleta: boolean) => {
    if (salvando) return
    setSalvando(t.id)
    try {
      if (coleta) {
        const date = new Date(horarios[t.id] || '')
        if (Number.isNaN(date.getTime())) throw new Error('Informe o horário da nova coleta.')
        await t04Rpc('triagem_t04_coletar', { p_tubo: t.id, p_data: date.toISOString() })
      } else await t04Rpc('triagem_t04_avisar', { p_tubo: t.id, p_avisado: !t.paciente_avisado_em })
      await qc.invalidateQueries({ queryKey: ['triagem-t04-recoletas'] })
      await qc.invalidateQueries({ queryKey: ['attendance_orders'] })
      toast.success(coleta ? 'Recoleta registrada.' : 'Contato com o paciente atualizado.')
    } catch (e) { toast.error(erroTexto(e)) } finally { setSalvando(null) }
  }
  if (ativo.data !== true || !unidades.data?.length) return null
  return <section className="space-y-3 border-y border-border py-4">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <h2 className="text-lg font-semibold">Recoletas ({fila.data?.length ?? '…'})</h2>
      <div className="flex items-end gap-2">
        <div className="w-64 max-w-full"><Label>Unidade de origem</Label>
          <Select value={unidade} onValueChange={setUnidade}><SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{unidades.data.map(u => <SelectItem key={u.id} value={u.id}>{u.nome}</SelectItem>)}</SelectContent></Select></div>
        <Button size="icon" variant="outline" aria-label="Atualizar recoletas" title="Atualizar recoletas" onClick={() => void fila.refetch()}><RotateCw className="h-4 w-4" /></Button>
      </div>
    </div>
    {fila.isError && <p className="text-sm text-destructive">{erroTexto(fila.error)}</p>}
    {!fila.isLoading && !fila.data?.length && <p className="text-sm text-muted-foreground">Nenhuma recoleta pendente nesta unidade.</p>}
    {(fila.data || []).map(t => <div key={t.id} className="grid gap-3 border-t border-border py-3 md:grid-cols-[1fr_1fr_auto]">
      <div className="min-w-0 space-y-1"><Badge variant="destructive">RECOLETA</Badge>
        <p className="font-semibold break-words">{t.dados_tubo?.paciente}</p>
        <p className="text-sm font-mono">{t.dados_tubo?.pedido} · {t.codigo_alfanumerico}</p>
        <p className="text-sm">{t.motivo_texto}</p>
        <p className="text-xs text-muted-foreground">{(t.dados_tubo?.snapshot || []).map((e: any) => e.name).join(', ')}</p>
      </div>
      <div className="space-y-1"><p className="text-sm font-semibold">Avisar paciente</p>
        <Button size="sm" variant="outline" disabled={!!salvando} onClick={() => void executar(t, false)}>
          {t.paciente_avisado_em && <Check className="mr-2 h-4 w-4" />}Paciente avisado? {t.paciente_avisado_em ? 'Sim' : 'Não'}</Button>
        {t.paciente_avisado_em && <p className="text-xs text-muted-foreground">{t.paciente_avisado_nome} · {fmtDataHora(t.paciente_avisado_em)}</p>}
      </div>
      <div className="space-y-2"><Label htmlFor={`recoleta-${t.id}`}>Horário da nova coleta</Label>
        <Input id={`recoleta-${t.id}`} type="datetime-local" value={horarios[t.id] || ''} onChange={e => setHorarios(p => ({ ...p, [t.id]: e.target.value }))} />
        <Button disabled={!!salvando || !horarios[t.id]} onClick={() => void executar(t, true)}>Registrar recoleta</Button>
      </div>
    </div>)}
  </section>
}