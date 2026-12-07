import { useCallback, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { supabase } from '@/integrations/supabase/client'
import { usePharmacyScope } from '@/components/farmacia/PharmacyScope'
import { useFarmaciaMulti } from '@/hooks/useFarmaciaMulti'
import { buscarEmBlocos } from '@/lib/buscarEmBlocos'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

interface Item { id: string; nome: string; categoria?: string; unidade: string; apresentacao?: string | null }
interface SolItem { id: string; item_id: string; quantidade: number; quantidade_aprovada: number | null; almox_itens: { nome: string; unidade: string } | null }
interface Sol { id: string; farmacia_id: string; urgencia: string; observacao: string | null; status: string; created_at: string; motivo: string | null; farmacia_solicitacao_itens: SolItem[] }
interface Mov { id: string; created_at: string; item_id: string; quantidade: number; farmacia_id: string; farmacia_tipo: string | null; farmacia_contraparte_id: string | null; dispensacao_id: string | null; saldo_antes: number | null; saldo_depois: number | null; justificativa: string | null; ator: string; farmacia_solicitacao_id: string | null; farmacia_remessa_id: string | null }

const STATUS: Record<string, string> = { pendente: 'Pendente', aprovada: 'Aprovada', aprovada_parcial: 'Aprovada parcialmente', recusada: 'Recusada', cancelada: 'Cancelada' }
const TIPO: Record<string, string> = { transferencia_enviada: 'Transferência enviada', transferencia_recebida: 'Transferência recebida', dispensacao: 'Dispensação', ajuste: 'Ajuste manual', outro: 'Outro' }
const tipoMov = (m: Mov) => m.farmacia_tipo || (m.dispensacao_id ? 'dispensacao' : 'outro')
const num = (v: string) => { const n = Number(v.replace(',', '.')); return Number.isFinite(n) ? n : NaN }
const dataHora = (s: string) => new Date(s).toLocaleString('pt-BR')

export default function FarmaciaDistribuicaoPage() {
  const { active, pharmacies } = usePharmacyScope()
  const { tem, isLoading } = useFarmaciaMulti()
  const isCentral = active?.subtipo === 'central'
  const nomeFarmacia = useCallback((id: string | null) => pharmacies.find(p => p.id === id)?.nome || '—', [pharmacies])
  if (isLoading || !active) return <p role="status" className="text-muted-foreground">Carregando…</p>
  const abas = [
    (tem('estoque.ver') || tem('alertas.ver') || tem('alertas.configurar') || tem('estoque.ajustar')) && { v: 'estoque', l: 'Estoque' },
    !isCentral && tem('catalogo.ver') && tem('solicitacoes.criar') && { v: 'solicitar', l: 'Solicitar à Central' },
    (tem('solicitacoes.ver') || tem('solicitacoes.criar') || (isCentral && (tem('solicitacoes.aprovar') || tem('solicitacoes.recusar')))) && { v: 'solicitacoes', l: 'Solicitações' },
    isCentral && tem('envio.criar') && { v: 'remessa', l: 'Envio direto' },
    tem('movimentos.ver') && { v: 'movimentos', l: 'Movimentações' },
  ].filter(Boolean) as { v: string; l: string }[]
  if (!abas.length) return <div className="py-10 space-y-2"><h1 className="text-xl font-semibold">Distribuição</h1><p className="text-muted-foreground">Nenhuma função de distribuição está liberada para o seu perfil nesta farmácia.</p></div>
  return (
    <div className="space-y-4">
      <div><h1 className="text-2xl font-bold tracking-tight">Distribuição entre farmácias</h1><p className="text-muted-foreground">{isCentral ? 'Atenda as Unidades e envie remessas a partir da Central.' : 'Peça itens à Central e acompanhe o estoque da sua farmácia.'}</p></div>
      <Tabs defaultValue={abas[0].v}>
        <TabsList className="flex-wrap h-auto">{abas.map(a => <TabsTrigger key={a.v} value={a.v}>{a.l}</TabsTrigger>)}</TabsList>
        {abas.some(a => a.v === 'estoque') && <TabsContent value="estoque"><Estoque farmaciaId={active.id} podeAjustar={tem('estoque.ajustar')} podeMinimo={tem('alertas.configurar')} outras={isCentral && tem('estoque.outras') ? pharmacies : []} /></TabsContent>}
        {abas.some(a => a.v === 'solicitar') && <TabsContent value="solicitar"><Solicitar farmaciaId={active.id} /></TabsContent>}
        {abas.some(a => a.v === 'solicitacoes') && <TabsContent value="solicitacoes"><Solicitacoes isCentral={isCentral} farmaciaId={active.id} nomeFarmacia={nomeFarmacia} unidades={pharmacies.filter(p => p.subtipo === 'unidade')} podeAprovar={isCentral && tem('solicitacoes.aprovar')} podeRecusar={isCentral && tem('solicitacoes.recusar')} podeCancelar={!isCentral && tem('solicitacoes.criar')} /></TabsContent>}
        {abas.some(a => a.v === 'remessa') && <TabsContent value="remessa"><Remessa unidades={pharmacies.filter(p => p.subtipo === 'unidade')} /></TabsContent>}
        {abas.some(a => a.v === 'movimentos') && <TabsContent value="movimentos"><Movimentos farmaciaId={active.id} opcoes={isCentral && tem('estoque.outras') ? pharmacies : [active]} nomeFarmacia={nomeFarmacia} /></TabsContent>}
      </Tabs>
    </div>
  )
}

function useItens() {
  const [itens, setItens] = useState<Item[]>([])
  useEffect(() => { supabase.from('almox_itens').select('id,nome,categoria,unidade').eq('ativo', true).order('nome').then(({ data }) => setItens((data as Item[]) || [])) }, [])
  return itens
}

function ListaItens({ itens, qtd, setQtd, saldo }: { itens: Item[]; qtd: Record<string, string>; setQtd: (f: (q: Record<string, string>) => Record<string, string>) => void; saldo?: Record<string, number> }) {
  const [busca, setBusca] = useState('')
  const filtrados = itens.filter(i => i.nome.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').includes(busca.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')))
  return <div className="space-y-2">
    <Input aria-label="Buscar item" placeholder="Buscar item…" value={busca} onChange={e => setBusca(e.target.value)} className="max-w-sm" />
    <Card className="max-h-[420px] overflow-auto"><Table><TableHeader><TableRow><TableHead>Item</TableHead><TableHead>Apresentação</TableHead><TableHead>Unidade</TableHead>{saldo && <TableHead className="text-right">Saldo Central</TableHead>}<TableHead className="w-32">Quantidade</TableHead></TableRow></TableHeader>
      <TableBody>{filtrados.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-6">Nenhum item.</TableCell></TableRow>}
        {filtrados.map(i => <TableRow key={i.id}><TableCell>{i.nome}</TableCell><TableCell className="text-sm text-muted-foreground">{i.apresentacao || '—'}</TableCell><TableCell className="text-sm">{i.unidade}</TableCell>{saldo && <TableCell className="text-right tabular-nums">{saldo[i.id] ?? 0}</TableCell>}
          <TableCell><Input aria-label={`Quantidade de ${i.nome}`} inputMode="decimal" value={qtd[i.id] || ''} onChange={e => { const v = e.target.value; setQtd(q => ({ ...q, [i.id]: v })) }} /></TableCell></TableRow>)}
      </TableBody></Table></Card>
  </div>
}

