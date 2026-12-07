import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { supabase } from '@/integrations/supabase/client'
import { usePharmacyScope } from '@/components/farmacia/PharmacyScope'
import { useFarmaciaMulti } from '@/hooks/useFarmaciaMulti'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { AlertTriangle } from 'lucide-react'

const db = supabase as any
export const DOCUMENTOS: [string, string][] = [['receita_legivel', 'Receita legível'], ['documento_foto', 'Documento com foto'], ['sus_ou_cpf', 'Cartão SUS ou CPF'], ['comprovante_residencia', 'Comprovante de residência']]
interface Config { documentos_obrigatorios: string[]; validade_dias: number; validade_continuo_dias: number; nao_padronizado: 'avisar' | 'bloquear'; janela_repeticao_dias: number }
interface Paciente { id: string; nome: string; nascimento: string | null; cpf: string | null; cns: string | null }
interface Med { id: string; nome: string; apresentacao: string | null; unidade: string; controlado: boolean; padronizado: boolean; saldo: number; ultima_dias: number | null }
interface Linha { medicamento_id: string; prescrita: string; dispensada: string; posologia: string }
interface Comprovante { id: string; data: string; farmacia: string; paciente: string; nascimento: string | null; cpf: string | null; prescritor: string; emissao: string; uso_continuo: boolean; terceiro: string | null; atendente: string | null; itens: { nome: string; prescrita: number; dispensada: number; posologia: string | null }[] }
const num = (v: string) => Number(v.replace(',', '.'))
const dataBR = (s: string | null) => s ? new Date(s.length === 10 ? `${s}T12:00:00` : s).toLocaleDateString('pt-BR') : '—'

export default function FarmaciaBalcaoPage() {
  const { active } = usePharmacyScope()
  const { tem, isLoading } = useFarmaciaMulti()
  if (isLoading || !active) return <p role="status" className="text-muted-foreground">Carregando…</p>
  const pode = tem('balcao.dispensar'), conf = tem('balcao.configurar')
  if (!pode && !conf) return <div className="py-10 space-y-2"><h1 className="text-xl font-semibold">Retirada por receita</h1><p className="text-muted-foreground">Esta função não está liberada para o seu perfil.</p></div>
  return <div className="space-y-4">
    <div><h1 className="text-2xl font-bold tracking-tight">Retirada por receita</h1><p className="text-muted-foreground">Confira a receita e os documentos do paciente e registre a entrega no balcão de {active.nome}.</p></div>
    <Tabs defaultValue={pode ? 'nova' : 'config'}>
      <TabsList>{pode && <><TabsTrigger value="nova">Nova retirada</TabsTrigger><TabsTrigger value="lista">Retiradas</TabsTrigger></>}{conf && <TabsTrigger value="config">Configurar</TabsTrigger>}</TabsList>
      {pode && <TabsContent value="nova"><NovaRetirada farmaciaId={active.id} /></TabsContent>}
      {pode && <TabsContent value="lista"><Retiradas farmaciaId={active.id} /></TabsContent>}
      {conf && <TabsContent value="config"><Configurar /></TabsContent>}
    </Tabs>
  </div>
}

function useConfig() {
  const [cfg, setCfg] = useState<Config | null>(null)
  const carregar = useCallback(() => { db.rpc('farmacia_balcao_config_obter').then(({ data, error }: any) => error ? toast.error(error.message) : setCfg(data)) }, [])
  useEffect(carregar, [carregar])
  return { cfg, carregar }
}

