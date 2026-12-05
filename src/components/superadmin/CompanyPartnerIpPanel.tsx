import { useCallback, useEffect, useId, useState } from 'react'
import { Eye, Plus, RefreshCw, ShieldCheck, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/integrations/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog'

type Mode = 'desligado' | 'monitorar' | 'bloquear'
interface Entry { id: string; rede: string; rotulo: string; ativo: boolean; justificativa: string | null; created_at: string; created_by: string | null }
interface Panel { modo: Mode; ips: Entry[]; monitor: number; bloqueados: number; legacy_until: string | null }
const modeNames: Record<Mode, string> = { desligado: 'Desligado', monitorar: 'Monitorar', bloquear: 'Bloquear' }

export function CompanyPartnerIpPanel({ companyId }: { companyId: string }) {
  const { user } = useAuth()
  const prefix = useId()
  const [panel, setPanel] = useState<Panel | null>(null)
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [rede, setRede] = useState('')
  const [rotulo, setRotulo] = useState('')
  const [justificativa, setJustificativa] = useState('')
  const [confirmar, setConfirmar] = useState(false)
  const [confirmation, setConfirmation] = useState<{ title: string; description: string; action: () => Promise<void> } | null>(null)
  const isSuper = user?.role === 'super_admin'
  const load = useCallback(async () => {
    if (!isSuper) return
    setLoading(true)
    setError('')
    const { data, error: failure } = await supabase.rpc('partner_api_ip_painel', { _company_id: companyId })
    if (failure) { setPanel(null); setError('Não foi possível carregar a restrição de IP.'); }
    else setPanel(data as unknown as Panel)
    setLoading(false)
  }, [companyId, isSuper])
  useEffect(() => { setPanel(null); void load() }, [load])
  const execute = async (action: () => Promise<void>) => {
    setBusy(true)
    try { await action(); await load(); toast.success('Configuração de IP atualizada.'); }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Não foi possível salvar a configuração.'); }
    finally { setBusy(false) }
  }
  const changeMode = async (mode: Mode) => {
    const { error } = await supabase.rpc('partner_api_ip_modo', { _company_id: companyId, _modo: mode })
    if (error) throw new Error(error.message)
  }
  const add = async () => {
    const { error } = await supabase.rpc('partner_api_ip_salvar', { _company_id: companyId, _rede: rede.trim(), _rotulo: rotulo.trim(), _confirmar: confirmar, _justificativa: justificativa.trim() || undefined })
    if (error) throw new Error(error.message)
    setRede(''); setRotulo(''); setConfirmar(false); setJustificativa('')
  }
  const remove = async (entry: Entry) => {
    const { error } = await supabase.rpc('partner_api_ip_remover', { _company_id: companyId, _id: entry.id })
    if (error) throw new Error(error.message)
  }
  const toggle = async (entry: Entry, ativo: boolean) => {
    const { error } = await supabase.rpc('partner_api_ip_salvar', { _company_id: companyId, _id: entry.id, _rede: entry.rede, _rotulo: entry.rotulo, _confirmar: true, _justificativa: entry.justificativa || undefined, _ativo: ativo })
    if (error) throw new Error(error.message)
  }
  if (!isSuper) return null
  const broad = rede.includes('.') && rede.includes('/') && Number(rede.split('/')[1]) < 24
  return (
    <section className="space-y-4 border-t border-border pt-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h3 className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck className="h-4 w-4 text-primary" /> Restrição de IP — API de Parceiros</h3><p className="mt-1 text-xs text-muted-foreground">Antes de bloquear, monitore alguns dias. Login e equipamentos não são afetados.</p></div>
        <Button variant="ghost" size="icon" title="Atualizar restrição de IP" aria-label="Atualizar restrição de IP" disabled={loading || busy} onClick={() => void load()}><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /></Button>
      </div>
      {error && <div role="alert" className="text-sm text-destructive">{error}</div>}
      {loading && !panel && <p className="text-sm text-muted-foreground">Carregando restrição de IP…</p>}
      {panel && <>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1"><Label htmlFor={`${prefix}-mode`}>Estado</Label><Select value={panel.modo} disabled={busy || loading} onValueChange={value => {
            const mode = value as Mode
            if (mode === 'bloquear') setConfirmation({ title: 'Bloquear IPs fora da lista?', description: 'Somente IPs ativos cadastrados poderão usar a API de parceiros desta empresa. Os equipamentos continuarão conectados.', action: () => changeMode(mode) })
            else void execute(() => changeMode(mode))
          }}><SelectTrigger id={`${prefix}-mode`}><SelectValue /></SelectTrigger><SelectContent>{(Object.keys(modeNames) as Mode[]).map(mode => <SelectItem key={mode} value={mode} disabled={mode === 'bloquear' && !panel.ips.some(i => i.ativo)}>{modeNames[mode]}</SelectItem>)}</SelectContent></Select></div>
          <div><p className="text-xs text-muted-foreground">Fora da lista · últimos 7 dias</p><p className="mt-2 flex items-center gap-2 text-lg font-semibold"><Eye className="h-4 w-4 text-muted-foreground" /> {panel.monitor} <span className="text-xs font-normal text-muted-foreground">monitoradas</span></p></div>
          <div><p className="text-xs text-muted-foreground">Recusas · últimos 7 dias</p><p className="mt-2 text-lg font-semibold">{panel.bloqueados} <span className="text-xs font-normal text-muted-foreground">bloqueadas</span></p></div>
        </div>
        <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="border-b border-border text-muted-foreground"><tr><th className="py-2 pr-3 font-medium">IP / faixa</th><th className="py-2 pr-3 font-medium">Rótulo</th><th className="py-2 pr-3 font-medium">Cadastro</th><th className="py-2 font-medium">Ativo</th><th className="w-10" /></tr></thead><tbody>
          {panel.ips.map(entry => <tr key={entry.id} className="border-b border-border"><td className="py-2 pr-3 font-mono">{entry.rede}</td><td className="max-w-48 break-words py-2 pr-3">{entry.rotulo}</td><td className="py-2 pr-3 text-muted-foreground">{new Date(entry.created_at).toLocaleDateString('pt-BR')}</td><td className="py-2"><Switch aria-label={`IP ativo: ${entry.rotulo}`} checked={entry.ativo} disabled={busy} onCheckedChange={value => void execute(() => toggle(entry, value))} /></td><td className="py-2"><Button size="icon" variant="ghost" disabled={busy} title={`Remover ${entry.rotulo}`} aria-label={`Remover ${entry.rotulo}`} onClick={() => setConfirmation({title:'Remover IP permitido?',description:`Remover ${entry.rotulo} (${entry.rede})? Se for o último IP ativo, o bloqueio será desligado. O histórico será preservado.`,action:() => remove(entry)})}><Trash2 className="h-4 w-4 text-destructive" /></Button></td></tr>)}
          {!panel.ips.length && <tr><td colSpan={5} className="py-4 text-muted-foreground">Nenhum IP cadastrado. Acesso sem restrição de IP.</td></tr>}
        </tbody></table></div>
        <form onSubmit={e => { e.preventDefault(); void execute(add) }} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-1"><Label htmlFor={`${prefix}-ip`}>IP público ou CIDR</Label><Input id={`${prefix}-ip`} value={rede} onChange={e => {setRede(e.target.value);setConfirmar(false)}} placeholder="203.0.113.10 ou 203.0.113.0/24" required disabled={busy} /></div><div className="space-y-1"><Label htmlFor={`${prefix}-label`}>Rótulo</Label><Input id={`${prefix}-label`} value={rotulo} onChange={e => setRotulo(e.target.value)} placeholder="Hospital / equipe de integração" maxLength={120} required disabled={busy} /></div></div>
          {broad && <div className="space-y-2"><Label htmlFor={`${prefix}-reason`}>Justificativa da faixa maior que /24</Label><Textarea id={`${prefix}-reason`} value={justificativa} onChange={e => setJustificativa(e.target.value)} minLength={10} required disabled={busy} /><div className="flex items-center gap-2"><Checkbox id={`${prefix}-confirm`} checked={confirmar} onCheckedChange={value => setConfirmar(value === true)} /><Label htmlFor={`${prefix}-confirm`}>Confirmo a liberação desta faixa ampla</Label></div></div>}
          <div className="flex items-center justify-between gap-3"><p className="text-xs text-muted-foreground">{panel.ips.length}/50 entradas · mudanças aplicadas sem cache</p><Button type="submit" size="sm" disabled={busy || panel.ips.length >= 50 || (broad && !confirmar)} className="gap-1"><Plus className="h-4 w-4" /> Adicionar IP</Button></div>
        </form>
        {panel.legacy_until && <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3"><p className="text-xs text-muted-foreground">Transição global de tokens de parceiros até {new Date(panel.legacy_until).toLocaleString('pt-BR')}. Equipamentos não entram nesta janela.</p><Button variant="outline" size="sm" disabled={busy} onClick={() => setConfirmation({title:'Encerrar a transição de tokens?',description:'Tokens antigos de todos os parceiros deixarão de funcionar. Eles deverão obter um token novo. Equipamentos não serão afetados.',action:async() => {const {error} = await supabase.rpc('partner_api_token_transicao',{_iniciar:false});if(error) throw new Error(error.message)}})}>Encerrar transição</Button></div>}
      </>}
      <AlertDialog open={!!confirmation} onOpenChange={open => {if(!open && !busy) setConfirmation(null)}}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{confirmation?.title}</AlertDialogTitle><AlertDialogDescription>{confirmation?.description}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel><AlertDialogAction disabled={busy} onClick={e => {e.preventDefault();const current=confirmation;if(current) void execute(current.action).finally(() => setConfirmation(null))}}>Confirmar</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
    </section>
  )
}