const montarItens = (qtd: Record<string, string>) => {
  const lista = Object.entries(qtd).filter(([, v]) => v.trim() !== '').map(([item_id, v]) => ({ item_id, quantidade: num(v) }))
  if (lista.some(l => !(l.quantidade > 0))) { toast.error('Quantidades devem ser maiores que zero'); return null }
  if (!lista.length) { toast.error('Informe a quantidade de ao menos um item'); return null }
  return lista
}

function Solicitar({ farmaciaId }: { farmaciaId: string }) {
  const [itens, setItens] = useState<Item[]>([])
  const [qtd, setQtd] = useState<Record<string, string>>({})
  const [urgencia, setUrgencia] = useState('normal')
  const [obs, setObs] = useState('')
  const [salvando, setSalvando] = useState(false)
  useEffect(() => { supabase.rpc('farmacia_catalogo_solicitacao').then(({ data, error }) => error ? toast.error(error.message) : setItens((data as Item[]) || [])) }, [])
  const enviar = async () => {
    const lista = montarItens(qtd); if (!lista) return
    setSalvando(true)
    const { error } = await supabase.rpc('farmacia_solicitacao_criar', { _farmacia: farmaciaId, _urgencia: urgencia, _observacao: obs, _itens: lista })
    setSalvando(false)
    if (error) return toast.error(error.message)
    toast.success('Solicitação enviada à Central'); setQtd({}); setObs(''); setUrgencia('normal')
  }
  return <div className="space-y-4">
    <ListaItens itens={itens} qtd={qtd} setQtd={setQtd} />
    <div className="grid gap-3 sm:grid-cols-[200px_1fr]">
      <div className="space-y-1"><Label htmlFor="sol-urg">Urgência</Label><Select value={urgencia} onValueChange={setUrgencia}><SelectTrigger id="sol-urg"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="normal">Normal</SelectItem><SelectItem value="urgente">Urgente</SelectItem></SelectContent></Select></div>
      <div className="space-y-1"><Label htmlFor="sol-obs">Observação</Label><Textarea id="sol-obs" value={obs} onChange={e => setObs(e.target.value)} maxLength={1000} rows={2} /></div>
    </div>
    <Button onClick={enviar} disabled={salvando}>Enviar solicitação</Button>
  </div>
}

