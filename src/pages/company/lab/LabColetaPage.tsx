import { useState, useEffect, useMemo } from 'react'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Search, ChevronDown, User, Beaker, ClipboardList, Printer, Check, X, AlertCircle, Filter, History, Clock, Menu, RotateCw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAttendanceCadastro, FILA_TEMPO_REAL } from '@/hooks/useAttendanceCadastro'

const STATUS_FILA_COLETA = ['waiting_collection'] as const
import { useRegisters } from '@/context/RegistersContext'
import { LabAttendanceOrder, LabExam } from '@/types/lab.types'
import { useMateriaisTubos, tuboDoExame, tubosDosExames, avisoTubo } from '@/lib/tubos'
import { toast } from 'sonner'
import { useAuth } from '@/context/AuthContext'
import { Skeleton } from '@/components/ui/skeleton'
import { useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { supabase } from "@/integrations/supabase/client"
import { canSetCollectionDone } from '@/utils/orderStatusFlow'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useMotivosColeta } from '@/hooks/useMotivosColeta'
import { TIPOS_MOTIVO } from '@/lib/motivosColeta'
import { useTriagemT04Ativo } from '@/hooks/useTriagemT04'
import { RecoletasTriagemSection } from '@/components/lab/triagem/RecoletasTriagemSection'