function NovaRetirada({ farmaciaId }: { farmaciaId: string }) {
  const { cfg } = useConfig()
  const [paciente, setPaciente] = useState<Paciente | null>(null)
  const [meds, setMeds] = useState<Med[]>([])
  const [receita, setReceita] = useState({ receita_tipo: 'medica', receita_origem: 'sus', receita_emissao: '', uso_continuo: false, prescritor_nome: '', prescritor_conselho: 'CRM', prescritor_numero: '', prescritor_uf: '' })
  const [linhas, setLinhas] = useState<Linha[]>([])
  const [terceiro, setTerceiro] = useState({ terceiro: false, terceiro_nome: '', terceiro_documento: '' })
  const [docs, setDocs] = useState<string[]>([])
  const [salvando, setSalvando] = useState(false)
  const [comprovante, setComprovante] = useState<Comprovante | null>(null)
  useEffect(() => {
    if (!paciente) return setMeds([])
    db.rpc('farmacia_balcao_catalogo', { _farmacia: farmaciaId, _patient: paciente.id }).then(({ data, error }: any) => error ? toast.error(error.message) : setMeds(data || []))
  }, [farmaciaId, paciente])
  const medPorId = useMemo(() => Object.fromEntries(meds.map(m => [m.id, m])), [meds])
  const faltamDocs = (cfg?.documentos_obrigatorios || []).filter(d => !docs.includes(d))
  const limpar = () => { setPaciente(null); setLinhas([]); setDocs([]); setTerceiro({ terceiro: false, terceiro_nome: '', terceiro_documento: '' }); setReceita(r => ({ ...r, receita_emissao: '', uso_continuo: false, prescritor_nome: '', prescritor_numero: '', prescritor_uf: '' })) }
  const finalizar = async () => {
    if (!paciente) return toast.error('Selecione o paciente')
    if (faltamDocs.length) return toast.error('Confira todos os documentos obrigatórios')
    if (!linhas.length) return toast.error('Inclua ao menos um medicamento')
    setSalvando(true)
    const { data, error } = await db.rpc('farmacia_balcao_registrar', { _farmacia: farmaciaId, _dados: { patient_id: paciente.id, ...receita, ...terceiro, documentos: docs, itens: linhas.map(l => ({ medicamento_id: l.medicamento_id, prescrita: num(l.prescrita), dispensada: num(l.dispensada), posologia: l.posologia })) } })
    setSalvando(false)
    if (error) return toast.error(error.message)
    toast.success('Retirada registrada e estoque baixado')
    const c = await db.rpc('farmacia_balcao_comprovante', { _id: data })
    if (!c.error) setComprovante(c.data)
    limpar()
  }
  return <div className="space-y-4">
    <PacienteBusca farmaciaId={farmaciaId} paciente={paciente} onPaciente={setPaciente} />
    {paciente && <>
      <Card><CardHeader><CardTitle className="text-base">Receita</CardTitle></CardHeader><CardContent className="grid gap-3 sm:grid-cols-4">
        <Escolha id="rc-tipo" label="Tipo" value={receita.receita_tipo} onChange={v => setReceita({ ...receita, receita_tipo: v })} opcoes={[['medica', 'Médica'], ['odontologica', 'Odontológica']]} />
        <Escolha id="rc-origem" label="Origem" value={receita.receita_origem} onChange={v => setReceita({ ...receita, receita_origem: v })} opcoes={[['sus', 'SUS'], ['particular', 'Particular'], ['convenio', 'Convênio']]} />
        <div className="space-y-1"><Label htmlFor="rc-emissao">Data de emissão</Label><Input id="rc-emissao" type="date" max={new Date().toISOString().slice(0, 10)} value={receita.receita_emissao} onChange={e => setReceita({ ...receita, receita_emissao: e.target.value })} /></div>
        <div className="flex items-end gap-2 pb-2"><Switch id="rc-continuo" checked={receita.uso_continuo} onCheckedChange={v => setReceita({ ...receita, uso_continuo: v })} /><Label htmlFor="rc-continuo">Uso contínuo</Label></div>
        <div className="space-y-1 sm:col-span-2"><Label htmlFor="rc-presc">Prescritor</Label><Input id="rc-presc" value={receita.prescritor_nome} onChange={e => setReceita({ ...receita, prescritor_nome: e.target.value })} /></div>
        <Escolha id="rc-conselho" label="Conselho" value={receita.prescritor_conselho} onChange={v => setReceita({ ...receita, prescritor_conselho: v })} opcoes={[['CRM', 'CRM'], ['CRO', 'CRO']]} />
        <div className="grid grid-cols-[1fr_70px] gap-2"><div className="space-y-1"><Label htmlFor="rc-num">Número</Label><Input id="rc-num" value={receita.prescritor_numero} onChange={e => setReceita({ ...receita, prescritor_numero: e.target.value })} /></div><div className="space-y-1"><Label htmlFor="rc-uf">UF</Label><Input id="rc-uf" maxLength={2} value={receita.prescritor_uf} onChange={e => setReceita({ ...receita, prescritor_uf: e.target.value.toUpperCase() })} /></div></div>
        {cfg && <p className="sm:col-span-4 text-xs text-muted-foreground">Validade: {cfg.validade_dias} dias ({cfg.validade_continuo_dias} dias para uso contínuo).</p>}
      </CardContent></Card>
      <Itens meds={meds} medPorId={medPorId} linhas={linhas} setLinhas={setLinhas} cfg={cfg} />
      <Card><CardHeader><CardTitle className="text-base">Retirada e documentos</CardTitle></CardHeader><CardContent className="space-y-3">
        <div className="flex items-center gap-2"><Switch id="rt-terceiro" checked={terceiro.terceiro} onCheckedChange={v => setTerceiro({ ...terceiro, terceiro: v })} /><Label htmlFor="rt-terceiro">Retirada por outra pessoa</Label></div>
        {terceiro.terceiro && <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-1"><Label htmlFor="rt-nome">Nome de quem retira</Label><Input id="rt-nome" value={terceiro.terceiro_nome} onChange={e => setTerceiro({ ...terceiro, terceiro_nome: e.target.value })} /></div><div className="space-y-1"><Label htmlFor="rt-doc">Documento de quem retira</Label><Input id="rt-doc" value={terceiro.terceiro_documento} onChange={e => setTerceiro({ ...terceiro, terceiro_documento: e.target.value })} /></div></div>}
        <fieldset className="space-y-2"><legend className="text-sm font-medium">Documentos conferidos</legend>
          {DOCUMENTOS.map(([k, l]) => <div key={k} className="flex items-center gap-2"><Checkbox id={`doc-${k}`} checked={docs.includes(k)} onCheckedChange={v => setDocs(d => v ? [...d, k] : d.filter(x => x !== k))} /><Label htmlFor={`doc-${k}`}>{l}{cfg?.documentos_obrigatorios.includes(k) && ' *'}</Label></div>)}
        </fieldset>
        {faltamDocs.length > 0 && <p className="text-sm text-muted-foreground">* Obrigatórios para finalizar.</p>}
      </CardContent></Card>
      <div className="flex gap-2"><Button onClick={finalizar} disabled={salvando || faltamDocs.length > 0 || !linhas.length}>Finalizar retirada</Button><Button variant="outline" onClick={limpar}>Cancelar</Button></div>
    </>}
    <ComprovanteDialog c={comprovante} onClose={() => setComprovante(null)} />
  </div>
}

function Escolha({ id, label, value, onChange, opcoes }: { id: string; label: string; value: string; onChange: (v: string) => void; opcoes: [string, string][] }) {
  return <div className="space-y-1"><Label htmlFor={id}>{label}</Label><Select value={value} onValueChange={onChange}><SelectTrigger id={id}><SelectValue /></SelectTrigger><SelectContent>{opcoes.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select></div>
}

function PacienteBusca({ farmaciaId, paciente, onPaciente }: { farmaciaId: string; paciente: Paciente | null; onPaciente: (p: Paciente | null) => void }) {
  const [termo, setTermo] = useState(''); const [lista, setLista] = useState<Paciente[] | null>(null)
  const [novo, setNovo] = useState<null | { nome: string; cpf: string; cns: string; nascimento: string; telefone: string; municipio: string }>(null)
  const buscar = async () => {
    const { data, error } = await db.rpc('farmacia_balcao_paciente_buscar', { _farmacia: farmaciaId, _termo: termo })
    if (error) return toast.error(error.message)
    setLista(data || [])
  }
  const criar = async () => {
    if (!novo) return
    const { data, error } = await db.rpc('farmacia_balcao_paciente_criar', { _farmacia: farmaciaId, _dados: novo })
    if (error) return toast.error(error.message)
    toast.success('Paciente cadastrado')
    onPaciente({ id: data, nome: novo.nome, nascimento: novo.nascimento, cpf: null, cns: null }); setNovo(null); setLista(null)
  }
  if (paciente) return <Card><CardContent className="p-4 flex flex-wrap items-center justify-between gap-2"><div><p className="font-medium">{paciente.nome}</p><p className="text-sm text-muted-foreground">Nascimento {dataBR(paciente.nascimento)}{paciente.cpf && ` · CPF ${paciente.cpf}`}{paciente.cns && ` · SUS ${paciente.cns}`}</p></div><Button variant="outline" onClick={() => onPaciente(null)}>Trocar paciente</Button></CardContent></Card>
  return <Card><CardHeader><CardTitle className="text-base">Paciente</CardTitle></CardHeader><CardContent className="space-y-3">
    <form className="flex gap-2" onSubmit={e => { e.preventDefault(); buscar() }}><Input aria-label="Buscar paciente" placeholder="CPF, Cartão SUS ou nome" value={termo} onChange={e => setTermo(e.target.value)} className="max-w-md" /><Button type="submit" disabled={termo.trim().length < 3}>Buscar</Button></form>
    {lista && <div className="space-y-1">{lista.length === 0 && <p className="text-sm text-muted-foreground">Nenhum paciente encontrado.</p>}
      {lista.map(p => <button key={p.id} type="button" onClick={() => onPaciente(p)} className="w-full text-left rounded-md border border-border p-2 hover:bg-muted"><span className="font-medium">{p.nome}</span> <span className="text-sm text-muted-foreground">· {dataBR(p.nascimento)}{p.cpf && ` · CPF ${p.cpf}`}{p.cns && ` · SUS ${p.cns}`}</span></button>)}
      <Button variant="outline" size="sm" onClick={() => setNovo({ nome: '', cpf: /^\d{11}$/.test(termo.replace(/\D/g, '')) ? termo : '', cns: '', nascimento: '', telefone: '', municipio: '' })}>Cadastro rápido</Button></div>}
    <Dialog open={!!novo} onOpenChange={o => !o && setNovo(null)}><DialogContent><DialogHeader><DialogTitle>Cadastro rápido do paciente</DialogTitle></DialogHeader>
      {novo && <div className="grid gap-3 sm:grid-cols-2">{([['nome', 'Nome completo', 'text'], ['cpf', 'CPF', 'text'], ['cns', 'Cartão SUS', 'text'], ['nascimento', 'Data de nascimento', 'date'], ['telefone', 'Telefone', 'tel'], ['municipio', 'Município', 'text']] as const).map(([k, l, t]) =>
        <div key={k} className={`space-y-1 ${k === 'nome' ? 'sm:col-span-2' : ''}`}><Label htmlFor={`np-${k}`}>{l}</Label><Input id={`np-${k}`} type={t} value={novo[k]} onChange={e => setNovo({ ...novo, [k]: e.target.value })} /></div>)}
        <p className="sm:col-span-2 text-xs text-muted-foreground">Informe CPF ou Cartão SUS. Se já existir no cadastro, use a busca.</p></div>}
      <DialogFooter><Button variant="outline" onClick={() => setNovo(null)}>Voltar</Button><Button onClick={criar}>Cadastrar</Button></DialogFooter></DialogContent></Dialog>
  </CardContent></Card>
}

function Itens({ meds, medPorId, linhas, setLinhas, cfg }: { meds: Med[]; medPorId: Record<string, Med>; linhas: Linha[]; setLinhas: (f: (l: Linha[]) => Linha[]) => void; cfg: Config | null }) {
  const [sel, setSel] = useState('')
  const disponiveis = meds.filter(m => !linhas.some(l => l.medicamento_id === m.id))
  const set = (i: number, k: keyof Linha, v: string) => setLinhas(ls => ls.map((l, j) => j === i ? { ...l, [k]: v } : l))
  return <Card><CardHeader><CardTitle className="text-base">Medicamentos</CardTitle></CardHeader><CardContent className="space-y-3">
    <div className="flex gap-2 items-end"><div className="space-y-1 flex-1 max-w-md"><Label htmlFor="it-med">Medicamento do catálogo</Label><Select value={sel} onValueChange={setSel}><SelectTrigger id="it-med"><SelectValue placeholder="Selecione" /></SelectTrigger><SelectContent>{disponiveis.map(m => <SelectItem key={m.id} value={m.id}>{m.nome}{m.apresentacao ? ` ${m.apresentacao}` : ''} — saldo {m.saldo}</SelectItem>)}</SelectContent></Select></div>
      <Button variant="outline" disabled={!sel} onClick={() => { setLinhas(ls => [...ls, { medicamento_id: sel, prescrita: '', dispensada: '', posologia: '' }]); setSel('') }}>Adicionar</Button></div>
    {linhas.length > 0 && <Table><TableHeader><TableRow><TableHead>Medicamento</TableHead><TableHead className="text-right">Saldo</TableHead><TableHead className="w-28">Prescrita</TableHead><TableHead className="w-28">Dispensada</TableHead><TableHead>Posologia</TableHead><TableHead /></TableRow></TableHeader>
      <TableBody>{linhas.map((l, i) => { const m = medPorId[l.medicamento_id]; const d = num(l.dispensada), p = num(l.prescrita)
        const avisos: string[] = []
        if (m?.controlado) avisos.push('Dispensação de controlados exige fluxo específico, indisponível nesta versão')
        if (m && !m.padronizado) avisos.push(cfg?.nao_padronizado === 'bloquear' ? 'Não padronizado (REMUME): bloqueado' : 'Não padronizado (REMUME)')
        if (m && m.ultima_dias != null && cfg && m.ultima_dias < cfg.janela_repeticao_dias) avisos.push(`Última retirada deste item por este paciente há ${m.ultima_dias} dia${m.ultima_dias === 1 ? '' : 's'}`)
        if (m && d > m.saldo) avisos.push(`Acima do saldo da farmácia (${m.saldo})`)
        if (d > 0 && p > 0 && d > p) avisos.push('Dispensada maior que a prescrita')
        return <TableRow key={l.medicamento_id}>
          <TableCell><div className="font-medium">{m?.nome} {m?.apresentacao}</div>{avisos.map(a => <div key={a} className="flex items-center gap-1 text-xs text-warning"><AlertTriangle className="h-3 w-3" />{a}</div>)}</TableCell>
          <TableCell className="text-right tabular-nums">{m?.saldo ?? 0}</TableCell>
          <TableCell><Input aria-label={`Quantidade prescrita de ${m?.nome}`} inputMode="decimal" value={l.prescrita} onChange={e => set(i, 'prescrita', e.target.value)} /></TableCell>
          <TableCell><Input aria-label={`Quantidade dispensada de ${m?.nome}`} inputMode="decimal" value={l.dispensada} onChange={e => set(i, 'dispensada', e.target.value)} /></TableCell>
          <TableCell><Input aria-label={`Posologia de ${m?.nome}`} value={l.posologia} onChange={e => set(i, 'posologia', e.target.value)} /></TableCell>
          <TableCell><Button size="sm" variant="ghost" onClick={() => setLinhas(ls => ls.filter((_, j) => j !== i))}>Remover</Button></TableCell>
        </TableRow> })}</TableBody></Table>}
  </CardContent></Card>
}

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!))
function imprimir(c: Comprovante) {
  const w = window.open('', '_blank', 'width=720,height=900'); if (!w) return toast.error('Permita janelas para imprimir')
  w.document.write(`<html><head><title>Comprovante de retirada</title><style>body{font-family:Arial,sans-serif;font-size:12px;margin:24px}h1{font-size:16px}table{width:100%;border-collapse:collapse}td,th{border:1px solid #999;padding:4px;text-align:left}.ass{margin-top:48px;border-top:1px solid #000;width:60%;padding-top:4px}</style></head><body>
  <h1>Comprovante de retirada — ${esc(c.farmacia)}</h1><p>${esc(new Date(c.data).toLocaleString('pt-BR'))} · Nº ${esc(c.id.slice(0, 8).toUpperCase())}</p>
  <p><b>Paciente:</b> ${esc(c.paciente)} · Nasc. ${esc(dataBR(c.nascimento))}${c.cpf ? ` · CPF ${esc(c.cpf)}` : ''}</p>
  <p><b>Prescritor:</b> ${esc(c.prescritor)} · Emissão ${esc(dataBR(c.emissao))}${c.uso_continuo ? ' · Uso contínuo' : ''}</p>
  ${c.terceiro ? `<p><b>Retirado por:</b> ${esc(c.terceiro)}</p>` : ''}
  <table><tr><th>Medicamento</th><th>Prescrita</th><th>Dispensada</th><th>Posologia</th></tr>${c.itens.map(i => `<tr><td>${esc(i.nome)}</td><td>${esc(i.prescrita)}</td><td>${esc(i.dispensada)}</td><td>${esc(i.posologia || '')}</td></tr>`).join('')}</table>
  <p>Atendente: ${esc(c.atendente || '')}</p><div class="ass">Assinatura de quem retirou</div></body></html>`)
  w.document.close(); w.focus(); w.print()
}

