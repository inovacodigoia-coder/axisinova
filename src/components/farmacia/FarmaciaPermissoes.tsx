import { useAuth } from '@/context/AuthContext'
import { useFarmaciaFuncoes } from '@/hooks/useFarmaciaFuncoes'
import { Checkbox } from '@/components/ui/checkbox'
import { FarmaciaFuncoesPanel } from './FarmaciaFuncoesPanel'

export function FarmaciaPermissoes({ values, onChange, companyId: explicitCompany }: { values: string[]; onChange: (values: string[]) => void; companyId?: string }) {
  const { user } = useAuth()
  const companyId = explicitCompany || user?.companyId
  const { data } = useFarmaciaFuncoes(companyId)
  const ativas = data?.funcoes.filter(f => f.ativo) || []
  if (!data || (!data.gerenciar && ativas.length === 0)) return null
  return <section className="space-y-3 border-t border-border py-4" aria-label="Permissões de gestão multi-farmácia">
    {ativas.length > 0 && <>
      <h3 className="text-xs font-semibold text-foreground uppercase tracking-wide">Farmácia – Gestão Multi-Farmácia</h3>
      <div className="grid gap-3 sm:grid-cols-2">{ativas.map(f => <label key={f.codigo} className="flex items-start gap-2 text-sm text-foreground">
        <Checkbox checked={values.includes(f.codigo)} onCheckedChange={checked => onChange(checked === true ? [...values.filter(c => c !== f.codigo), f.codigo] : values.filter(c => c !== f.codigo))} />
        <span className="min-w-0 break-words">{f.nome}</span>
      </label>)}</div>
    </>}
    {data.gerenciar && companyId && <FarmaciaFuncoesPanel companyId={companyId} />}
  </section>
}