export default function LabColetaPage() {
  const { user } = useAuth()
  const t04 = useTriagemT04Ativo()
  const cadTubos = useMateriaisTubos(user?.companyId)
  // Fila de coleta: só pedidos aguardando coleta (filtro no servidor), de qualquer data
  const { orders, updateOrder, refresh } = useAttendanceCadastro({ ...FILA_TEMPO_REAL, statuses: STATUS_FILA_COLETA })
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [selectedTubes, setSelectedTubes] = useState<Record<string, string[]>>({})
  const [search, setSearch] = useState('')
  const [filterWorkbench, setFilterWorkbench] = useState<string>('all')
  const [filterConvenio, setFilterConvenio] = useState<string>('all')
  const [filterWaitTime, setFilterWaitTime] = useState<'all' | 'low' | 'medium' | 'high'>('all')
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false)
  const [isChangingResponsible, setIsChangingResponsible] = useState<string | null>(null)
  const [responsibleCredentials, setResponsibleCredentials] = useState({ username: '', password: '' })
  const [tempResponsible, setTempResponsible] = useState<Record<string, { id: string, name: string }>>({})
  // Horário da coleta por tubo (datetime-local), por pedido
  const [horarios, setHorarios] = useState<Record<string, Record<string, string>>>({})
  const { motivos: motivosColeta, carregando: carregandoMotivos, erro: erroMotivos } = useMotivosColeta('coleta')
  const [adiarOrder, setAdiarOrder] = useState<LabAttendanceOrder | null>(null)
  const [motivoAdiar, setMotivoAdiar] = useState('')
  const [justificativaAdiar, setJustificativaAdiar] = useState('')
  const motivoAdiarSelecionado = motivosColeta.find(m => m.id === motivoAdiar)

  /* Do not make any visual modifications. The phrases I write are commands to understand what I want, not to be written down. Understand their content well, then execute what is required.
                                            
                                            I have approved the plan */
  // Polling para atualização automática (cada 30 segundos)
  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 800)
    
    const interval = setInterval(() => {
      refresh()
    }, 30000)

    return () => {
      if (timer) clearTimeout(timer)
      if (interval) clearInterval(interval)
    }
  }, [refresh])

  const registersContext = useRegisters()
  const workbenches = registersContext?.workbenches || []
  const convenios = registersContext?.convenios || []
  
  // Se o contexto não estiver pronto, mostramos um loading ou vazio para evitar erro de hook
  if (!registersContext) {
    return (
      <div className="flex items-center justify-center p-12">
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    )
  }

  // Helper para cálculos seguros de data
  const getWaitTimeInMinutes = (dateStr: string | null | undefined) => {
    if (!dateStr) return 0;
    try {
      const start = new Date(dateStr).getTime();
      const now = new Date().getTime();
      const diff = Math.max(0, Math.floor((now - start) / 60000));
      return isNaN(diff) ? 0 : diff;
    } catch (e) {
      return 0;
    }
  };

  const collectionOrders = useMemo(() => {
    return (orders || [])
      .filter(o => {
        // T04 recoletas use the same pedido/recollection, but appear in the origin-scoped section.
        if (t04.data && (o.labGuides || []).some(g => (g.exams || []).some((e: any) => e.recollection?.triagemId && e.recollection?.geraRecoleta && !e.collected))) return false;
        // Regra: se status 'open', só mostra se houver pelo menos um exame coletado
        if (o?.status === 'open') {
          return false;
        }
        return o?.status === 'waiting_collection';
      })
      .map(o => {
        // Mostra exatamente os exames cadastrados no pedido
        const allExams = (o.labGuides || [])
          .flatMap(guide => (guide.exams || []))
          .map((e: any) => ({
            ...e,
            examId: e.examId || e.id,
            material: e.material || e.selectedMaterial || e.materialName || 'Soro'
          }))
        return {
          ...o,
          exams: allExams
        }
      })
      .filter(o => (o.exams || []).length > 0) as LabAttendanceOrder[]
  }, [orders, t04.data])


  const filteredOrders = collectionOrders.filter(order => {
    if (!order) return false;
    
    const matchesSearch = 
      (order.patientName || "").toLowerCase().includes(search.toLowerCase()) || 
      (order.protocol || "").toLowerCase().includes(search.toLowerCase())
    
    const matchesWorkbench = filterWorkbench === 'all' || 
      order.exams?.some(exam => exam?.workbench === filterWorkbench || (exam as any)?.bancadaId === filterWorkbench)

    const matchesConvenio = filterConvenio === 'all' || 
      order.convenioId === filterConvenio || 
      order.convenioName === filterConvenio

    const waitTime = getWaitTimeInMinutes(order.registeredAt)
    let matchesWaitTime = true
    if (filterWaitTime === 'low') matchesWaitTime = waitTime < 15
    else if (filterWaitTime === 'medium') matchesWaitTime = waitTime >= 15 && waitTime <= 30
    else if (filterWaitTime === 'high') matchesWaitTime = waitTime > 30
    
    return matchesSearch && matchesWorkbench && matchesConvenio && matchesWaitTime
  })


  const calculateAge = (birthDate: string | null | undefined) => {
    if (!birthDate) return 0;
    try {
      const birth = new Date(birthDate);
      const today = new Date();
      let age = today.getFullYear() - birth.getFullYear();
      const m = today.getMonth() - birth.getMonth();
      if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
        age--;
      }
      return isNaN(age) ? 0 : age;
    } catch (e) {
      return 0;
    }
  };

  const normalizeMaterial = (material?: string) =>
    (material || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()

  const isApoio = (exam: any) => exam?.bancadaTipo === 'apoio' && !!exam?.apoioId
  // Tubo/alíquota separado por apoio (não divide tubo com exames internos)
  const apoiosDoPedido = (order: LabAttendanceOrder) => {
    const m = new Map<string, string>()
    ;(order.exams || []).forEach((e: any) => { if (isApoio(e)) m.set(e.apoioId, e.apoioNome || 'Apoio') })
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }
  const codigoAliquotaApoio = (order: LabAttendanceOrder, apoioId: string) =>
    `${String(order.protocol || '').toUpperCase()}-AP${apoiosDoPedido(order).findIndex(([id]) => id === apoioId) + 1}`

  const examMatchesTube = (exam: LabAttendanceOrder['exams'][number], tubeType: string) => {
    if (tubeType.startsWith('apoio:')) return isApoio(exam) && (exam as any).apoioId === tubeType.slice(6)
    if (isApoio(exam)) return false
    return tuboDoExame(exam) === tubeType
  }

  // Cálculos Reais para os Cards
  const totalWaiting = filteredOrders.length
  
  // Total de tubos únicos necessários para todos os pedidos na fila
  const totalTubes = filteredOrders.reduce((acc, order) => {
    const internos = (order.exams || []).filter(e => !isApoio(e))
    const uniqueMaterials = new Set(internos.map(e => e.material).filter(Boolean))
    const apoios = apoiosDoPedido(order).length
    return acc + (internos.length ? (uniqueMaterials.size || 1) : 0) + apoios
  }, 0)

  // Tempo médio de espera
  const avgWaitTime = filteredOrders.length > 0 
    ? Math.floor(filteredOrders.reduce((acc, o) => acc + getWaitTimeInMinutes(o.registeredAt), 0) / filteredOrders.length)
    : 0

  const getOrderTubes = (order: LabAttendanceOrder) => {
    const exams = (order.exams || []).filter(e => !isApoio(e))
    const internos: any[] = tubosDosExames(exams)
    const apoio = apoiosDoPedido(order).map(([id, nome]) => ({
      type: `apoio:${id}`, label: `Alíquota separada — Apoio: ${nome}`, volume: 'alíquota', color: 'bg-muted-foreground',
      apoioNome: nome, codigo: codigoAliquotaApoio(order, id),
    }))
    return [...internos, ...apoio]
  }

  // Exame com mais de um material aceito: o coletor escolhe; o tubo segue o material
  const materiaisDoExame = (exam: any): string[] => {
    const cat: any = (registersContext?.exams || []).find((c: any) => c.id === exam.examId)
    return Array.isArray(cat?.selectedMaterials) ? cat.selectedMaterials : []
  }
  const recipienteDoLaudo = (exam: any, material: string): string | null => {
    const cat: any = (registersContext?.exams || []).find((c: any) => c.id === exam.examId)
    const mat = cadTubos.materiais.find(m => m.nome.localeCompare(material, 'pt-BR', { sensitivity: 'base' }) === 0)
    return (mat && cat?.materialTubos?.[mat.id]?.recipiente_id) || null
  }
  const trocarMaterial = (order: LabAttendanceOrder, exam: any, material: string) => {
    const labGuides = ((order as any).labGuides || []).map((g: any) => ({
      ...g,
      exams: (g.exams || []).map((e: any) => ((e.examId || e.id) === exam.examId && e.code === exam.code)
        ? { ...e, material, recipienteId: recipienteDoLaudo(exam, material) }
        : e),
    }))
    updateOrder(order.id, { labGuides } as any)
  }

  const addAudit = (order: LabAttendanceOrder, action: any, details?: string) => {

    const trail = order.auditTrail || []
    const newEntry = {
      action,
      timestamp: new Date().toISOString(),
      userId: user?.id || 'unknown',
      userName: tempResponsible[order.id]?.name || user?.name || 'Sistema',
      details
    }
    updateOrder(order.id, { auditTrail: [...trail, newEntry] } as any)
  }

  const handleStart = (order: LabAttendanceOrder) => {
    setExpandedId(order.id)
    addAudit(order, 'opened')
  }

  const handleConfirmColeta = async (order: LabAttendanceOrder) => {
    const currentResponsible = tempResponsible[order.id]?.name || user?.name || 'Sistema'
    const responsavel = { id: tempResponsible[order.id]?.id || user?.id || null, name: currentResponsible }
    const sel = selectedTubes[order.id] || []
    // Horário de cada tubo marcado → copiado para cada exame do tubo (mesmo campo collectedAt que a Recepção preenche e o Apoio envia como DataColeta/HoraColeta)
    const porExame = new Map<string, string>()
    const antes: any[] = [], depois: any[] = []
    for (const t of sel) {
      const v = horarioTubo(order, t)
      const d = new Date(v)
      if (!v || isNaN(d.getTime())) { toast.error('Informe o horário da coleta de cada tubo marcado'); return }
      if (d.getTime() > Date.now() + 5 * 60000) { toast.error('O horário da coleta não pode estar no futuro'); return }
      const iso = d.toISOString()
      const rec = recepcaoTubo(order, t)
      antes.push({ tubo: t, recepcao: rec || null }); depois.push({ tubo: t, collectedAt: iso, alterado: !!rec && new Date(rec).getTime() !== d.getTime() })
      ;(order.exams || []).filter(e => examMatchesTube(e, t)).forEach((e: any) => porExame.set(`${e.examId}|${e.code}`, iso))
    }
    // Exames de apoio: a marcação vale por alíquota (coleta parcial)
    const labGuides = ((order as any).labGuides || []).map((g: any) => ({
      ...g, exams: (g.exams || []).map((e: any) => {
        const iso = porExame.get(`${e.examId || e.id}|${e.code}`)
        if (iso) return { ...e, collected: true, isColeta: true, collectedAt: iso, collectedBy: responsavel }
        if (isApoio(e)) return { ...e, collected: false }
        return e
      }),
    }))
    if (canSetCollectionDone((order as any).status)) {
      updateOrder(order.id, { status: 'collection_done', labGuides } as any)
    } else {
      updateOrder(order.id, { labGuides } as any)
    }
    ;(supabase as any).rpc('lab_coleta_registrar', { _pedido: order.id, _detalhes: { antes: { tubos: antes }, depois: { tubos: depois, responsavel } } })
      .then(({ error }: any) => error && console.error('auditoria coleta', error))
    addAudit(order, 'confirmed', `Coleta realizada por ${currentResponsible}${depois.some(d => d.alterado) ? ' (horário da Recepção corrigido)' : ''}`)
    toast.success('Coleta Realizada com sucesso!')
    setExpandedId(null)
  }

  const handleReprint = (order: LabAttendanceOrder) => {
    addAudit(order, 'reprinted')
    toast.info('Etiquetas enviadas para a impressora.')
  }

  const abrirAdiar = (order: LabAttendanceOrder) => {
    setMotivoAdiar('')
    setJustificativaAdiar('')
    setAdiarOrder(order)
  }

  const handleCancel = () => {
    if (!adiarOrder || !motivoAdiarSelecionado) {
      toast.error('Selecione o motivo para adiar ou não coletar')
      return
    }
    if (motivoAdiarSelecionado.exige_justificativa && justificativaAdiar.trim().length < 3) {
      toast.error('Informe a justificativa do motivo selecionado')
      return
    }
    const tipo = TIPOS_MOTIVO.find(t => t.v === motivoAdiarSelecionado.tipo)?.l || motivoAdiarSelecionado.tipo
    const detalhes = `${tipo}: ${motivoAdiarSelecionado.descricao}${motivoAdiarSelecionado.gera_recoleta ? ' · gera recoleta' : ''}${justificativaAdiar.trim() ? ` · ${justificativaAdiar.trim()}` : ''}`
    addAudit(adiarOrder, 'postponed', detalhes)
    setAdiarOrder(null)
    setExpandedId(null)
    toast.info('Coleta adiada.')
  }

  // Horário vindo da Recepção (se algum exame do tubo já tiver)
  const recepcaoTubo = (order: LabAttendanceOrder, tubeType: string): string | undefined =>
    (order.exams || []).filter(e => examMatchesTube(e, tubeType)).map((e: any) => e.collectedAt).find(Boolean)
  const paraLocal = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
  const horarioTubo = (order: LabAttendanceOrder, tubeType: string) => {
    const v = horarios[order.id]?.[tubeType]
    if (v) return v
    const rec = recepcaoTubo(order, tubeType)
    return paraLocal(rec ? new Date(rec) : new Date())
  }
  const setHorarioTubo = (orderId: string, tubeType: string, v: string) =>
    setHorarios(prev => ({ ...prev, [orderId]: { ...(prev[orderId] || {}), [tubeType]: v } }))

  const toggleTube = (orderId: string, tubeType: string) => {
    setSelectedTubes(prev => {
      const current = prev[orderId] || []
      const next = current.includes(tubeType) ? current.filter(t => t !== tubeType) : [...current, tubeType]
      return { ...prev, [orderId]: next }
    })
  }

  const handleCredentialChange = async (orderId: string, field: 'username' | 'password', value: string) => {
    setResponsibleCredentials(prev => {
      const next = { ...prev, [field]: value }
      
      // Reconhecimento automático de crachá (bipado)
      if (next.username && next.username.length >= 4) {
        // Tentamos buscar o perfil pelo badge_code
        // O leitor geralmente envia o código limpo, mas adicionamos suporte a * se vier no bip
        const cleanCode = next.username.replace(/\*/g, '').toUpperCase();
        
        (async () => {
          const { data: profile, error } = await supabase
            .from('profiles')
            .select('id, full_name, badge_code')
            .eq('badge_code', cleanCode)
            .single()

          if (profile) {
            setTempResponsible(prevTemp => ({
              ...prevTemp,
              [orderId]: { id: profile.id, name: profile.full_name }
            }))
            setIsChangingResponsible(null)
            setResponsibleCredentials({ username: '', password: '' })
            toast.success(`Técnico identificado: ${profile.full_name}`)
          }
        })()
      }
      
      return next
    })
  }

  return (

    <div className="space-y-6">
      <RecoletasTriagemSection />
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Fila de Coleta</h1>
          <p className="text-sm text-muted-foreground">Gerencie a fila de pacientes aguardando e registre a coleta de amostras.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => {
              setLoading(true)
              refresh().finally(() => setLoading(false))
            }}
            className="gap-2 h-10 border-border"
          >
            <RotateCw className={cn("h-4 w-4", loading && "animate-spin")} />
            Atualizar
          </Button>
          <Button 
            variant="outline" 
            onClick={() => navigate('/app/dashboard')}
            className="gap-2 h-10 border-border"
          >
            <Menu className="h-4 w-4" />
            Menu do Sistema
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 bg-yellow-50 border-yellow-100 flex items-center justify-between">
          <div>
            <p className="text-xs text-yellow-800 font-bold uppercase tracking-wider">Pacientes Aguardando</p>
            {loading ? <Skeleton className="h-9 w-12 mt-1" /> : (
              <p className="text-3xl font-black text-yellow-900 mt-1">{totalWaiting}</p>
            )}
          </div>
          <div className="bg-yellow-200/50 p-2 rounded-xl">
            <User className="h-6 w-6 text-yellow-700" />
          </div>
        </Card>
        <Card className="p-4 bg-purple-50 border-purple-100 flex items-center justify-between">
          <div>
            <p className="text-xs text-purple-800 font-bold uppercase tracking-wider">Tubos Necessários</p>
            {loading ? <Skeleton className="h-9 w-24 mt-1" /> : (
              <p className="text-3xl font-black text-purple-900 mt-1">{totalTubes} tubos</p>
            )}
          </div>
          <div className="bg-purple-200/50 p-2 rounded-xl">
            <Beaker className="h-6 w-6 text-purple-700" />
          </div>
        </Card>
        <Card className="p-4 bg-emerald-50 border-emerald-100 flex items-center justify-between">
          <div>
            <p className="text-xs text-emerald-800 font-bold uppercase tracking-wider">Tempo Médio de Esp.</p>
            {loading ? <Skeleton className="h-9 w-20 mt-1" /> : (
              <p className="text-3xl font-black text-emerald-900 mt-1">{avgWaitTime} min</p>
            )}
          </div>
          <div className="bg-emerald-200/50 p-2 rounded-xl">
            <ClipboardList className="h-6 w-6 text-emerald-700" />
          </div>
        </Card>
      </div>

      <div className="flex flex-col gap-4 bg-card p-4 rounded-xl border border-border">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="relative flex-1 min-w-[280px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input 
              className="w-full pl-9 pr-4 py-2 rounded-lg border border-input bg-background focus:ring-2 focus:ring-primary/20 outline-none transition-all" 
              placeholder="Buscar por nome, CPF ou protocolo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <select 
              className="h-10 px-3 rounded-lg border border-input bg-background text-sm font-medium outline-none focus:ring-2 focus:ring-primary/20 min-w-[160px]"
              value={filterWorkbench}
              onChange={(e) => setFilterWorkbench(e.target.value)}
            >
              <option value="all">Todas as Bancadas</option>
              {workbenches.map(wb => (
                <option key={wb.id} value={wb.id}>{wb.name}</option>
              ))}
            </select>
            
            <Button 
              variant="outline" 
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className={cn("gap-2 h-10 border-border", showAdvancedFilters && "bg-primary/5 border-primary/30 text-primary")}
            >
              <Filter className="h-4 w-4" />
              Filtros Avançados
              <ChevronDown className={cn("h-4 w-4 transition-transform", showAdvancedFilters && "rotate-180")} />
            </Button>
            
            {(search !== '' || filterWorkbench !== 'all' || filterConvenio !== 'all' || filterWaitTime !== 'all') && (
              <Button 
                variant="ghost" 
                onClick={() => {
                  setSearch('')
                  setFilterWorkbench('all')
                  setFilterConvenio('all')
                  setFilterWaitTime('all')
                }}
                className="h-10 text-muted-foreground hover:text-destructive"
              >
                Limpar
              </Button>
            )}
          </div>
        </div>

        {showAdvancedFilters && (
          <div className="flex flex-wrap gap-4 pt-4 border-t border-border animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="flex flex-col gap-1.5 min-w-[200px]">
              <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground ml-1">Convênio / Plano</label>
              <select 
                className="h-10 px-3 rounded-lg border border-input bg-background text-sm font-medium outline-none focus:ring-2 focus:ring-primary/20"
                value={filterConvenio}
                onChange={(e) => setFilterConvenio(e.target.value)}
              >
                <option value="all">Todos os Planos</option>
                <option value="Particular">Particular</option>
                {convenios.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5 min-w-[200px]">
              <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground ml-1">Tempo de Espera</label>
              <select 
                className="h-10 px-3 rounded-lg border border-input bg-background text-sm font-medium outline-none focus:ring-2 focus:ring-primary/20"
                value={filterWaitTime}
                onChange={(e) => setFilterWaitTime(e.target.value as any)}
              >
                <option value="all">Qualquer tempo</option>
                <option value="low">Curto (&lt; 15 min)</option>
                <option value="medium">Médio (15 - 30 min)</option>
                <option value="high">Longo (&gt; 30 min)</option>

              </select>
            </div>

            <div className="flex flex-col gap-1.5 min-w-[200px]">
              <label className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground ml-1">Data do Pedido</label>
              <Button variant="outline" className="gap-2 h-10 border-border justify-start font-normal text-muted-foreground">
                <Clock className="h-4 w-4" />
                Intervalo: <span className="text-primary font-bold">Hoje</span>
              </Button>
            </div>
          </div>
        )}
      </div>


      <div className="space-y-3">
        {loading ? (
          Array(3).fill(0).map((_, i) => (
            <Card key={i} className="p-4 border-border">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-6">
                  <Skeleton className="h-8 w-32" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-48" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                </div>
                <div className="flex items-center gap-6">
                  <Skeleton className="h-3 w-12" />
                  <Skeleton className="h-8 w-24" />
                </div>
              </div>
            </Card>
          ))
        ) : filteredOrders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-gray-300 p-12 flex flex-col items-center justify-center text-center">
            <div className="h-20 w-20 rounded-full bg-gray-50 flex items-center justify-center mb-6">
              <ClipboardList className="h-10 w-10 text-gray-300" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">Fila de coleta vazia</h3>
            <p className="text-gray-500 max-w-sm mb-8">
              Não há atendimentos aguardando coleta no momento {filterWorkbench !== 'all' ? 'para esta bancada' : ''}. 
              Novos pedidos realizados na recepção aparecerão aqui automaticamente.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Button 
                variant="outline" 
                onClick={() => {
                  setLoading(true);
                  refresh().finally(() => setLoading(false));
                }}
                className="gap-2 h-10"
              >
                <RotateCw className={cn("h-4 w-4", loading && "animate-spin")} />
                Verificar novos pedidos
              </Button>
              {(search !== '' || filterWorkbench !== 'all' || filterConvenio !== 'all' || filterWaitTime !== 'all') && (
                <Button 
                  variant="ghost" 
                  onClick={() => {
                    setSearch('');
                    setFilterWorkbench('all');
                    setFilterConvenio('all');
                    setFilterWaitTime('all');
                  }}
                  className="h-10"
                >
                  Limpar todos os filtros
                </Button>
              )}

            </div>
          </div>
        ) : (
          filteredOrders.map((order) => {
            const isExpanded = expandedId === order.id
            const tubesSelected = selectedTubes[order.id] || []

            return (
              <Card key={order.id} className={cn(
                "overflow-hidden border-border transition-all duration-300",
                isExpanded ? "ring-2 ring-primary/20 shadow-xl" : "hover:border-primary/30"
              )}>
                <div className="p-4 flex items-center justify-between bg-card">
                  <div className="flex items-center gap-6">
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Protocolo</p>
                      <p className="font-mono text-sm font-bold bg-muted px-2 py-0.5 rounded leading-none">{order.protocol || order.orderNumber}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="font-bold text-foreground leading-none">{order.patientName}</p>
                      <div className="flex flex-col">
                        <p className="text-xs text-muted-foreground">
                          {order.patientGender === 'M' || order.patientGender === 'male' ? 'Masc' : 
                           order.patientGender === 'F' || order.patientGender === 'female' ? 'Fem' : 'N/I'}, {calculateAge(order.patientBirthDate)} anos • {order.convenioName || 'Particular'}
                        </p>
                        <p className="text-[10px] text-primary font-medium mt-0.5 truncate max-w-[300px]" title={order.exams?.map(e => e.name).join(', ')}>
                          {order.exams?.map(e => e.name).join(', ')}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-8">
                    <div className="flex flex-col items-end gap-1">
                      <div className="flex gap-1.5">
                        {getOrderTubes(order).map(t => (
                          <div key={t.type} className={cn("w-3 h-3 rounded-full", t.color)} title={t.label}></div>
                        ))}
                      </div>
                      <p className="text-[10px] text-muted-foreground font-medium">
                        {order.exams?.length || 0} exames
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Espera</p>
                      <p className="text-sm font-black text-red-600">
                        {getWaitTimeInMinutes(order.registeredAt)} min
                      </p>
                    </div>
                    {isExpanded ? (
                      <Button variant="ghost" size="sm" onClick={() => setExpandedId(null)} className="rounded-full h-8 w-8 p-0 hover:bg-muted">
                        <X className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button onClick={() => handleStart(order)} size="sm" className="gradient-bg text-white shadow-lg shadow-primary/20 hover:scale-[1.02] active:scale-[0.98] transition-all">
                        Iniciar →
                      </Button>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div className="border-t border-border bg-muted/20 animate-in slide-in-from-top-2 duration-300">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-0">
                      <div className="p-6 border-r border-border space-y-4">
                        <div className="flex items-center gap-2">
                          <Beaker className="h-5 w-5 text-primary" />
                          <h3 className="font-bold">Materiais para Coleta</h3>
                        </div>
                        <div className="space-y-3">
                          {getOrderTubes(order).map(tube => (
                            <div key={tube.type} className={cn(
                              "p-4 rounded-xl border border-border transition-all cursor-pointer group",
                              tubesSelected.includes(tube.type) ? "bg-emerald-50 border-emerald-200" : "bg-card hover:border-primary/30"
                            )} onClick={() => toggleTube(order.id, tube.type)}>
                              <div className="flex items-start gap-3">
                                <div className={cn("mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-all", 
                                  tubesSelected.includes(tube.type) ? "bg-emerald-500 border-emerald-500 text-white" : "bg-background border-input"
                                )}>
                                  {tubesSelected.includes(tube.type) && <Check className="h-3.5 w-3.5 font-bold" />}
                                </div>
                                <div className="flex-1 space-y-1">
                                  <div className="flex items-center gap-2">
                                    <div className={cn("w-3 h-3 rounded-full", tube.color)} style={tube.color ? undefined : { backgroundColor: tube.hex }}></div>
                                    <p className="text-sm font-bold text-foreground">{tube.label} ({tube.volume})</p>
                                  </div>
                                  <p className="text-xs text-muted-foreground">
                                    Exames: {order.exams
                                      ?.filter(exam => examMatchesTube(exam, tube.type))
                                      .map(exam => isApoio(exam) ? `${exam.name} (Apoio: ${(exam as any).apoioNome || ''})` : exam.name)
                                      .join(', ')}
                                  </p>

                                  {[...new Set(order.exams
                                    ?.filter(exam => examMatchesTube(exam, tube.type))
                                    .map(exam => isApoio(exam) ? null : avisoTubo(exam))
                                    .filter(Boolean))].map(a => (
                                    <p key={a as string} className="flex items-center gap-1 text-[11px] font-semibold text-amber-600"><AlertCircle className="h-3 w-3" />{a}</p>
                                  ))}
                                  {order.exams
                                    ?.filter(exam => examMatchesTube(exam, tube.type) && !isApoio(exam) && materiaisDoExame(exam).length > 1)
                                    .map(exam => (
                                      <label key={`${exam.examId}-${exam.code}`} className="flex items-center gap-2 text-[11px]" onClick={ev => ev.stopPropagation()}>
                                        <span className="text-muted-foreground">Material de {exam.name}:</span>
                                        <select value={exam.material} onChange={ev => trocarMaterial(order, exam, ev.target.value)} className="rounded border border-input bg-background px-1.5 py-0.5">
                                          {[...new Set([exam.material, ...materiaisDoExame(exam)])].map(m => <option key={m} value={m}>{m}</option>)}
                                        </select>
                                      </label>
                                    ))}
                                  {tubesSelected.includes(tube.type) && (
                                    <div className="flex flex-wrap items-center gap-2 pt-1" onClick={ev => ev.stopPropagation()}>
                                      <span className="text-[11px] font-semibold text-foreground">Horário da coleta:</span>
                                      <input type="datetime-local" className="rounded border border-input bg-background px-1.5 py-0.5 text-[11px]"
                                        value={horarioTubo(order, tube.type)} max={paraLocal(new Date())}
                                        onChange={ev => setHorarioTubo(order.id, tube.type, ev.target.value)} />
                                      {recepcaoTubo(order, tube.type) && (
                                        <span className="text-[10px] font-semibold text-amber-600">Horário vindo da Recepção — confirme ou corrija</span>
                                      )}
                                    </div>
                                  )}
                                  {(tube as any).apoioNome ? (
                                    <p className="text-[10px] font-mono font-bold text-primary">Rótulo: {(tube as any).codigo} · APOIO {String((tube as any).apoioNome).toUpperCase()}</p>
                                  ) : (
                                    <p className="text-[10px] font-mono font-bold text-primary">Rótulo: {order.protocol}-A</p>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="p-6 space-y-6 flex flex-col">
                        <div className="flex-1 space-y-6">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Responsável pela Coleta</label>
                              <button 
                                onClick={() => setIsChangingResponsible(isChangingResponsible === order.id ? null : order.id)}
                                className="text-[10px] font-bold text-primary hover:underline uppercase"
                              >
                                {isChangingResponsible === order.id ? 'Cancelar' : 'Alterar'}
                              </button>
                            </div>
                            
                            {isChangingResponsible === order.id ? (
                              <div className="space-y-2 p-3 bg-primary/5 border border-primary/20 rounded-xl animate-in fade-in zoom-in-95 duration-200">
                                <p className="text-[10px] font-medium text-primary mb-2 flex items-center gap-1">
                                  <Beaker className="h-3 w-3" /> Bipe o Crachá do Técnico
                                </p>
                                <div className="grid grid-cols-1 gap-2">
                                  <input 
                                    autoFocus
                                    type="text" 
                                    placeholder="Aguardando bipagem do crachá..."
                                    className="h-10 px-3 bg-background border-2 border-primary/40 rounded-lg text-sm outline-none focus:ring-4 focus:ring-primary/20 w-full font-mono text-center tracking-[0.2em]"
                                    value={responsibleCredentials.username}
                                    onChange={(e) => handleCredentialChange(order.id, 'username', e.target.value)}
                                  />
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 p-3 bg-card border border-border rounded-xl">
                                <div className="w-8 h-8 rounded-full gradient-bg flex items-center justify-center text-[10px] font-bold text-white shadow-sm">
                                  {(tempResponsible[order.id]?.name || user?.name || 'US').substring(0,2).toUpperCase()}
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-sm font-bold text-foreground leading-tight">
                                    {tempResponsible[order.id]?.name || user?.name || 'Usuário logado'}
                                  </span>
                                  <span className="text-[10px] text-muted-foreground font-medium">Técnico em Coleta</span>
                                </div>
                              </div>
                            )}
                          </div>


                          <div className="space-y-3">
                            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                              <History className="h-3 w-3" /> Trilha de Auditoria
                            </label>
                            <div className="space-y-2 max-h-32 overflow-y-auto pr-2 custom-scrollbar">
                              {order.auditTrail?.slice().reverse().map((entry, idx) => {
                                const time = entry.timestamp ? new Date(entry.timestamp) : null;
                                const isValid = time && !isNaN(time.getTime());
                                return (
                                  <div key={idx} className="flex gap-3 text-[11px] leading-tight">
                                    <div className="text-muted-foreground whitespace-nowrap pt-0.5">
                                      {isValid ? time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                                    </div>
                                    <div>
                                      <span className="font-bold text-foreground">
                                        {entry.action === 'opened' ? 'Iniciou atendimento' : 
                                         entry.action === 'confirmed' ? 'Confirmou coleta' :
                                         entry.action === 'reprinted' ? 'Reimprimiu etiquetas' : 'Adiou atendimento'}
                                      </span>
                                      <span className="text-muted-foreground ml-1">por {entry.userName}</span>
                                      {entry.details && <p className="mt-0.5 text-[10px] text-muted-foreground">{entry.details}</p>}
                                    </div>
                                  </div>
                                );
                              })}
                              {(!order.auditTrail || order.auditTrail.length === 0) && (
                                <p className="text-[11px] text-muted-foreground italic">Nenhum histórico registrado.</p>
                              )}
                            </div>
                          </div>

                          <div className="space-y-2">
                            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Observações (Opcional)</label>
                            <textarea className="w-full h-20 p-3 bg-card border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary/20 outline-none transition-all resize-none" placeholder="Dificuldade no acesso venoso, etc..." />
                          </div>

                          {tubesSelected.length === 0 && (
                            <div className="flex items-start gap-2 p-3 bg-red-50 text-red-700 rounded-xl border border-red-100 animate-pulse">
                              <AlertCircle className="h-4 w-4 mt-0.5" />
                              <p className="text-xs font-bold leading-none py-1">Selecione pelo menos um tubo para confirmar a coleta</p>
                            </div>
                          )}
                        </div>

                        <div className="space-y-3 pt-4 border-t border-border mt-auto">
                          <Button 
                            onClick={() => handleConfirmColeta(order)} 
                            className="w-full h-12 gradient-bg text-white font-bold text-base shadow-lg shadow-primary/20 disabled:opacity-50 transition-all"
                            disabled={tubesSelected.length === 0}
                          >
                            <Check className="h-5 w-5 mr-2" /> Confirmar Coleta
                          </Button>
                          <div className="grid grid-cols-2 gap-3">
                            <Button variant="outline" onClick={() => abrirAdiar(order)} className="h-10 border-border text-xs font-bold uppercase tracking-wider">Adiar Coleta</Button>
                            <Button variant="outline" onClick={() => handleReprint(order)} className="h-10 border-border text-xs font-bold uppercase tracking-wider flex gap-2">
                              <Printer className="h-4 w-4" /> Etiquetas
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </Card>
            )
          })
        )}
      </div>

      <Dialog open={!!adiarOrder} onOpenChange={open => { if (!open) setAdiarOrder(null) }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Adiar ou não coletar</DialogTitle>
            <DialogDescription>Selecione um dos motivos liberados para a Coleta.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label htmlFor="motivo-adiar">Motivo *</Label>
              <select id="motivo-adiar" className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm" value={motivoAdiar} onChange={e => setMotivoAdiar(e.target.value)} disabled={carregandoMotivos || !!erroMotivos}>
                <option value="">{carregandoMotivos ? 'Carregando motivos...' : 'Selecione um motivo'}</option>
                {motivosColeta.map(m => <option key={m.id} value={m.id}>{m.descricao} — {TIPOS_MOTIVO.find(t => t.v === m.tipo)?.l}{m.gera_recoleta ? ' · gera recoleta' : ''}</option>)}
              </select>
              {erroMotivos && <p className="mt-1 text-xs text-destructive">{erroMotivos}</p>}
              {!carregandoMotivos && !erroMotivos && motivosColeta.length === 0 && <p className="mt-1 text-xs text-muted-foreground">Nenhum motivo ativo foi liberado para a Coleta.</p>}
            </div>
            {motivoAdiarSelecionado?.exige_justificativa && <div>
              <Label htmlFor="justificativa-adiar">Justificativa *</Label>
              <Textarea id="justificativa-adiar" value={justificativaAdiar} onChange={e => setJustificativaAdiar(e.target.value)} placeholder="Informe a justificativa" />
            </div>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdiarOrder(null)}>Cancelar</Button>
            <Button onClick={handleCancel} disabled={!motivoAdiarSelecionado || carregandoMotivos}>Confirmar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

