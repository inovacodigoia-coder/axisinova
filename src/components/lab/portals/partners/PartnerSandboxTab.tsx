import { useEffect, useState } from 'react'
import { CheckCircle2, FileDown, FlaskConical, KeyRound, Play, RefreshCw, ShieldAlert, XCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/context/AuthContext'
import { loadPartners, useApiPartners } from '@/stores/apiPartnersStore'
import { fetchSandboxGuideContext, generatePartnerGuideForEnvironment, sandboxRpc, type SandboxGuideContext } from '@/lib/partnerSandboxConfig'
import { sandboxTestClient, type SandboxCheck } from '@/lib/partnerSandboxChecks'
import { mensagemErroFuncao } from '@/lib/erroFuncao'
import { generateSandboxCpfs } from '../../../../../supabase/functions/_shared/partnerSandbox'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction } from '@/components/ui/alert-dialog'
import { PartnerSandboxHistory } from './PartnerSandboxHistory'
import { CredentialRevealCard } from './CredentialRevealCard'
import type { GeneratedCredential } from '@/stores/apiPartnersStore'

export function PartnerSandboxTab() {
  const { user } = useAuth()
  const companyId = user?.companyId || ''
  const partners = useApiPartners()
  const [context, setContext] = useState<SandboxGuideContext | null>(null)
  const [error, setError] = useState('')
  const [partnerId, setPartnerId] = useState('')
  const [examCode, setExamCode] = useState('')
  const [secret, setSecret] = useState('')
  const [busy, setBusy] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [credential, setCredential] = useState<GeneratedCredential | null>(null)
  const [checks, setChecks] = useState<SandboxCheck[]>([])
  const [revision, setRevision] = useState(0)
  const active = partners.filter(p => !p.archivedAt && p.status === 'active')
  const partner = active.find(p => p.id === partnerId)
  const testPartner = partner ? { ...partner, apiAuthorized: partner.sandboxAuthorized === true, credentials: partner.sandboxCredentials?.length ? partner.sandboxCredentials : partner.credentials.filter(c => c.clientId?.startsWith('axis_cid_test_')) } : null
  const ready = context && testPartner ? (() => { try { sandboxTestClient(companyId, context, testPartner); return '' } catch (e) { return e instanceof Error ? e.message : 'Teste indisponível.' } })() : ''
  const cpfs = context?.cpfs || []
  const catalog = context?.catalog || []
  const activeCpfs = cpfs.filter(c => c.ativo).length

  const load = async () => {
    if (!companyId) return
    try { setContext(await fetchSandboxGuideContext(companyId)); setError('') }
    catch { setContext(null); setError('Não foi possível ler a homologação desta empresa.') }
  }
  useEffect(() => {
    let cancelled = false
    setContext(null); setChecks([]); setCredential(null); setSecret(''); setPartnerId(''); setExamCode('')
    if (companyId) void fetchSandboxGuideContext(companyId).then(data => { if (!cancelled) { setContext(data); setError('') } }).catch(() => { if (!cancelled) setError('Não foi possível ler a homologação desta empresa.') })
    return () => { cancelled = true }
  }, [companyId])
  useEffect(() => { if (!partnerId && active[0]) setPartnerId(active[0].id) }, [active, partnerId])
  useEffect(() => { if (!examCode && catalog[0]) setExamCode(catalog[0].code) }, [catalog, examCode])
  const execute = async (run: () => Promise<unknown>) => {
    setBusy(true)
    try { await run(); await load(); toast.success('Homologação atualizada.') }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Não foi possível salvar.') }
    finally { setBusy(false) }
  }
  const run = async () => {
    if (!context || !partner || busy) return
    setBusy(true); setChecks([]); setCredential(null)
    const value = secret
    setSecret('')
    try {
      const { data, error: failed } = await supabase.functions.invoke('partner-homologacao-teste', { body: { partner_id: partner.id, secret: value, exam_code: examCode } })
      if (failed) throw new Error(await mensagemErroFuncao(failed, 'Teste não confirmado. Consulte o histórico antes de repetir.', data))
      setChecks(data.checks || [])
      toast[data.aprovado ? 'success' : 'warning'](data.aprovado ? 'Verificações de homologação aprovadas.' : 'Teste registrado com falhas; confira o resultado.')
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Teste não iniciado.') }
    finally { setBusy(false); setRevision(n => n + 1) }
  }
  const guide = async () => {
    if (!partner) return
    setBusy(true)
    try { await generatePartnerGuideForEnvironment(partner, catalog, true, true); toast.success('Guia de homologação gerado.') }
    catch (e) { toast.error(e instanceof Error ? e.message : 'Não foi possível gerar o guia.') }
    finally { setBusy(false) }
  }
  const generateCredential = async () => {
    if (!partner) return
    setBusy(true); setConfirm(false); setCredential(null); setSecret('')
    try {
      const { data, error: failed } = await supabase.functions.invoke('create-oauth-client', { body: { partner_id: partner.id, name: 'Homologação de parceiros', sandbox: true } })
      if (failed) throw new Error(await mensagemErroFuncao(failed, 'Não foi possível gerar a credencial de homologação.', data))
      setCredential({ method: 'oauth2', clientId: data.client_id, clientSecret: data.client_secret }); setSecret(data.client_secret)
      await loadPartners(companyId)
    } catch (e) { toast.error(e instanceof Error ? e.message : 'Não foi possível gerar a credencial.') }
    finally { setBusy(false) }
  }

  return <div className="space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h1 className="flex items-center gap-2 text-2xl font-bold text-foreground"><FlaskConical className="h-6 w-6 text-primary" /> Homologação</h1><p className="text-sm text-muted-foreground">{user?.companyName} · Testes separados da produção</p></div>
      <Button variant="outline" size="icon" disabled={busy} aria-label="Atualizar homologação" onClick={() => void load()}><RefreshCw className="h-4 w-4" /></Button>
    </div>
    {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    {!context && !error && <p className="text-sm text-muted-foreground">Carregando homologação...</p>}
    {context && <div className="grid gap-3 md:grid-cols-3">
      <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Situação</p><Badge className="mt-2" variant={context.is_sandbox ? 'default' : 'secondary'}>{context.is_sandbox ? 'Homologação ativa' : 'Não ativada'}</Badge></div>
      <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">CPFs de teste ativos</p><p className="mt-1 text-2xl font-bold">{activeCpfs}</p></div>
      <div className="rounded-xl border bg-card p-4"><p className="text-xs text-muted-foreground">Exames de homologação</p><p className="mt-1 text-2xl font-bold">{catalog.length}</p></div>
    </div>}
    {context && !context.is_sandbox && <div className="flex gap-3 rounded-xl border bg-muted/40 p-4 text-sm"><ShieldAlert className="h-5 w-5 shrink-0 text-muted-foreground" /><p>Ativação pelo Super Admin em Gestão de Clientes → Configurações → Integrações → Homologação desta empresa. A produção continua funcionando normalmente.</p></div>}
    {context?.is_sandbox && <>
      <section className="space-y-4 border-b border-border pb-5">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="space-y-1.5"><Label>Parceiro</Label><Select value={partnerId} disabled={busy} onValueChange={value => { setPartnerId(value); setSecret(''); setCredential(null); setChecks([]) }}><SelectTrigger aria-label="Parceiro de homologação"><SelectValue placeholder="Selecione" /></SelectTrigger><SelectContent>{active.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label>Exame do teste</Label><Select value={examCode} disabled={busy} onValueChange={setExamCode}><SelectTrigger aria-label="Exame do teste"><SelectValue placeholder="Selecione" /></SelectTrigger><SelectContent>{catalog.map(e => <SelectItem key={e.code} value={e.code}>{e.code} — {e.name}</SelectItem>)}</SelectContent></Select></div>
          <div className="space-y-1.5"><Label htmlFor="sandbox-secret">Segredo de homologação</Label><Input id="sandbox-secret" type="password" autoComplete="off" disabled={busy || !context.can_manage} value={secret} onChange={e => setSecret(e.target.value)} /></div>
        </div>
        {!active.length && <p className="text-sm text-muted-foreground">Nenhum parceiro ativo. <Link className="text-primary underline" to="/app/portais/parceiros">Cadastrar parceiro</Link></p>}
        {ready && <p className="text-sm text-destructive">{ready}</p>}
        {!context.can_manage && <p className="text-sm text-muted-foreground">Seu acesso pode consultar a homologação; a execução exige permissão administrativa.</p>}
        <div className="flex items-center gap-3"><Switch aria-label="Autorizar parceiro na homologação" checked={partner?.sandboxAuthorized === true} disabled={busy || !context.can_manage || !partner} onCheckedChange={value => void execute(async () => { if (partner) { await sandboxRpc('partner_homologacao_parceiro_autorizar', { _company_id: companyId, _partner_id: partner.id, _ativo: value }); await loadPartners(companyId) } })} /><Label>Autorizado somente na homologação</Label></div>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy || !context.can_manage || !!ready || !partner || !examCode || !secret} onClick={() => void run()}><Play className="mr-2 h-4 w-4" />{busy ? 'Aguarde...' : 'Executar teste completo'}</Button>
          <Button variant="outline" disabled={busy || !partner || !activeCpfs} onClick={() => void guide()}><FileDown className="mr-2 h-4 w-4" />Gerar guia de homologação</Button>
          <Button variant="outline" disabled={busy || !context.can_manage || !partner} onClick={() => setConfirm(true)}><KeyRound className="mr-2 h-4 w-4" />Gerar credencial de homologação</Button>
        </div>
        {credential && <CredentialRevealCard credential={credential} />}
        <p className="text-xs text-muted-foreground">O segredo não fica salvo. Os resultados verificam a API no servidor; a conexão e o IP do parceiro precisam ser conferidos também pelo parceiro.</p>
        {checks.length > 0 && <div className="divide-y rounded-lg border">{checks.map(c => <div key={c.name} className="flex items-start gap-3 p-3 text-sm">{c.ok ? <CheckCircle2 className="h-5 w-5 text-primary" /> : <XCircle className="h-5 w-5 text-destructive" />}<div><p className="font-medium">{c.name}{c.http ? ` · ${c.http}` : ''}</p><p className="text-muted-foreground">{c.detail}</p></div></div>)}</div>}
      </section>
      <section className="space-y-3"><h2 className="text-lg font-semibold">Configurações de teste</h2>
        <div className="flex flex-wrap gap-2"><Button variant="outline" disabled={busy || !context.can_manage} onClick={() => void execute(() => sandboxRpc('partner_homologacao_catalogo_sincronizar', { _company_id: companyId }))}><RefreshCw className="mr-2 h-4 w-4" />Atualizar códigos e nomes do catálogo</Button>
          {cpfs.length < 20 && <Button variant="outline" disabled={busy || !context.can_manage} onClick={() => void execute(async () => { for (const [i, cpf] of generateSandboxCpfs().entries()) if (!cpfs.some(c => c.cpf === cpf)) await sandboxRpc('partner_homologacao_cpf_salvar', { _company_id: companyId, _cpf: cpf, _rotulo: `Paciente Teste ${String(i + 1).padStart(2, '0')}`, _ativo: true }) })}>Cadastrar 20 CPFs fictícios</Button>}
        </div>
        <details className="rounded-lg border bg-card p-4"><summary className="cursor-pointer text-sm font-medium">CPFs fictícios autorizados ({activeCpfs} ativos)</summary><div className="mt-3 max-h-64 overflow-y-auto"><table className="w-full text-left text-xs"><thead><tr><th className="py-2">CPF</th><th>Identificação fictícia</th><th>Ativo</th></tr></thead><tbody>{cpfs.map(c => <tr key={c.cpf} className="border-t"><td className="py-2 font-mono">{c.cpf}</td><td>{c.rotulo}</td><td><Switch aria-label={`CPF ativo: ${c.rotulo}`} disabled={busy || !context.can_manage} checked={c.ativo} onCheckedChange={value => void execute(() => sandboxRpc('partner_homologacao_cpf_salvar', { _company_id: companyId, _cpf: c.cpf, _rotulo: c.rotulo, _ativo: value }))} /></td></tr>)}</tbody></table></div></details>
      </section>
      <PartnerSandboxHistory companyId={companyId} partnerId={partnerId || undefined} revision={revision} canSimulate={user?.role === 'super_admin'} />
    </>}
    <AlertDialog open={confirm} onOpenChange={setConfirm}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Gerar credencial de homologação?</AlertDialogTitle><AlertDialogDescription>Revoga somente a credencial de teste anterior deste parceiro. A credencial de produção não muda. Copie o novo segredo quando ele aparecer.</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => void generateCredential()}>Gerar credencial de teste</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </div>
}
