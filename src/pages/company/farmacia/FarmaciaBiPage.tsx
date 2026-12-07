import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import * as XLSX from 'xlsx'
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { BarChart3, Download } from 'lucide-react'
import { supabase } from '@/integrations/supabase/client'
import { usePharmacyScope } from '@/components/farmacia/PharmacyScope'
import { useFarmaciaMulti } from '@/hooks/useFarmaciaMulti'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { montarCsv, baixarCsv, protegerTextoCsv } from '@/lib/csvSeguro'
import { CLASSES_BI, rotuloClasse } from '@/lib/farmaciaBi'

const db = supabase as any
const POR_PAGINA = 50
const fmt = (n: number | null | undefined) => (n == null ? '—' : Number(n).toLocaleString('pt-BR'))
const hojeSP = () => new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10)
const menosDias = (d: string, n: number) => new Date(new Date(d + 'T12:00:00Z').getTime() - n * 864e5).toISOString().slice(0, 10)

interface Opcoes { central: boolean; exportar: boolean; farmacias: { id: string; nome: string; subtipo: string }[]; itens: { id: string; nome: string }[] }
interface Resumo {
  cards: Record<string, number>; dias: number
  serie: { periodo: string; entradas: number; saidas: number }[]
  mais_dispensados: { nome: string; quantidade: number; vezes: number }[]
  mais_transferidos: { nome: string; quantidade: number; vezes: number }[]
  cobertura: { farmacia: string; item: string; saldo: number; consumo: number; media_dia: number; dias: number | null }[]
  por_unidade: { id: string; unidade: string; recebido: number; dispensado: number; saldo: number; abaixo_minimo: number }[] | null
  solicitacoes: { total: number; pendentes: number; aprovadas: number; parciais: number; recusadas: number; canceladas: number; pct_atendido: number | null; tempo_medio_horas: number | null }
}
interface Mov { id: string; created_at: string; farmacia: string; item: string; classe: string; sentido: number; quantidade: number; contraparte: string | null; referencia: string | null; saldo_antes: number | null; saldo_depois: number | null; ator: string | null }
interface Conc { total: number; divergentes: number; linhas: { farmacia: string; item: string; inicial: number; entradas: number; saidas: number; final: number; confere: boolean | null }[] }

export default function FarmaciaBiPage() {
  const { active } = usePharmacyScope()
  const { tem, isLoading } = useFarmaciaMulti()
  if (isLoading || !active) return <p role="status" className="text-muted-foreground">Carregando…</p>
  if (!tem('bi.ver')) return <div className="py-10 space-y-2"><h1 className="text-xl font-semibold">BI da Farmácia</h1><p className="text-muted-foreground">Esta função não está liberada para o seu perfil.</p></div>
  return <Painel ativa={active.id} nomeAtiva={active.nome} />
}

