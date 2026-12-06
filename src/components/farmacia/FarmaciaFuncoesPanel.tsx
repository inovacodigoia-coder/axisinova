import { useState } from 'react'
import { RefreshCw, Pill } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { ACTION_LABELS } from '@/types/permissions.types'
import { useFarmaciaFuncoes } from '@/hooks/useFarmaciaFuncoes'

export function FarmaciaFuncoesPanel({ companyId }: { companyId: string }) {
  const { data, isLoading, isError, refetch, definir } = useFarmaciaFuncoes(companyId)
  const [saving, setSaving] = useState(false)
  if (isLoading) return <p className="text-sm text-muted-foreground">Carregando funções da Farmácia...</p>
  if (isError) return <div className="flex items-center gap-2 text-sm text-destructive">Não foi possível consultar as funções.<Button variant="ghost" size="icon" aria-label="Reconsultar funções da Farmácia" onClick={() => void refetch()}><RefreshCw /></Button></div>
  if (!data?.gerenciar) return null

  const mudar = async (codigo: string, ativo: boolean) => {
    setSaving(true)
    try {
      await definir(codigo, ativo)
      toast.success(ativo ? 'Função ativada nesta empresa' : 'Função desativada nesta empresa')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Não foi possível salvar a função')
    } finally { setSaving(false) }
  }
  const renderFuncoes = (ativo: boolean) => data.funcoes.filter(f => f.ativo === ativo).map(f => (
    <div key={f.codigo} className="flex items-center justify-between gap-4 border-b border-border py-3 last:border-0">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-foreground break-words">{f.nome}</p>
        <p className="text-xs text-muted-foreground">{ACTION_LABELS[f.acao]} · {ativo ? 'Ativa' : 'Inativa'}</p>
      </div>
      <Switch className="shrink-0" checked={f.ativo} disabled={saving} aria-label={`Ativar ${f.nome}`} onCheckedChange={v => void mudar(f.codigo, v)} />
    </div>
  ))

  return <section className="space-y-3 border-t border-border pt-4" aria-label="Ativação de funções multi-farmácia">
    <div className="flex items-center gap-2"><Pill className="h-4 w-4 text-primary" /><h3 className="text-sm font-semibold text-foreground">Farmácia – Gestão Multi-Farmácia</h3></div>
    <details open><summary className="cursor-pointer text-sm font-medium text-muted-foreground">Funções inativas / em implantação ({data.funcoes.filter(f => !f.ativo).length})</summary><div className="mt-2">{renderFuncoes(false)}</div></details>
    {data.funcoes.some(f => f.ativo) && <details open><summary className="cursor-pointer text-sm font-medium text-foreground">Funções ativas ({data.funcoes.filter(f => f.ativo).length})</summary><div className="mt-2">{renderFuncoes(true)}</div></details>}
  </section>
}