function Solicitacoes({ isCentral, farmaciaId, nomeFarmacia, unidades, podeAprovar, podeRecusar, podeCancelar }: { isCentral: boolean; farmaciaId: string; nomeFarmacia: (id: string | null) => string; unidades: { id: string; nome: string }[]; podeAprovar: boolean; podeRecusar: boolean; podeCancelar: boolean }) {
  const [lista, setLista] = useState<Sol[]>([])
  const [fUnidade, setFUnidade] = useState('todas'); const [fStatus, setFStatus] = useState('pendente'); const [fUrg, setFUrg] = useState('todas')
  const [aprovando, setAprovando] = useState<Sol | null>(null); const [qtdAprov, setQtdAprov] = useState<Record<string, string>>({})
  const [recusando, setRecusando] = useState<Sol | null>(null); const [motivo, setMotivo] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const carregar = useCallback(async () => {
    const { linhas } = await buscarEmBlocos<Sol>((de, ate) => {
      let q = supabase.from('farmacia_solicitacoes').select('id,farmacia_id,urgencia,observacao,status,created_at,motivo,farmacia_solicitacao_itens(id,item_id,quantidade,quantidade_aprovada,almox_itens(nome,unidade))').order('created_at', { ascending: false }).order('id')
      if (!isCentral) q = q.eq('farmacia_id', farmaciaId); else if (fUnidade !== 'todas') q = q.eq('farmacia_id', fUnidade)
      if (fStatus !== 'todos') q = q.eq('status', fStatus)
      if (fUrg !== 'todas') q = q.eq('urgencia', fUrg)
      return q.range(de, ate) as unknown as PromiseLike<{ data: Sol[] | null; error: unknown }>
    }, { tela: 'Solicitações da farmácia' })
    setLista(linhas)
  }, [isCentral, farmaciaId, fUnidade, fStatus, fUrg])
  useEffect(() => { carregar() }, [carregar])
  const aprovar = async () => {
    if (!aprovando) return
    const itens = aprovando.farmacia_solicitacao_itens.map(i => ({ item_id: i.item_id, quantidade: num(qtdAprov[i.item_id] ?? String(i.quantidade)) }))
    if (itens.some(i => !(i.quantidade >= 0))) return toast.error('Quantidade inválida')
    setOcupado(true)
    const { data, error } = await supabase.rpc('farmacia_solicitacao_aprovar', { _id: aprovando.id, _itens: itens })
    setOcupado(false)
    if (error) return toast.error(error.message)
    toast.success(data === 'aprovada' ? 'Solicitação aprovada e estoque transferido' : 'Aprovada parcialmente e estoque transferido'); setAprovando(null); carregar()
  }
  const recusar = async () => {
    if (!recusando) return
    setOcupado(true)
    const { error } = await supabase.rpc('farmacia_solicitacao_recusar', { _id: recusando.id, _motivo: motivo })
    setOcupado(false)
    if (error) return toast.error(error.message)
    toast.success('Solicitação recusada'); setRecusando(null); setMotivo(''); carregar()
  }
  const cancelar = async (s: Sol) => {
    const { error } = await supabase.rpc('farmacia_solicitacao_cancelar', { _id: s.id })
    if (error) return toast.error(error.message)
    toast.success('Solicitação cancelada'); carregar()
  }
  return <div className="space-y-3">
    <div className="flex flex-wrap gap-3">
      {isCentral && <Filtro label="Unidade" value={fUnidade} onChange={setFUnidade} opcoes={[['todas', 'Todas'], ...unidades.map(u => [u.id, u.nome] as [string, string])]} />}
      <Filtro label="Situação" value={fStatus} onChange={setFStatus} opcoes={[['todos', 'Todas'], ...Object.entries(STATUS)]} />
      <Filtro label="Urgência" value={fUrg} onChange={setFUrg} opcoes={[['todas', 'Todas'], ['normal', 'Normal'], ['urgente', 'Urgente']]} />
    </div>
    <Card><Table><TableHeader><TableRow><TableHead>Data</TableHead>{isCentral && <TableHead>Unidade</TableHead>}<TableHead>Itens</TableHead><TableHead>Urgência</TableHead><TableHead>Situação</TableHead><TableHead /></TableRow></TableHeader>
      <TableBody>{lista.length === 0 && <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground py-6">Nenhuma solicitação.</TableCell></TableRow>}
        {lista.map(s => <TableRow key={s.id}>
          <TableCell className="text-sm whitespace-nowrap">{dataHora(s.created_at)}</TableCell>
          {isCentral && <TableCell>{nomeFarmacia(s.farmacia_id)}</TableCell>}
          <TableCell className="text-sm">{s.farmacia_solicitacao_itens.map(i => <div key={i.id}>{i.almox_itens?.nome}: {i.quantidade}{i.quantidade_aprovada != null && ` → ${i.quantidade_aprovada}`} {i.almox_itens?.unidade}</div>)}{s.observacao && <div className="text-muted-foreground">Obs.: {s.observacao}</div>}{s.motivo && <div className="text-destructive">Motivo: {s.motivo}</div>}</TableCell>
          <TableCell>{s.urgencia === 'urgente' ? <Badge variant="destructive">Urgente</Badge> : 'Normal'}</TableCell>
          <TableCell><Badge variant={s.status === 'pendente' ? 'secondary' : 'outline'}>{STATUS[s.status]}</Badge></TableCell>
          <TableCell className="space-x-2 whitespace-nowrap text-right">{s.status === 'pendente' && <>
            {podeAprovar && <Button size="sm" onClick={() => { setAprovando(s); setQtdAprov({}) }}>Aprovar</Button>}
            {podeRecusar && <Button size="sm" variant="outline" onClick={() => setRecusando(s)}>Recusar</Button>}
            {podeCancelar && <Button size="sm" variant="outline" onClick={() => cancelar(s)}>Cancelar</Button>}
          </>}</TableCell>
        </TableRow>)}
      </TableBody></Table></Card>
    <Dialog open={!!aprovando} onOpenChange={o => !o && setAprovando(null)}><DialogContent><DialogHeader><DialogTitle>Aprovar solicitação — {nomeFarmacia(aprovando?.farmacia_id ?? null)}</DialogTitle></DialogHeader>
      <p className="text-sm text-muted-foreground">Ajuste a quantidade para aprovar parcialmente (0 = não atender o item). O estoque sai da Central e entra na Unidade na hora.</p>
      <div className="space-y-2">{aprovando?.farmacia_solicitacao_itens.map(i => <div key={i.id} className="flex items-center gap-3"><Label htmlFor={`ap-${i.id}`} className="flex-1">{i.almox_itens?.nome} (pedido {i.quantidade})</Label><Input id={`ap-${i.id}`} className="w-28" inputMode="decimal" value={qtdAprov[i.item_id] ?? String(i.quantidade)} onChange={e => { const v = e.target.value; setQtdAprov(q => ({ ...q, [i.item_id]: v })) }} /></div>)}</div>
      <DialogFooter><Button variant="outline" onClick={() => setAprovando(null)}>Voltar</Button><Button onClick={aprovar} disabled={ocupado}>Confirmar aprovação</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={!!recusando} onOpenChange={o => !o && setRecusando(null)}><DialogContent><DialogHeader><DialogTitle>Recusar solicitação</DialogTitle></DialogHeader>
      <Label htmlFor="rec-motivo">Motivo (obrigatório)</Label><Textarea id="rec-motivo" value={motivo} onChange={e => setMotivo(e.target.value)} maxLength={1000} />
      <DialogFooter><Button variant="outline" onClick={() => setRecusando(null)}>Voltar</Button><Button variant="destructive" onClick={recusar} disabled={ocupado || motivo.trim().length < 3}>Recusar</Button></DialogFooter></DialogContent></Dialog>
  </div>
}

function Filtro({ label, value, onChange, opcoes }: { label: string; value: string; onChange: (v: string) => void; opcoes: [string, string][] }) {
  const id = `f-${label}`
  return <div className="space-y-1"><Label htmlFor={id}>{label}</Label><Select value={value} onValueChange={onChange}><SelectTrigger id={id} className="w-48"><SelectValue /></SelectTrigger><SelectContent>{opcoes.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent></Select></div>
}

function useSaldos(farmaciaId: string) {
  const [saldo, setSaldo] = useState<Record<string, number>>({})
  const carregar = useCallback(async () => {
    const { data } = await supabase.from('almox_saldos').select('item_id,quantidade').eq('farmacia_id', farmaciaId)
    setSaldo(Object.fromEntries(((data as { item_id: string; quantidade: number }[]) || []).map(s => [s.item_id, Number(s.quantidade)])))
  }, [farmaciaId])
  useEffect(() => { carregar() }, [carregar])
  return { saldo, carregar }
}

function Remessa({ unidades }: { unidades: { id: string; nome: string }[] }) {
  const { active } = usePharmacyScope()
  const itens = useItens()
  const { saldo, carregar } = useSaldos(active!.id)
  const [destino, setDestino] = useState(''); const [qtd, setQtd] = useState<Record<string, string>>({}); const [obs, setObs] = useState(''); const [ocupado, setOcupado] = useState(false)
  const enviar = async () => {
    if (!destino) return toast.error('Escolha a Unidade de destino')
    const lista = montarItens(qtd); if (!lista) return
    setOcupado(true)
    const { error } = await supabase.rpc('farmacia_remessa_enviar', { _destino: destino, _itens: lista, _observacao: obs })
    setOcupado(false)
    if (error) return toast.error(error.message)
    toast.success('Remessa enviada: estoque já creditado na Unidade'); setQtd({}); setObs(''); carregar()
  }
  return <div className="space-y-4">
    <div className="space-y-1"><Label htmlFor="rem-dest">Unidade de destino</Label><Select value={destino} onValueChange={setDestino}><SelectTrigger id="rem-dest" className="w-72"><SelectValue placeholder="Selecione" /></SelectTrigger><SelectContent>{unidades.map(u => <SelectItem key={u.id} value={u.id}>{u.nome}</SelectItem>)}</SelectContent></Select></div>
    <ListaItens itens={itens} qtd={qtd} setQtd={setQtd} saldo={saldo} />
    <div className="space-y-1"><Label htmlFor="rem-obs">Observação</Label><Textarea id="rem-obs" value={obs} onChange={e => setObs(e.target.value)} maxLength={1000} rows={2} /></div>
    <Button onClick={enviar} disabled={ocupado}>Enviar remessa</Button>
  </div>
}

function Estoque({ farmaciaId, podeAjustar, podeMinimo, outras }: { farmaciaId: string; podeAjustar: boolean; podeMinimo: boolean; outras: { id: string; nome: string }[] }) {
  const [alvo, setAlvo] = useState(farmaciaId)
  const itens = useItens()
  const { saldo, carregar } = useSaldos(alvo)
  const [minimos, setMinimos] = useState<Record<string, number>>({})
  const [soBaixo, setSoBaixo] = useState(false)
  const [ajuste, setAjuste] = useState<Item | null>(null); const [delta, setDelta] = useState(''); const [just, setJust] = useState('')
  const [edMin, setEdMin] = useState<Item | null>(null); const [minVal, setMinVal] = useState('')
  const carregarMin = useCallback(async () => {
    const { data } = await supabase.from('farmacia_estoque_minimo').select('item_id,minimo').eq('farmacia_id', alvo)
    setMinimos(Object.fromEntries(((data as { item_id: string; minimo: number }[]) || []).map(m => [m.item_id, Number(m.minimo)])))
  }, [alvo])
  useEffect(() => { carregarMin() }, [carregarMin])
  const linhas = useMemo(() => itens.filter(i => saldo[i.id] !== undefined || minimos[i.id] !== undefined || podeAjustar || podeMinimo)
    .map(i => ({ ...i, q: saldo[i.id] ?? 0, min: minimos[i.id], baixo: minimos[i.id] !== undefined && minimos[i.id] > 0 && (saldo[i.id] ?? 0) < minimos[i.id] }))
    .filter(l => !soBaixo || l.baixo), [itens, saldo, minimos, soBaixo, podeAjustar, podeMinimo])
  const qtdBaixo = itens.filter(i => minimos[i.id] > 0 && (saldo[i.id] ?? 0) < minimos[i.id]).length
  const salvarAjuste = async () => {
    const d = num(delta)
    if (!ajuste || !Number.isFinite(d) || d === 0) return toast.error('Informe a quantidade (use negativo para saída)')
    const { error } = await supabase.rpc('farmacia_estoque_ajustar', { _farmacia: alvo, _item: ajuste.id, _delta: d, _justificativa: just })
    if (error) return toast.error(error.message)
    toast.success('Ajuste registrado'); setAjuste(null); setDelta(''); setJust(''); carregar()
  }
  const salvarMin = async () => {
    const m = num(minVal)
    if (!edMin || !(m >= 0)) return toast.error('Mínimo inválido')
    const { error } = await supabase.rpc('farmacia_minimo_definir', { _farmacia: alvo, _item: edMin.id, _minimo: m })
    if (error) return toast.error(error.message)
    toast.success('Estoque mínimo salvo'); setEdMin(null); carregarMin()
  }
  return <div className="space-y-3">
    <div className="flex flex-wrap items-end gap-3">
      {outras.length > 1 && <Filtro label="Farmácia" value={alvo} onChange={setAlvo} opcoes={outras.map(o => [o.id, o.nome] as [string, string])} />}
      <Button variant={soBaixo ? 'default' : 'outline'} onClick={() => setSoBaixo(v => !v)}>Estoque baixo ({qtdBaixo})</Button>
    </div>
    <Card><Table><TableHeader><TableRow><TableHead>Item</TableHead><TableHead>Unidade</TableHead><TableHead className="text-right">Saldo</TableHead><TableHead className="text-right">Mínimo</TableHead><TableHead /></TableRow></TableHeader>
      <TableBody>{linhas.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground py-6">Nenhum item em estoque.</TableCell></TableRow>}
        {linhas.map(l => <TableRow key={l.id} className={l.baixo ? 'bg-destructive/5' : ''}>
          <TableCell>{l.nome} {l.baixo && <Badge variant="destructive" className="ml-2">Estoque baixo</Badge>}</TableCell><TableCell className="text-sm">{l.unidade}</TableCell>
          <TableCell className="text-right tabular-nums">{l.q}</TableCell><TableCell className="text-right tabular-nums">{l.min ?? '—'}</TableCell>
          <TableCell className="text-right space-x-2 whitespace-nowrap">{podeMinimo && <Button size="sm" variant="outline" onClick={() => { setEdMin(l); setMinVal(String(l.min ?? '')) }}>Mínimo</Button>}{podeAjustar && <Button size="sm" variant="outline" onClick={() => setAjuste(l)}>Ajustar</Button>}</TableCell>
        </TableRow>)}
      </TableBody></Table></Card>
    <Dialog open={!!ajuste} onOpenChange={o => !o && setAjuste(null)}><DialogContent><DialogHeader><DialogTitle>Ajuste manual — {ajuste?.nome}</DialogTitle></DialogHeader>
      <p className="text-sm text-muted-foreground">Use número positivo para entrada e negativo para saída. Para corrigir um lançamento, faça um novo ajuste (estorno); nada é apagado.</p>
      <Label htmlFor="aj-q">Quantidade</Label><Input id="aj-q" inputMode="decimal" value={delta} onChange={e => setDelta(e.target.value)} />
      <Label htmlFor="aj-j">Justificativa (obrigatória)</Label><Textarea id="aj-j" value={just} onChange={e => setJust(e.target.value)} maxLength={1000} />
      <DialogFooter><Button variant="outline" onClick={() => setAjuste(null)}>Voltar</Button><Button onClick={salvarAjuste} disabled={just.trim().length < 5}>Registrar ajuste</Button></DialogFooter></DialogContent></Dialog>
    <Dialog open={!!edMin} onOpenChange={o => !o && setEdMin(null)}><DialogContent><DialogHeader><DialogTitle>Estoque mínimo — {edMin?.nome}</DialogTitle></DialogHeader>
      <Label htmlFor="min-v">Mínimo</Label><Input id="min-v" inputMode="decimal" value={minVal} onChange={e => setMinVal(e.target.value)} />
      <DialogFooter><Button variant="outline" onClick={() => setEdMin(null)}>Voltar</Button><Button onClick={salvarMin}>Salvar</Button></DialogFooter></DialogContent></Dialog>
  </div>
}

function Movimentos({ farmaciaId, opcoes, nomeFarmacia }: { farmaciaId: string; opcoes: { id: string; nome: string }[]; nomeFarmacia: (id: string | null) => string }) {
  const hoje = new Date().toISOString().slice(0, 10)
  const [alvo, setAlvo] = useState(farmaciaId)
  const [de, setDe] = useState(new Date(Date.now() - 29 * 864e5).toISOString().slice(0, 10)); const [ate, setAte] = useState(hoje)
  const [tipo, setTipo] = useState('todos'); const [item, setItem] = useState('todos'); const [usuario, setUsuario] = useState('todos')
  const [movs, setMovs] = useState<Mov[]>([]); const [limitado, setLimitado] = useState(false)
  const itens = useItens()
  const [nomes, setNomes] = useState<Record<string, string>>({})
  useEffect(() => {
    const ini = new Date(`${de}T00:00:00`).toISOString(), fim = new Date(`${ate}T23:59:59.999`).toISOString()
    buscarEmBlocos<Mov>((a, b) => supabase.from('almox_movimentos').select('id,created_at,item_id,quantidade,farmacia_id,farmacia_tipo,farmacia_contraparte_id,dispensacao_id,saldo_antes,saldo_depois,justificativa,ator,farmacia_solicitacao_id,farmacia_remessa_id')
      .eq('farmacia_id', alvo).gte('created_at', ini).lte('created_at', fim).order('created_at', { ascending: false }).order('id').range(a, b) as unknown as PromiseLike<{ data: Mov[] | null; error: unknown }>, { tela: 'Movimentações da farmácia' })
      .then(async r => {
        setMovs(r.linhas); setLimitado(r.limitado)
        const ids = [...new Set(r.linhas.map(m => m.ator))]
        if (ids.length) { const { data } = await supabase.from('profiles').select('id,full_name').in('id', ids.slice(0, 500)); setNomes(Object.fromEntries((data || []).map(p => [p.id, p.full_name]))) }
      })
  }, [alvo, de, ate])
  const nomeItem = (id: string) => itens.find(i => i.id === id)?.nome || '—'
  const visiveis = movs.filter(m => (tipo === 'todos' || tipoMov(m) === tipo) && (item === 'todos' || m.item_id === item) && (usuario === 'todos' || m.ator === usuario))
  return <div className="space-y-3">
    <div className="flex flex-wrap items-end gap-3">
      {opcoes.length > 1 && <Filtro label="Farmácia" value={alvo} onChange={setAlvo} opcoes={opcoes.map(o => [o.id, o.nome] as [string, string])} />}
      <div className="space-y-1"><Label htmlFor="mv-de">De</Label><Input id="mv-de" type="date" value={de} max={ate} onChange={e => setDe(e.target.value)} /></div>
      <div className="space-y-1"><Label htmlFor="mv-ate">Até</Label><Input id="mv-ate" type="date" value={ate} min={de} onChange={e => setAte(e.target.value)} /></div>
      <Filtro label="Tipo" value={tipo} onChange={setTipo} opcoes={[['todos', 'Todos'], ...Object.entries(TIPO)]} />
      <Filtro label="Item" value={item} onChange={setItem} opcoes={[['todos', 'Todos'], ...itens.map(i => [i.id, i.nome] as [string, string])]} />
      <Filtro label="Usuário" value={usuario} onChange={setUsuario} opcoes={[['todos', 'Todos'], ...Object.entries(nomes)]} />
    </div>
    {limitado && <p className="text-sm text-destructive">Resultados limitados, refine o período.</p>}
    <Card className="overflow-auto"><Table><TableHeader><TableRow><TableHead>Data/hora</TableHead><TableHead>Tipo</TableHead><TableHead>Item</TableHead><TableHead className="text-right">Qtd</TableHead><TableHead>Origem → Destino</TableHead><TableHead className="text-right">Saldo antes → depois</TableHead><TableHead>Usuário</TableHead><TableHead>Referência</TableHead></TableRow></TableHeader>
      <TableBody>{visiveis.length === 0 && <TableRow><TableCell colSpan={8} className="text-center text-muted-foreground py-6">Nenhuma movimentação no período.</TableCell></TableRow>}
        {visiveis.map(m => { const t = tipoMov(m); const saida = t === 'transferencia_enviada' || t === 'dispensacao'
          return <TableRow key={m.id}>
            <TableCell className="text-sm whitespace-nowrap">{dataHora(m.created_at)}</TableCell><TableCell>{TIPO[t]}</TableCell><TableCell>{nomeItem(m.item_id)}</TableCell>
            <TableCell className={`text-right tabular-nums ${saida ? 'text-destructive' : ''}`}>{saida ? '-' : ''}{m.quantidade}</TableCell>
            <TableCell className="text-sm">{t === 'transferencia_enviada' ? `${nomeFarmacia(m.farmacia_id)} → ${nomeFarmacia(m.farmacia_contraparte_id)}` : t === 'transferencia_recebida' ? `${nomeFarmacia(m.farmacia_contraparte_id)} → ${nomeFarmacia(m.farmacia_id)}` : nomeFarmacia(m.farmacia_id)}</TableCell>
            <TableCell className="text-right tabular-nums text-sm">{m.saldo_antes != null ? `${m.saldo_antes} → ${m.saldo_depois}` : '—'}</TableCell>
            <TableCell className="text-sm">{nomes[m.ator] || '—'}</TableCell>
            <TableCell className="text-xs text-muted-foreground">{m.farmacia_solicitacao_id ? `Solicitação ${m.farmacia_solicitacao_id.slice(0, 8)}` : m.farmacia_remessa_id ? `Remessa ${m.farmacia_remessa_id.slice(0, 8)}` : m.justificativa || (m.dispensacao_id ? 'Dispensação' : '')}</TableCell>
          </TableRow> })}
      </TableBody></Table></Card>
  </div>
}
