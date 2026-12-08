import { useState } from 'react'
import { Play } from 'lucide-react'
import { toast } from 'sonner'
import { sandboxRpc } from '@/lib/partnerSandboxConfig'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog'

const stages = [
  ['received', 'Aguardando autorização'], ['collection_done', 'Coleta realizada'],
  ['in_analysis', 'Em análise'], ['ready', 'Pronto'], ['released', 'Liberado'],
  ['completed', 'Concluído'], ['cancelled', 'Cancelado'], ['error', 'Erro'],
] as const
export const sandboxStageLabel = (status: string) => stages.find(([key]) => key === status)?.[1] || status

export function SandboxOrderSimulation({ companyId, order, onUpdated }: {
  companyId: string; order: { id: string; status: string; protocolo_parceiro: string }; onUpdated: () => void;
}) {
  const [target, setTarget] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [busy, setBusy] = useState(false)
  const current = stages.findIndex(([key]) => key === order.status)
  const terminal = ['completed', 'cancelled', 'error'].includes(order.status)
  const options = terminal ? [] : stages.filter(([key], index) =>
    index > current && key !== 'received' && (!['ready', 'released'].includes(order.status) || !['cancelled', 'error'].includes(key)))
  if (!options.length) return null
  const simulate = async () => {
    if (!target || busy) return
    setBusy(true)
    try {
      await sandboxRpc('partner_homologacao_simular_andamento', { _company_id: companyId, _pedido_id: order.id, _status: target })
      toast.success('Andamento fictício atualizado.')
      setTarget(''); setConfirm(false); onUpdated()
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Não foi possível simular o andamento.') }
    finally { setBusy(false) }
  }
  return <>
    <div className="flex min-w-52 items-center gap-2">
      <Select value={target} disabled={busy} onValueChange={setTarget}>
        <SelectTrigger className="h-8 w-40 text-xs" aria-label={`Próximo estado de ${order.protocolo_parceiro}`}><SelectValue placeholder="Selecione o estado" /></SelectTrigger>
        <SelectContent>{options.map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}</SelectContent>
      </Select>
      <Button variant="outline" size="sm" disabled={busy || !target} onClick={() => setConfirm(true)}><Play className="mr-1 h-3 w-3" />Simular andamento</Button>
    </div>
    <AlertDialog open={confirm} onOpenChange={value => { if (!busy) setConfirm(value) }}>
      <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Simular andamento?</AlertDialogTitle>
        <AlertDialogDescription>Pedido fictício {order.protocolo_parceiro}: {sandboxStageLabel(order.status)} → {sandboxStageLabel(target)}. Todos os exames deste pedido terão o mesmo estado. A ação será auditada e não poderá ser desfeita; nenhum atendimento real será alterado.</AlertDialogDescription>
      </AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel><AlertDialogAction disabled={busy} onClick={event => { event.preventDefault(); void simulate() }}>{busy ? 'Aguarde...' : 'Confirmar simulação'}</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
    </AlertDialog>
  </>
}