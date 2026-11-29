import { useCallback, useEffect, useMemo, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { Checkbox } from '@/components/ui/checkbox'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { ChevronDown, Edit2, Loader2, Plus, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import { useAuth } from '@/context/AuthContext'
import { useTriagemPermissions } from '@/hooks/useTriagem'
import {
  CATEGORIAS_MOTIVO,
  TIPOS_MOTIVO,
  filtrarMotivosPorTela,
  telasIniciaisPorTipo,
  validarApareceEm,
  type FiltroTelaMotivo,
  type MotivoColeta,
} from '@/lib/motivosColeta'

const POR_PAGINA = 20

export default function MotivosColetaSection() {
  const { user } = useAuth()
  const { has } = useTriagemPermissions()
  const pode = has('triagem.config')
  const [lista, setLista] = useState<MotivoColeta[] | null>(null)
  const [busca, setBusca] = useState('')
  const [tipo, setTipo] = useState('todos')
  const [aparece, setAparece] = useState<FiltroTelaMotivo>('todas')
  const [mostrarInativos, setMostrarInativos] = useState(false)
  const [limite, setLimite] = useState(POR_PAGINA)
  const [abertos, setAbertos] = useState({ coleta: true, triagem: true })
  const [edit, setEdit] = useState<MotivoColeta | null>(null)
  const [erros, setErros] = useState<Record<string, string>>({})
  const [salvando, setSalvando] = useState(false)
  const [excluir, setExcluir] = useState<MotivoColeta | null>(null)

  const carregar = useCallback(async () => {
    let { data, error } = await supabase.from('lab_motivo_coleta').select('*').order('tipo').order('ordem').order('descricao')
    if (!error && !data?.length && pode) {
      await supabase.rpc('triagem_semear_padroes')
      const segunda = await supabase.from('lab_motivo_coleta').select('*').order('tipo').order('ordem').order('descricao')
      data = segunda.data
      error = segunda.error
    }
    if (error) { toast.error('Não foi possível carregar os motivos'); setLista([]); return }
    setLista((data ?? []) as MotivoColeta[])
  }, [pode])
  useEffect(() => { if (user?.companyId) void carregar() }, [user?.companyId, carregar])

  const visiveis = useMemo(() => filtrarMotivosPorTela(lista ?? [], aparece)
    .filter(m => mostrarInativos || m.ativo)
    .filter(m => tipo === 'todos' || m.tipo === tipo)
    .filter(m => !busca || m.descricao.toLowerCase().includes(busca.toLowerCase())), [lista, busca, tipo, aparece, mostrarInativos])

  const grupos = useMemo(() => ([
    { id: 'coleta' as const, nome: 'Coleta', motivos: visiveis.filter(m => m.aparece_coleta) },
    { id: 'triagem' as const, nome: 'Triagem Lab', motivos: visiveis.filter(m => m.aparece_triagem) },
  ]).filter(g => aparece === 'todas' || aparece === g.id), [visiveis, aparece])

  const novo = () => {
    setErros({})
    setEdit({ tipo: 'rejeitar', descricao: '', categoria: null, gera_recoleta: true, texto_ressalva: null, exige_justificativa: false, ativo: true, ...telasIniciaisPorTipo('rejeitar') })
  }
  const mudarTipo = (t: string) => edit && setEdit({
    ...edit,
    tipo: t,
    gera_recoleta: t === 'rejeitar',
    exige_justificativa: t === 'ressalva',
    ...(t === 'ressalva' ? { aparece_coleta: false, aparece_triagem: true } : {}),
  })

  const salvar = async () => {
    if (!edit || !user?.companyId) return
    const e: Record<string, string> = {}
    if (edit.descricao.trim().length < 3) e.descricao = 'Informe a descrição (mínimo 3 caracteres)'
    if ((edit.tipo === 'rejeitar' || edit.tipo === 'ressalva') && !edit.categoria) e.categoria = 'Escolha a categoria para o indicador'
    if (edit.tipo === 'ressalva' && !edit.texto_ressalva?.trim()) e.texto_ressalva = 'Informe o texto que vai no laudo'
    const erroAparece = validarApareceEm(edit)
    if (erroAparece) e.aparece = erroAparece
    if ((lista ?? []).some(m => m.id !== edit.id && m.tipo === edit.tipo && m.descricao.trim().toLowerCase() === edit.descricao.trim().toLowerCase())) e.descricao = 'Já existe um motivo com essa descrição neste tipo'
    setErros(e); if (Object.keys(e).length) return
    setSalvando(true)
    const row = {
      company_id: user.companyId,
      tipo: edit.tipo,
      descricao: edit.descricao.trim(),
      categoria: edit.categoria || null,
      gera_recoleta: edit.gera_recoleta,
      texto_ressalva: edit.tipo === 'ressalva' ? edit.texto_ressalva?.trim() : (edit.texto_ressalva?.trim() || null),
      exige_justificativa: edit.exige_justificativa,
      ativo: edit.ativo,
      aparece_coleta: edit.aparece_coleta,
      aparece_triagem: edit.aparece_triagem,
    }
    const { error } = edit.id
      ? await supabase.from('lab_motivo_coleta').update(row).eq('id', edit.id)
      : await supabase.from('lab_motivo_coleta').insert(row)
    setSalvando(false)
    if (error) {
      if (error.message.includes('Ressalva só pode ser usada')) toast.error('Ressalva só pode ser usada na Triagem Lab')
      else if (error.message.includes('Escolha ao menos uma tela')) toast.error('Marque ao menos uma tela em "Aparece em"')
      else if (error.message.includes('row-level')) toast.error('Você não tem a permissão "Configurar unidades, rotas e critérios"')
      else toast.error('Não foi possível salvar o motivo')
      return
    }
    toast.success(edit.id ? 'Motivo atualizado' : 'Motivo cadastrado'); setEdit(null); void carregar()
  }

  const confirmarExcluir = async () => {
    if (!excluir?.id) return
    const { error } = await supabase.from('lab_motivo_coleta').delete().eq('id', excluir.id)
    if (error) {
      if (error.code === '23503') {
        const r = await supabase.from('lab_motivo_coleta').update({ ativo: false }).eq('id', excluir.id)
        if (r.error) toast.error('Não foi possível inativar o motivo')
        else toast.info('Motivo em uso: foi inativado em vez de excluído')
      } else toast.error(error.message?.includes('row-level') ? 'Você não tem permissão para excluir' : 'Não foi possível excluir o motivo')
    } else toast.success('Motivo excluído')
    setExcluir(null); void carregar()
  }

  const Erro = ({ k }: { k: string }) => erros[k] ? <p className="mt-1 text-xs text-destructive">{erros[k]}</p> : null
  const tipoInfo = (t: string) => TIPOS_MOTIVO.find(x => x.v === t)

  const linhaMotivo = (r: MotivoColeta, grupo: string) => (
    <div key={`${grupo}-${r.id}`} className={cn('flex items-center justify-between gap-3 rounded-xl border bg-card p-3', !r.ativo && 'opacity-60')}>
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={cn('rounded px-1.5 py-0.5 text-[10px] font-black uppercase', tipoInfo(r.tipo)?.cls)}>{tipoInfo(r.tipo)?.l}</span>
          {r.aparece_coleta && <span className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-semibold">Coleta</span>}
          {r.aparece_triagem && <span className="rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-semibold">Triagem</span>}
        </div>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold">{r.descricao}{!r.ativo && <span className="ml-2 text-[10px] font-normal text-muted-foreground">(inativo)</span>}</p>
          <p className="truncate text-[11px] text-muted-foreground">
            {[r.categoria && CATEGORIAS_MOTIVO.find(c => c[0] === r.categoria)?.[1], r.gera_recoleta && 'gera recoleta', r.exige_justificativa && 'exige justificativa', r.texto_ressalva && `laudo: "${r.texto_ressalva}"`].filter(Boolean).join(' · ')}
          </p>
        </div>
      </div>
      {pode && <div className="flex shrink-0 gap-1">
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" aria-label={`Editar ${r.descricao}`} onClick={() => { setErros({}); setEdit({ ...r }) }}><Edit2 className="h-3.5 w-3.5" /></Button>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0" aria-label={`Excluir ${r.descricao}`} onClick={() => setExcluir(r)}><Trash2 className="h-3.5 w-3.5 text-muted-foreground" /></Button>
      </div>}
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold">Motivos de Coleta</h3>
          <p className="text-xs text-muted-foreground">Escolha onde cada motivo aparece. O tipo continua definindo a ação: cancelar, adiar, rejeitar ou registrar ressalva.</p>
        </div>
        {pode && <Button size="sm" className="gradient-bg text-primary-foreground gap-2" onClick={novo}><Plus className="h-4 w-4" /> Novo Motivo</Button>}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-8" placeholder="Buscar motivo..." value={busca} onChange={e => { setBusca(e.target.value); setLimite(POR_PAGINA) }} /></div>
        <select aria-label="Filtrar por tipo" className="h-10 rounded-md border border-input bg-background px-2 text-sm" value={tipo} onChange={e => setTipo(e.target.value)}>
          <option value="todos">Todos os tipos</option>{TIPOS_MOTIVO.map(t => <option key={t.v} value={t.v}>{t.l}</option>)}
        </select>
        <select aria-label="Aparece em" className="h-10 rounded-md border border-input bg-background px-2 text-sm" value={aparece} onChange={e => setAparece(e.target.value as FiltroTelaMotivo)}>
          <option value="todas">Aparece em: Todas</option>
          <option value="coleta">Aparece em: Coleta</option>
          <option value="triagem">Aparece em: Triagem Lab</option>
        </select>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={mostrarInativos} onChange={e => setMostrarInativos(e.target.checked)} />Mostrar inativos</label>
      </div>

      <div className="space-y-3">
        {lista === null ? [0, 1, 2].map(i => <Skeleton key={i} className="h-14 w-full rounded-xl" />)
          : visiveis.length === 0 ? <p className="py-8 text-center text-sm italic text-muted-foreground">Nenhum motivo encontrado.</p>
            : grupos.map(grupo => (
              <Collapsible key={grupo.id} open={abertos[grupo.id]} onOpenChange={open => setAbertos(a => ({ ...a, [grupo.id]: open }))} className="rounded-xl border bg-muted/10">
                <CollapsibleTrigger className="flex w-full items-center justify-between rounded-xl px-4 py-3 text-left hover:bg-muted/30">
                  <span className="text-sm font-bold">{grupo.nome} <span className="ml-1 text-xs font-normal text-muted-foreground">({grupo.motivos.length})</span></span>
                  <ChevronDown className={cn('h-4 w-4 transition-transform', abertos[grupo.id] && 'rotate-180')} />
                </CollapsibleTrigger>
                <CollapsibleContent className="space-y-2 px-3 pb-3">
                  {grupo.motivos.length === 0
                    ? <p className="px-1 py-3 text-center text-xs italic text-muted-foreground">Nenhum motivo nesta tela com os filtros atuais.</p>
                    : grupo.motivos.slice(0, limite).map(r => linhaMotivo(r, grupo.id))}
                </CollapsibleContent>
              </Collapsible>
            ))}
        {visiveis.length > limite && <div className="flex justify-center gap-2"><Button variant="outline" size="sm" onClick={() => setLimite(l => l + POR_PAGINA)}>Mostrar mais</Button><Button variant="ghost" size="sm" onClick={() => setLimite(visiveis.length)}>Mostrar todos</Button></div>}
      </div>

      <Dialog open={!!edit} onOpenChange={o => !o && setEdit(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{edit?.id ? 'Editar motivo' : 'Novo motivo'}</DialogTitle></DialogHeader>
          {edit && <div className="space-y-3">
            <div><Label>Tipo *</Label>
              <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm" value={edit.tipo} onChange={e => mudarTipo(e.target.value)}>
                {TIPOS_MOTIVO.map(t => <option key={t.v} value={t.v}>{t.l}</option>)}
              </select></div>
            <div><Label>Descrição *</Label><Input value={edit.descricao} onChange={e => setEdit({ ...edit, descricao: e.target.value })} /><Erro k="descricao" /></div>
            <div>
              <Label>Aparece em *</Label>
              <div className="mt-2 flex flex-wrap gap-5 rounded-md border border-input p-3 text-sm">
                <label htmlFor="aparece-coleta" className={cn('flex items-center gap-2', edit.tipo === 'ressalva' && 'opacity-60')}>
                  <Checkbox id="aparece-coleta" checked={edit.aparece_coleta} disabled={edit.tipo === 'ressalva'} onCheckedChange={v => setEdit({ ...edit, aparece_coleta: v === true })} /> Coleta
                </label>
                <label htmlFor="aparece-triagem" className="flex items-center gap-2">
                  <Checkbox id="aparece-triagem" checked={edit.aparece_triagem} onCheckedChange={v => setEdit({ ...edit, aparece_triagem: v === true })} /> Triagem Lab
                </label>
              </div>
              {edit.tipo === 'ressalva' && <p className="mt-1 text-xs text-muted-foreground">Ressalvas aparecem somente na Triagem Lab.</p>}
              <Erro k="aparece" />
            </div>
            <div><Label>Categoria (indicador){(edit.tipo === 'rejeitar' || edit.tipo === 'ressalva') && ' *'}</Label>
              <select className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm" value={edit.categoria ?? ''} onChange={e => setEdit({ ...edit, categoria: e.target.value || null })}>
                <option value="">—</option>{CATEGORIAS_MOTIVO.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select><Erro k="categoria" /></div>
            {edit.tipo === 'ressalva' && <div><Label>Texto da ressalva no laudo *</Label><Input value={edit.texto_ressalva ?? ''} onChange={e => setEdit({ ...edit, texto_ressalva: e.target.value })} placeholder="Amostra hemolisada; o resultado pode estar alterado." /><Erro k="texto_ressalva" /></div>}
            <div className="flex flex-wrap gap-4 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" checked={edit.gera_recoleta} onChange={e => setEdit({ ...edit, gera_recoleta: e.target.checked })} />Gera recoleta</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={edit.exige_justificativa} onChange={e => setEdit({ ...edit, exige_justificativa: e.target.checked })} />Exige justificativa</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={edit.ativo} onChange={e => setEdit({ ...edit, ativo: e.target.checked })} />Ativo</label>
            </div>
          </div>}
          <DialogFooter><Button variant="outline" onClick={() => setEdit(null)}>Cancelar</Button><Button onClick={salvar} disabled={salvando}>{salvando && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!excluir} onOpenChange={o => !o && setExcluir(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Excluir motivo?</AlertDialogTitle>
            <AlertDialogDescription>"{excluir?.descricao}". Se o motivo já estiver em uso, ele será inativado em vez de excluído.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={confirmarExcluir} className="bg-destructive text-destructive-foreground">Excluir</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