function Painel({ ativa, nomeAtiva }: { ativa: string; nomeAtiva: string }) {
  const [op, setOp] = useState<Opcoes | null>(null)
  const [f, setF] = useState({ de: menosDias(hojeSP(), 29), ate: hojeSP(), farmacia: 'todas', item: 'todos', tipo: 'todos', gran: 'dia' })
  const [res, setRes] = useState<Resumo | null>(null)
  const [movs, setMovs] = useState<{ total: number; linhas: Mov[] }>({ total: 0, linhas: [] })
  const [conc, setConc] = useState<Conc | null>(null)
  const [pagina, setPagina] = useState(0)
  const [ms, setMs] = useState<number | null>(null)
  const [exportando, setExportando] = useState(false)

  useEffect(() => { db.rpc('farmacia_bi_opcoes', { _ativa: ativa }).then(({ data, error }: any) => error ? toast.error(error.message) : setOp(data)) }, [ativa])
  const args = useMemo(() => ({ _ativa: ativa, _farmacia: op?.central ? f.farmacia : null, _de: f.de, _ate: f.ate, _item: f.item === 'todos' ? null : f.item }), [ativa, op?.central, f])
  const tipo = f.tipo === 'todos' ? null : f.tipo

  useEffect(() => {
    if (!op) return
    const t0 = performance.now()
    Promise.all([
      db.rpc('farmacia_bi_resumo', { ...args, _tipo: tipo, _granularidade: f.gran }),
      db.rpc('farmacia_bi_conciliacao', { ...args, _limite: 200 }),
    ]).then(([r, c]: any[]) => {
      setMs(Math.round(performance.now() - t0))
      if (r.error) return toast.error(r.error.message)
      setRes(r.data); if (!c.error) setConc(c.data)
    })
    setPagina(0)
  }, [op, args, tipo, f.gran])

  useEffect(() => {
    if (!op) return
    db.rpc('farmacia_bi_movimentos', { ...args, _tipo: tipo, _limite: POR_PAGINA, _offset: pagina * POR_PAGINA }).then(({ data, error }: any) => error ? toast.error(error.message) : setMovs(data))
  }, [op, args, tipo, pagina])

  const exportar = async (formato: 'csv' | 'xlsx') => {
    setExportando(true)
    try {
      const todas: Mov[] = []
      for (let off = 0; ; off += 5000) {
        const { data, error } = await db.rpc('farmacia_bi_movimentos', { ...args, _tipo: tipo, _limite: 5000, _offset: off, _exportar: true })
        if (error) throw error
        todas.push(...data.linhas); if (data.linhas.length < 5000) break
      }
      const cab = ['Data', 'Farmácia', 'Item', 'Tipo', 'Entrada/Saída', 'Quantidade', 'Saldo antes', 'Saldo depois', 'Outra farmácia', 'Referência', 'Responsável']
      const linhas = todas.map(m => [new Date(m.created_at).toLocaleString('pt-BR'), m.farmacia, m.item, rotuloClasse(m.classe), m.sentido > 0 ? 'Entrada' : 'Saída', m.quantidade, m.saldo_antes ?? '', m.saldo_depois ?? '', m.contraparte ?? '', m.referencia ?? '', m.ator ?? ''])
      const nome = `bi-farmacia_${f.de}_${f.ate}`
      if (formato === 'csv') baixarCsv(montarCsv([cab, ...linhas]), `${nome}.csv`)
      else {
        const ws = XLSX.utils.aoa_to_sheet([cab, ...linhas.map(l => l.map(v => typeof v === 'string' ? protegerTextoCsv(v) : v))])
        const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, 'Movimentações'); XLSX.writeFile(wb, `${nome}.xlsx`)
      }
      toast.success(`${todas.length} movimentações exportadas`)
    } catch (e) { toast.error((e as Error).message) } finally { setExportando(false) }
  }

  if (!op) return <p role="status" className="text-muted-foreground">Carregando…</p>
  const c = res?.cards
  const s = res?.solicitacoes
  const paginas = Math.max(1, Math.ceil(movs.total / POR_PAGINA))

  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10"><BarChart3 className="h-5 w-5 text-primary" /></div>
        <div><h1 className="text-xl font-semibold text-foreground">BI da Farmácia</h1><p className="text-sm text-muted-foreground">Entradas e saídas de estoque · {op.central ? 'Central (todas as farmácias)' : nomeAtiva}</p></div>
      </div>
      {ms != null && <span className="text-xs text-muted-foreground" data-testid="bi-tempo">Atualizado em {ms} ms</span>}
    </div>

    <Card><CardContent className="grid gap-3 pt-5 sm:grid-cols-2 lg:grid-cols-6">
      <div className="space-y-1"><Label htmlFor="bi-de">De</Label><Input id="bi-de" type="date" value={f.de} max={f.ate} onChange={e => setF({ ...f, de: e.target.value })} /></div>
      <div className="space-y-1"><Label htmlFor="bi-ate">Até</Label><Input id="bi-ate" type="date" value={f.ate} min={f.de} onChange={e => setF({ ...f, ate: e.target.value })} /></div>
      {op.central && <div className="space-y-1"><Label>Farmácia</Label><Select value={f.farmacia} onValueChange={v => setF({ ...f, farmacia: v })}><SelectTrigger aria-label="Farmácia"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todas">Todas</SelectItem>{op.farmacias.map(x => <SelectItem key={x.id} value={x.id}>{x.nome}</SelectItem>)}</SelectContent></Select></div>}
      <div className="space-y-1"><Label>Item</Label><Select value={f.item} onValueChange={v => setF({ ...f, item: v })}><SelectTrigger aria-label="Item"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todos">Todos</SelectItem>{op.itens.map(x => <SelectItem key={x.id} value={x.id}>{x.nome}</SelectItem>)}</SelectContent></Select></div>
      <div className="space-y-1"><Label>Tipo de movimentação</Label><Select value={f.tipo} onValueChange={v => setF({ ...f, tipo: v })}><SelectTrigger aria-label="Tipo de movimentação"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="todos">Todos</SelectItem>{CLASSES_BI.map(x => <SelectItem key={x.id} value={x.id}>{x.rotulo}</SelectItem>)}</SelectContent></Select></div>
      <div className="space-y-1"><Label>Agrupar gráfico</Label><Select value={f.gran} onValueChange={v => setF({ ...f, gran: v })}><SelectTrigger aria-label="Agrupar gráfico"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="dia">Por dia</SelectItem><SelectItem value="semana">Por semana</SelectItem><SelectItem value="mes">Por mês</SelectItem></SelectContent></Select></div>
    </CardContent></Card>

    {!res ? <p role="status" className="text-muted-foreground">Calculando…</p> : <>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[['Total de entradas', c!.entradas], ['Total de saídas', c!.saidas], ['Dispensações', `${fmt(c!.dispensacoes)} (${fmt(c!.dispensado_qtd)} un.)`], ['Transferências enviadas', c!.transf_enviadas], ['Transferências recebidas', c!.transf_recebidas], ['Ajustes manuais', c!.ajustes], ['Itens em estoque baixo', c!.estoque_baixo], ['Solicitações pendentes', c!.solicitacoes_pendentes]].map(([t, v]) =>
          <Card key={t as string}><CardContent className="pt-5"><p className="text-xs text-muted-foreground">{t}</p><p className="text-2xl font-semibold">{typeof v === 'number' ? fmt(v) : v}</p></CardContent></Card>)}
      </div>

      <Card><CardHeader><CardTitle className="text-base">Entradas x saídas</CardTitle></CardHeader><CardContent className="h-72">
        {res.serie.length === 0 ? <p className="text-sm text-muted-foreground">Sem movimentações no período.</p> :
          <ResponsiveContainer width="100%" height="100%"><BarChart data={res.serie.map(p => ({ ...p, rotulo: p.periodo.split('-').reverse().join('/') }))}>
            <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="rotulo" fontSize={11} /><YAxis fontSize={11} /><Tooltip /><Legend />
            <Bar dataKey="entradas" name="Entradas" fill="#00D4FF" /><Bar dataKey="saidas" name="Saídas" fill="#7B2FF7" />
          </BarChart></ResponsiveContainer>}
      </CardContent></Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Ranking titulo="Itens mais dispensados" linhas={res.mais_dispensados} />
        <Ranking titulo="Itens mais transferidos" linhas={res.mais_transferidos} />
      </div>

      {res.por_unidade && <Card><CardHeader><CardTitle className="text-base">Visão da Central por Unidade</CardTitle></CardHeader><CardContent>
        <Table><TableHeader><TableRow><TableHead>Unidade</TableHead><TableHead className="text-right">Recebeu</TableHead><TableHead className="text-right">Dispensou</TableHead><TableHead className="text-right">Saldo atual</TableHead><TableHead className="text-right">Itens abaixo do mínimo</TableHead></TableRow></TableHeader>
          <TableBody>{res.por_unidade.length === 0 ? <TableRow><TableCell colSpan={5} className="text-muted-foreground">Nenhuma Unidade no filtro.</TableCell></TableRow> : res.por_unidade.map(u => <TableRow key={u.id}><TableCell>{u.unidade}</TableCell><TableCell className="text-right">{fmt(u.recebido)}</TableCell><TableCell className="text-right">{fmt(u.dispensado)}</TableCell><TableCell className="text-right">{fmt(u.saldo)}</TableCell><TableCell className="text-right">{u.abaixo_minimo > 0 ? <Badge variant="destructive">{u.abaixo_minimo}</Badge> : 0}</TableCell></TableRow>)}</TableBody></Table>
      </CardContent></Card>}

      <Card><CardHeader><CardTitle className="text-base">Solicitações à Central no período</CardTitle></CardHeader><CardContent className="grid gap-3 sm:grid-cols-4 lg:grid-cols-7 text-sm">
        {[['Pendentes', s!.pendentes], ['Aprovadas', s!.aprovadas], ['Parciais', s!.parciais], ['Recusadas', s!.recusadas], ['Canceladas', s!.canceladas], ['% atendido', s!.pct_atendido == null ? '—' : `${fmt(s!.pct_atendido)}%`], ['Tempo médio de resposta', s!.tempo_medio_horas == null ? '—' : `${fmt(s!.tempo_medio_horas)} h`]].map(([t, v]) =>
          <div key={t as string}><p className="text-xs text-muted-foreground">{t}</p><p className="text-lg font-semibold">{typeof v === 'number' ? fmt(v) : v}</p></div>)}
      </CardContent></Card>

      <Card><CardHeader><CardTitle className="text-base">Dias de cobertura por item</CardTitle><p className="text-xs text-muted-foreground">Saldo atual ÷ consumo médio diário do período ({res.dias} dias). Consumo = dispensações + transferências enviadas.</p></CardHeader><CardContent>
        <Table><TableHeader><TableRow>{op.central && <TableHead>Farmácia</TableHead>}<TableHead>Item</TableHead><TableHead className="text-right">Saldo</TableHead><TableHead className="text-right">Consumo no período</TableHead><TableHead className="text-right">Média/dia</TableHead><TableHead className="text-right">Cobertura</TableHead></TableRow></TableHeader>
          <TableBody>{res.cobertura.length === 0 ? <TableRow><TableCell colSpan={6} className="text-muted-foreground">Sem itens.</TableCell></TableRow> : res.cobertura.map(x => <TableRow key={x.farmacia + x.item}>{op.central && <TableCell>{x.farmacia}</TableCell>}<TableCell>{x.item}</TableCell><TableCell className="text-right">{fmt(x.saldo)}</TableCell><TableCell className="text-right">{fmt(x.consumo)}</TableCell><TableCell className="text-right">{fmt(x.media_dia)}</TableCell><TableCell className="text-right">{x.dias == null ? <span className="text-muted-foreground">sem consumo</span> : `${fmt(x.dias)} dias`}</TableCell></TableRow>)}</TableBody></Table>
      </CardContent></Card>

      {conc && <Card><CardHeader><CardTitle className="text-base">Conciliação do período</CardTitle><p className="text-xs text-muted-foreground">Saldo inicial + entradas − saídas = saldo final, por farmácia e item. {conc.divergentes === 0 ? 'Nenhuma divergência.' : `${conc.divergentes} divergência(s).`}</p></CardHeader><CardContent>
        <Table><TableHeader><TableRow>{op.central && <TableHead>Farmácia</TableHead>}<TableHead>Item</TableHead><TableHead className="text-right">Inicial</TableHead><TableHead className="text-right">Entradas</TableHead><TableHead className="text-right">Saídas</TableHead><TableHead className="text-right">Final</TableHead><TableHead>Confere</TableHead></TableRow></TableHeader>
          <TableBody>{conc.linhas.map(l => <TableRow key={l.farmacia + l.item}>{op.central && <TableCell>{l.farmacia}</TableCell>}<TableCell>{l.item}</TableCell><TableCell className="text-right">{fmt(l.inicial)}</TableCell><TableCell className="text-right">{fmt(l.entradas)}</TableCell><TableCell className="text-right">{fmt(l.saidas)}</TableCell><TableCell className="text-right">{fmt(l.final)}</TableCell><TableCell>{l.confere == null ? <span className="text-muted-foreground">sem saldo registrado</span> : l.confere ? <Badge variant="secondary">Sim</Badge> : <Badge variant="destructive">Não</Badge>}</TableCell></TableRow>)}</TableBody></Table>
        {conc.total > conc.linhas.length && <p className="mt-2 text-xs text-muted-foreground">Mostrando {conc.linhas.length} de {conc.total}. Filtre por farmácia ou item para ver o restante.</p>}
      </CardContent></Card>}
    </>}

    <Card><CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2"><CardTitle className="text-base">Movimentações ({fmt(movs.total)})</CardTitle>
      {op.exportar && <div className="flex gap-2"><Button size="sm" variant="outline" disabled={exportando || movs.total === 0} onClick={() => exportar('csv')}><Download className="mr-1 h-4 w-4" />CSV</Button><Button size="sm" variant="outline" disabled={exportando || movs.total === 0} onClick={() => exportar('xlsx')}><Download className="mr-1 h-4 w-4" />Excel</Button></div>}
    </CardHeader><CardContent>
      <Table><TableHeader><TableRow><TableHead>Data</TableHead>{op.central && <TableHead>Farmácia</TableHead>}<TableHead>Item</TableHead><TableHead>Tipo</TableHead><TableHead className="text-right">Qtd.</TableHead><TableHead className="text-right">Saldo antes → depois</TableHead><TableHead>Referência</TableHead><TableHead>Responsável</TableHead></TableRow></TableHeader>
        <TableBody>{movs.linhas.length === 0 ? <TableRow><TableCell colSpan={8} className="text-muted-foreground">Nenhuma movimentação no filtro.</TableCell></TableRow> : movs.linhas.map(m => <TableRow key={m.id}>
          <TableCell className="whitespace-nowrap">{new Date(m.created_at).toLocaleString('pt-BR')}</TableCell>{op.central && <TableCell>{m.farmacia}</TableCell>}<TableCell>{m.item}</TableCell>
          <TableCell><Badge variant={m.sentido > 0 ? 'secondary' : 'outline'}>{rotuloClasse(m.classe)}</Badge>{m.contraparte && <span className="ml-1 text-xs text-muted-foreground">{m.sentido > 0 ? 'de' : 'para'} {m.contraparte}</span>}</TableCell>
          <TableCell className="text-right">{m.sentido > 0 ? '+' : '−'}{fmt(m.quantidade)}</TableCell><TableCell className="text-right">{m.saldo_antes == null ? '—' : `${fmt(m.saldo_antes)} → ${fmt(m.saldo_depois)}`}</TableCell>
          <TableCell className="max-w-xs truncate">{m.referencia || '—'}</TableCell><TableCell>{m.ator || '—'}</TableCell></TableRow>)}</TableBody></Table>
      {paginas > 1 && <div className="mt-3 flex items-center justify-end gap-2 text-sm"><Button size="sm" variant="outline" disabled={pagina === 0} onClick={() => setPagina(pagina - 1)}>Anterior</Button><span>Página {pagina + 1} de {paginas}</span><Button size="sm" variant="outline" disabled={pagina + 1 >= paginas} onClick={() => setPagina(pagina + 1)}>Próxima</Button></div>}
    </CardContent></Card>
  </div>
}

function Ranking({ titulo, linhas }: { titulo: string; linhas: { nome: string; quantidade: number; vezes: number }[] }) {
  return <Card><CardHeader><CardTitle className="text-base">{titulo}</CardTitle></CardHeader><CardContent>
    {linhas.length === 0 ? <p className="text-sm text-muted-foreground">Sem dados no período.</p> :
      <ol className="space-y-1 text-sm">{linhas.map((l, i) => <li key={l.nome} className="flex justify-between gap-2"><span>{i + 1}. {l.nome}</span><span className="text-muted-foreground">{fmt(l.quantidade)} un. · {l.vezes}×</span></li>)}</ol>}
  </CardContent></Card>
}