function ComprovanteDialog({ c, onClose }: { c: Comprovante | null; onClose: () => void }) {
  return <Dialog open={!!c} onOpenChange={o => !o && onClose()}><DialogContent><DialogHeader><DialogTitle>Comprovante de retirada</DialogTitle></DialogHeader>
    {c && <div className="space-y-2 text-sm"><p><b>{c.paciente}</b> · {c.farmacia}</p><p>{c.prescritor}</p>{c.terceiro && <p>Retirado por {c.terceiro}</p>}
      <ul className="list-disc pl-5">{c.itens.map(i => <li key={i.nome}>{i.nome}: {i.dispensada} de {i.prescrita}</li>)}</ul></div>}
    <DialogFooter><Button variant="outline" onClick={onClose}>Fechar</Button><Button onClick={() => c && imprimir(c)}>Imprimir comprovante</Button></DialogFooter></DialogContent></Dialog>
}

interface Retirada { id: string; created_at: string; prescritor_nome: string; terceiro: boolean; farmacia_balcao_itens: { nome: string; quantidade_dispensada: number }[] }
function Retiradas({ farmaciaId }: { farmaciaId: string }) {
  const [lista, setLista] = useState<Retirada[]>([]); const [c, setC] = useState<Comprovante | null>(null)
  useEffect(() => {
    db.from('farmacia_balcao_retiradas').select('id,created_at,prescritor_nome,terceiro,farmacia_balcao_itens(nome,quantidade_dispensada)').eq('farmacia_id', farmaciaId).order('created_at', { ascending: false }).limit(200)
      .then(({ data, error }: any) => error ? toast.error(error.message) : setLista(data || []))
  }, [farmaciaId])
  const abrir = async (id: string) => { const { data, error } = await db.rpc('farmacia_balcao_comprovante', { _id: id }); if (error) return toast.error(error.message); setC(data) }
  return <div className="space-y-2"><p className="text-sm text-muted-foreground">Últimas 200 retiradas desta farmácia.</p>
    <Card><Table><TableHeader><TableRow><TableHead>Data/hora</TableHead><TableHead>Itens</TableHead><TableHead>Prescritor</TableHead><TableHead /></TableRow></TableHeader>
      <TableBody>{lista.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-6">Nenhuma retirada.</TableCell></TableRow>}
        {lista.map(r => <TableRow key={r.id}><TableCell className="text-sm whitespace-nowrap">{new Date(r.created_at).toLocaleString('pt-BR')}</TableCell><TableCell className="text-sm">{r.farmacia_balcao_itens.map(i => `${i.nome}: ${i.quantidade_dispensada}`).join('; ')}{r.terceiro && <Badge variant="outline" className="ml-2">Terceiro</Badge>}</TableCell><TableCell className="text-sm">{r.prescritor_nome}</TableCell><TableCell className="text-right"><Button size="sm" variant="outline" onClick={() => abrir(r.id)}>Comprovante</Button></TableCell></TableRow>)}
      </TableBody></Table></Card>
    <ComprovanteDialog c={c} onClose={() => setC(null)} /></div>
}

function Configurar() {
  const { cfg, carregar } = useConfig()
  const [f, setF] = useState<Config | null>(null)
  useEffect(() => { if (cfg) setF(cfg) }, [cfg])
  if (!f) return <p role="status" className="text-muted-foreground">Carregando…</p>
  const salvar = async () => {
    const { error } = await db.rpc('farmacia_balcao_config_salvar', { _dados: f })
    if (error) return toast.error(error.message)
    toast.success('Configuração salva'); carregar()
  }
  const n = (k: 'validade_dias' | 'validade_continuo_dias' | 'janela_repeticao_dias', l: string) => <div className="space-y-1"><Label htmlFor={`cf-${k}`}>{l}</Label><Input id={`cf-${k}`} type="number" min={0} value={f[k]} onChange={e => setF({ ...f, [k]: Number(e.target.value) })} /></div>
  return <Card><CardContent className="p-6 space-y-4 max-w-xl">
    <fieldset className="space-y-2"><legend className="text-sm font-medium">Documentos obrigatórios</legend>
      {DOCUMENTOS.map(([k, l]) => <div key={k} className="flex items-center gap-2"><Checkbox id={`cf-doc-${k}`} checked={f.documentos_obrigatorios.includes(k)} onCheckedChange={v => setF({ ...f, documentos_obrigatorios: v ? [...f.documentos_obrigatorios, k] : f.documentos_obrigatorios.filter(x => x !== k) })} /><Label htmlFor={`cf-doc-${k}`}>{l}</Label></div>)}</fieldset>
    <div className="grid gap-3 sm:grid-cols-3">{n('validade_dias', 'Validade da receita (dias)')}{n('validade_continuo_dias', 'Validade uso contínuo (dias)')}{n('janela_repeticao_dias', 'Alerta de repetição (dias)')}</div>
    <Escolha id="cf-np" label="Item não padronizado (REMUME)" value={f.nao_padronizado} onChange={v => setF({ ...f, nao_padronizado: v as Config['nao_padronizado'] })} opcoes={[['avisar', 'Apenas avisar'], ['bloquear', 'Bloquear']]} />
    <Button onClick={salvar}>Salvar configuração</Button>
  </CardContent></Card>
}
