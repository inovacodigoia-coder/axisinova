import { useCallback, useEffect, useId, useState } from 'react'
import { FlaskConical, Plus, RefreshCw } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog'
import { generateSandboxCpfs } from '../../../supabase/functions/_shared/partnerSandbox'
import { fetchSandboxGuideContext, sandboxRpc, type SandboxGuideContext } from '@/lib/partnerSandboxConfig'

export function CompanySandboxPanel({ companyId, catalogSourceId, catalogSourceName }: {
  companyId: string; catalogSourceId: string; catalogSourceName: string;
}) {
  const { user } = useAuth()
  const id = useId()
  const isSuper = user?.role === 'super_admin'
  const [context, setContext] = useState<SandboxGuideContext | null>(null)
  const [busy, setBusy] = useState(false)
  const [failure, setFailure] = useState('')
  const [cpf, setCpf] = useState('')
  const [label, setLabel] = useState('')
  const [url, setUrl] = useState('')
  const [confirm, setConfirm] = useState<{ title: string; description: string; run: () => Promise<unknown> } | null>(null)
  const load = useCallback(async () => {
    if (!isSuper) return
    try { const data = await fetchSandboxGuideContext(companyId); setContext(data); setUrl(data.base_url || ''); setFailure('') }
    catch (e) { setContext(null); setFailure(e instanceof Error ? e.message : 'Não foi possível carregar a homologação.') }
  }, [companyId, isSuper])
  useEffect(() => { setContext(null); void load() }, [load])
  const execute = async (run: () => Promise<unknown>) => {
    setBusy(true)
    try { await run(); await load(); toast.success('Homologação atualizada.') }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Não foi possível salvar.') }
    finally { setBusy(false); setConfirm(null) }
  }
  if (!isSuper) return null
  return <section className="space-y-4 border-t border-border pt-5">
    <div className="flex items-center justify-between gap-3"><h3 className="flex items-center gap-2 text-sm font-semibold"><FlaskConical className="h-4 w-4 text-primary" /> Homologação de parceiros</h3><Button size="icon" variant="ghost" aria-label="Atualizar homologação" title="Atualizar homologação" disabled={busy} onClick={() => void load()}><RefreshCw className="h-4 w-4" /></Button></div>
    {failure && <p role="alert" className="text-sm text-destructive">{failure}</p>}
    {context && <>
      <div className="flex items-center gap-3"><Switch id={`${id}-sandbox`} checked={context.is_sandbox} disabled={busy} onCheckedChange={value => setConfirm({ title: value ? 'Ativar homologação?' : 'Desativar homologação?', description: 'Ativa ou interrompe somente os testes desta empresa. Produção, equipamentos e credenciais de produção continuam funcionando.', run: () => sandboxRpc('partner_homologacao_configurar', { _company_id: companyId, _ativo: value }) })} /><Label htmlFor={`${id}-sandbox`}>Homologação desta empresa</Label></div>
      {context.is_sandbox && <>
        <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead className="border-b border-border text-muted-foreground"><tr><th className="py-2 font-medium">CPF de teste</th><th className="py-2 font-medium">Identificação fictícia</th><th className="py-2 font-medium">Ativo</th></tr></thead><tbody>{context.cpfs.map(c => <tr key={c.cpf} className="border-b border-border"><td className="py-2 pr-3 font-mono">{c.cpf}</td><td className="break-words py-2 pr-3">{c.rotulo}</td><td><Switch aria-label={`CPF ativo: ${c.rotulo}`} checked={c.ativo} disabled={busy} onCheckedChange={value => void execute(() => sandboxRpc('partner_homologacao_cpf_salvar', { _company_id: companyId, _cpf: c.cpf, _rotulo: c.rotulo, _ativo: value }))} /></td></tr>)}</tbody></table></div>
        <form className="grid gap-3 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); void execute(async () => { await sandboxRpc('partner_homologacao_cpf_salvar', { _company_id: companyId, _cpf: cpf, _rotulo: label, _ativo: true }); setCpf(''); setLabel('') }) }}><div className="space-y-1"><Label htmlFor={`${id}-cpf`}>CPF de teste</Label><Input id={`${id}-cpf`} value={cpf} onChange={e => setCpf(e.target.value)} required maxLength={14} disabled={busy} /></div><div className="space-y-1"><Label htmlFor={`${id}-label`}>Identificação fictícia</Label><Input id={`${id}-label`} value={label} onChange={e => setLabel(e.target.value)} required maxLength={120} disabled={busy} /></div><Button type="submit" disabled={busy} className="gap-2 sm:col-span-2 sm:justify-self-start"><Plus className="h-4 w-4" /> Adicionar CPF de teste</Button></form>
        {context.cpfs.length < 20 && <Button variant="outline" disabled={busy} onClick={() => void execute(async () => { const existentes = new Set(context.cpfs.map(c => c.cpf)); let n = 0; for (const c of generateSandboxCpfs()) { n++; if (!existentes.has(c)) await sandboxRpc('partner_homologacao_cpf_salvar', { _company_id: companyId, _cpf: c, _rotulo: `Paciente Teste ${String(n).padStart(2, '0')}`, _ativo: true }) } })}>Cadastrar os 20 CPFs de teste padrão</Button>}
        <form className="space-y-2" onSubmit={e => { e.preventDefault(); void execute(() => sandboxRpc('partner_homologacao_url_salvar', { _company_id: companyId, _base_url: url })) }}><Label htmlFor={`${id}-url`}>URL base de homologação desta empresa</Label><Input id={`${id}-url`} type="url" value={url} onChange={e => setUrl(e.target.value)} disabled={busy} /><Button variant="outline" type="submit" disabled={busy}>Salvar URL</Button></form>
        <Button variant="outline" disabled={busy} onClick={() => void execute(() => sandboxRpc('partner_homologacao_catalogo_sincronizar', { _company_id: companyId }))}>Atualizar catálogo de homologação desta empresa</Button>
        {context.legacy_sandbox && <Button variant="outline" disabled={busy || !catalogSourceId} onClick={() => setConfirm({ title: 'Copiar catálogo de exames?', description: `Copiar somente códigos e nomes de ${catalogSourceName}, sem alterar a origem nem copiar pacientes. Códigos existentes não serão duplicados.`, run: async () => { const count = await sandboxRpc<number>('partner_sandbox_catalogo_copiar', { _origem_id: catalogSourceId, _sandbox_id: companyId }); toast.success(`${count} exames copiados de ${catalogSourceName}.`) } })}>Copiar catálogo de {catalogSourceName}</Button>}
      </>}
    </>}
    <AlertDialog open={!!confirm} onOpenChange={open => { if (!open && !busy) setConfirm(null) }}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{confirm?.title}</AlertDialogTitle><AlertDialogDescription>{confirm?.description}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel><AlertDialogAction disabled={busy} onClick={e => { e.preventDefault(); if (confirm) void execute(confirm.run) }}>Confirmar</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </section>
}