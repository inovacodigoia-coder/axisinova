import { useEffect, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'

export function PharmacyAssignments({ companyId, value, onChange, disabled = false }: { companyId?: string | null; value: string[]; onChange: (ids: string[]) => void; disabled?: boolean }) {
  const [rows, setRows] = useState<{ id: string; name: string }[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    let alive = true
    setRows([]); setError('')
    if (companyId) supabase.from('company_sectors').select('id,name').eq('company_id', companyId).eq('tipo', 'farmacia').eq('is_active', true).order('name').then(({ data, error }) => {
      if (alive) { setRows(data || []); setError(error?.message || '') }
    })
    return () => { alive = false }
  }, [companyId])
  return <fieldset disabled={disabled} className="space-y-3 border-t border-border pt-4"><legend className="text-sm font-semibold pt-4">Farmácias vinculadas</legend>
    {error && <p role="alert" className="text-sm text-destructive">Não foi possível carregar as farmácias.</p>}
    {rows.map(f => <div key={f.id} className="flex items-center gap-2"><Checkbox id={`pharmacy-${f.id}`} disabled={disabled} checked={value.includes(f.id)} onCheckedChange={checked => onChange(checked ? [...value, f.id] : value.filter(id => id !== f.id))} /><Label htmlFor={`pharmacy-${f.id}`}>{f.name}</Label></div>)}
    {!error && !rows.length && <p className="text-sm text-muted-foreground">Nenhuma farmácia ativa disponível.</p>}
  </fieldset>
}
