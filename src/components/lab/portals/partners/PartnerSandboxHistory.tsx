import { useEffect, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { buscarEmBlocos } from '@/lib/buscarEmBlocos'
import type { SandboxCheck } from '@/lib/partnerSandboxChecks'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { RefreshCw } from 'lucide-react'
import { SandboxOrderSimulation, sandboxStageLabel } from './SandboxOrderSimulation'

type Run = { id: string; protocolo_parceiro: string; created_at: string; aprovado: boolean; checks: SandboxCheck[] }
type Order = { id: string; protocolo_parceiro: string; created_at: string; updated_at: string; status: string }

export function PartnerSandboxHistory({ companyId, partnerId, revision, canSimulate = false }: { companyId: string; partnerId?: string; revision: number; canSimulate?: boolean }) {
  const [runs, setRuns] = useState<Run[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [error, setError] = useState('')
  const [refresh, setRefresh] = useState(0)
  const [page, setPage] = useState(1)
  useEffect(() => {
    let cancelled = false
    setPage(1); setRuns([]); setOrders([])
    void (async () => {
      try {
        const since = new Date(Date.now() - 30 * 86400000).toISOString()
        const [r, o] = await Promise.all([
          buscarEmBlocos<Run>((start, end) => {
            let q = supabase.from('partner_sandbox_runs').select('id,protocolo_parceiro,created_at,aprovado,checks').eq('company_id', companyId).gte('created_at', since).order('created_at', { ascending: false }).order('id').range(start, end)
            if (partnerId) q = q.eq('partner_id', partnerId)
            return q as unknown as PromiseLike<{ data: Run[] | null; error: unknown }>
          }, { chave: row => row.id, tela: 'Resultados da homologação' }),
          buscarEmBlocos<Order>((start, end) => {
            let q = supabase.from('partner_sandbox_orders').select('id,protocolo_parceiro,created_at,updated_at,status').eq('company_id', companyId).gte('created_at', since).order('created_at', { ascending: false }).order('id').range(start, end)
            if (partnerId) q = q.eq('partner_id', partnerId)
            return q
          }, { chave: row => row.id, tela: 'Pedidos da homologação' }),
        ])
        if (!cancelled) { setRuns(r.linhas); setOrders(o.linhas); setError('') }
      } catch { if (!cancelled) setError('Não foi possível carregar o histórico de homologação.') }
    })()
    return () => { cancelled = true }
  }, [companyId, partnerId, revision, refresh])
  return <section className="space-y-3">
    <div className="flex items-center justify-between"><div><h2 className="text-lg font-semibold">Histórico de homologação</h2><p className="text-xs text-muted-foreground">Últimos 30 dias · {orders.length} pedido(s) fictício(s) · {runs.length} teste(s) executado(s)</p></div><Button variant="ghost" size="icon" aria-label="Atualizar histórico" onClick={() => setRefresh(n => n + 1)}><RefreshCw className="h-4 w-4" /></Button></div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {!error && !runs.length && <p className="rounded-lg border bg-muted/30 p-4 text-sm text-muted-foreground">Nenhum teste completo registrado neste período. Receber um pedido não significa que todas as verificações foram aprovadas.</p>}
    {runs.slice((page - 1) * 10, page * 10).map(run => <details key={run.id} className="rounded-xl border bg-card p-4"><summary className="cursor-pointer text-sm"><Badge variant={run.aprovado ? 'default' : 'destructive'} className="mr-2">{run.aprovado ? 'Verificações aprovadas' : 'Verificações com falha'}</Badge><span className="break-all font-mono text-xs">{run.protocolo_parceiro}</span><span className="ml-2 text-xs text-muted-foreground">{new Date(run.created_at).toLocaleString('pt-BR')}</span></summary><ul className="mt-3 space-y-2 text-sm">{run.checks.map(check => <li key={check.name}><strong>{check.ok ? '✓' : '×'} {check.name} {check.http ? `(${check.http})` : ''}</strong><p className="text-muted-foreground">{check.detail}</p></li>)}</ul></details>)}
    {runs.length > 10 && <div className="flex items-center justify-end gap-2"><Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(n => n - 1)}>Anterior</Button><span className="text-xs">{page} / {Math.ceil(runs.length / 10)}</span><Button variant="outline" size="sm" disabled={page * 10 >= runs.length} onClick={() => setPage(n => n + 1)}>Próxima</Button></div>}
    {orders.length > 0 && <details className="rounded-xl border bg-card p-4"><summary className="cursor-pointer text-sm font-medium">Pedidos fictícios recebidos ({orders.length})</summary><div className="mt-3 max-h-96 overflow-auto"><table className="w-full text-left text-xs"><thead><tr><th className="py-2 pr-3">Protocolo do parceiro</th><th className="py-2 pr-3">Recebido em</th><th className="py-2 pr-3">Estado</th><th className="py-2 pr-3">Atualizado em</th>{canSimulate && <th className="py-2">Simulação</th>}</tr></thead><tbody>{orders.map(o => <tr key={o.id} className="border-t"><td className="break-all py-2 pr-3 font-mono">{o.protocolo_parceiro}</td><td className="py-2 pr-3">{new Date(o.created_at).toLocaleString('pt-BR')}</td><td className="py-2 pr-3">{sandboxStageLabel(o.status)}</td><td className="py-2 pr-3">{new Date(o.updated_at).toLocaleString('pt-BR')}</td>{canSimulate && <td className="py-2"><SandboxOrderSimulation companyId={companyId} order={o} onUpdated={() => setRefresh(n => n + 1)} /></td>}</tr>)}</tbody></table></div></details>}
  </section>
}