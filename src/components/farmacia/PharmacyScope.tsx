import { createContext, useContext, useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import { useCompanyContext } from '@/context/CompanyContext'
import { supabase } from '@/integrations/supabase/client'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Pill } from 'lucide-react'

export interface Pharmacy { id: string; nome: string; subtipo: 'central' | 'unidade' }
interface Scope { active: Pharmacy | null; pharmacies: Pharmacy[]; canDispense: boolean }
const Context = createContext<Scope>({ active: null, pharmacies: [], canDispense: false })
export const usePharmacyScope = () => useContext(Context)
export function PharmacyScope() {
  const { user } = useAuth()
  const { canAccess, activeProfile, activeSector } = useCompanyContext()
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>([])
  const [selected, setSelected] = useState('')
  const [canDispense, setCanDispense] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    let alive = true
    setLoading(true); setPharmacies([]); setError(''); setCanDispense(false)
    supabase.rpc('farmacia_contexto').then(({ data, error: failure }) => {
      if (!alive) return
      if (failure) setError(failure.message)
      else {
        const ctx = data as unknown as { farmacias: Pharmacy[]; dispensar: boolean }
        setPharmacies(ctx.farmacias || [])
        setSelected(current => ctx.farmacias?.some(f => f.id === current) ? current : ctx.farmacias?.[0]?.id || '')
        setCanDispense(!!ctx.dispensar)
      }
      setLoading(false)
    })
    return () => { alive = false }
  }, [user?.id, user?.companyId, activeProfile?.id, activeSector?.id, retry])
  const active = pharmacies.find(f => f.id === selected) || null
  if (loading) return <p role="status" className="py-8 text-muted-foreground">Carregando farmácias…</p>
  if (error) return <div role="alert" className="space-y-3"><p className="text-destructive">Não foi possível carregar as farmácias: {error}</p><Button variant="outline" onClick={() => setRetry(n => n + 1)}>Tentar novamente</Button></div>
  if (!canAccess('pharmacy', 'view') || !active) return <div className="py-10 space-y-2"><h1 className="text-xl font-semibold">Farmácia</h1><p className="text-muted-foreground">Seu acesso não possui uma farmácia ativa vinculada. Solicite o vínculo ao administrador da empresa.</p></div>
  return <Context.Provider value={{ active, pharmacies, canDispense: canDispense && (canAccess('pharmacy', 'edit') || canAccess('pharmacy', 'approve')) }}>
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3 border-b border-border pb-4">
        <Pill className="h-5 w-5 text-primary" />
        {pharmacies.length > 1 ? <div className="flex flex-wrap items-center gap-3"><Label htmlFor="pharmacy-active">Farmácia ativa</Label><Select value={selected} onValueChange={setSelected}><SelectTrigger id="pharmacy-active" className="w-full sm:w-72"><SelectValue /></SelectTrigger><SelectContent>{pharmacies.map(f => <SelectItem key={f.id} value={f.id}>{f.nome}</SelectItem>)}</SelectContent></Select></div> : <h2 className="font-semibold">{active.nome}</h2>}
        <span className="text-xs text-muted-foreground">{active.subtipo === 'central' ? 'Central' : 'Unidade'}</span>
      </div>
      <div key={active.id}><Outlet /></div>
    </div>
  </Context.Provider>
}
