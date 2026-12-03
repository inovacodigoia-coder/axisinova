import DOMPurify from 'dompurify'
import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase } from '@/integrations/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Loader2, Lock, FileText, AlertCircle, AlertTriangle, Download, X, Printer, RefreshCw } from 'lucide-react'
import { format, parseISO, isValid } from 'date-fns'
import LaudoDocument from '@/components/lab/LaudoDocument'
import PortalChatBubble from '@/components/portal/PortalChatBubble'
import { dataLocalSaoPaulo } from '@/lib/workMapFilters'
import { erroPeriodoPortal, normalizarNomePortal } from '@/lib/portalBusca'
import { PortalDatePicker } from '@/components/lab/portals/PortalDatePicker'

interface PortalExam {
  id: string
  name: string | null
  code: string | null
  status: string
  released_at: string | null
  blocked?: boolean
  recollection?: { requestedAt?: string | null } | null
}

interface PortalOrder {
  id: string
  protocol: string
  order_number: string
  patient_name: string | null
  status: string
  created_at: string
  delivery_date: string | null
  origin_name: string | null
  doctor_name: string | null
  convenio_name: string | null
  exams: PortalExam[]
}

interface PortalBranding {
  brand_name: string | null
  logo_url: string | null
}

interface PortalPayload {
  ok: boolean
  error?: string
  access?: { name: string; type: string; access_code: string }
  company?: { name: string } | null
  branding?: PortalBranding | null
  orders?: PortalOrder[]
}

const ORDER_STATUS_LABELS: Record<string, string> = {
  waiting: 'Aguardando',
  waiting_collection: 'Aguardando',
  collection_done: 'Coleta realizada',
  open: 'Aberto',
  in_analysis: 'Em Análise',
  validation: 'Em Análise',
  released: 'Liberado',
  completed: 'Concluído',
  cancelled: 'Cancelado',
  authorized: 'Aberto',
}

const EXAM_STATUS_LABELS: Record<string, string> = {
  open: 'Aberto',
  pending: 'Aguardando',
  typed: 'Em Análise',
  digitized: 'Em Análise',
  in_analysis: 'Em Análise',
  released: 'Liberado',
  cancelled: 'Cancelado',
}

const ERROR_MESSAGES: Record<string, string> = {
  not_found: 'Código de acesso não encontrado. Confira o link ou o código impresso no comprovante.',
  inactive: 'Este acesso está inativo. Entre em contato com o laboratório.',
  locked: 'Muitas tentativas incorretas. Aguarde 5 minutos e tente novamente.',
  invalid_password: 'Código ou senha incorretos. Confira os dados impressos no comprovante.',
  not_released: 'Este laudo ainda não foi liberado.',
  forbidden: 'Este exame não pertence a este acesso.',
  blocked: 'Exame não disponível para visualização. Em caso de dúvidas, entre em contato com o laboratório responsável pela realização do exame.',
  invalid_period: 'Selecione um período válido de no máximo 30 dias.',
}

interface PortalLaudo {
  protocol: string
  patientName: string
  patientBirthDate: string | null
  patientGender: string | null
  registeredAt: string
  collectionTime: string | null
  approvedAt: string | null
  approvedBy: string | null
  originName: string | null
  doctorName: string | null
  doctorCRM: string | null
  exam: {
    id: string
    name: string
    code: string | null
    material: string | null
    methodology: string | null
    reportObservations: string | null
    internalObservations: string | null
    singlePage: boolean
    template: { header_html: string | null; body_html: string | null; footer_html: string | null } | null
    results: {
      parameterKey: string
      parameterName: string
      value: string | null
      unit: string | null
      referenceRange: string | null
      flag: string | null
      section: string | null
      sortOrder: number
      optional?: boolean | null
    }[]
  }
  settings: {
    labName: string | null
    headerTitle: string | null
    headerSubtitle: string | null
    logoPrimaryUrl: string | null
    logoSecondaryUrl: string | null
    institutionalWarning: string | null
    footerText: string | null
    signatureName: string | null
    signatureRegister: string | null
    signatureImageUrl: string | null
    signatureAutoOnRelease: boolean | null
    signatureIncludeRegister: boolean | null
  } | null
}

function PortalLaudoModal({ laudos, onClose }: { laudos: PortalLaudo[]; onClose: () => void }) {
  const docRef = useRef<HTMLDivElement>(null)
  const first = laudos[0]
  const s = first.settings || ({} as NonNullable<PortalLaudo['settings']>)

  const order = {
    protocol: first.protocol,
    patientName: first.patientName,
    patientBirthDate: first.patientBirthDate,
    patientGender: first.patientGender,
    registeredAt: first.registeredAt,
    collectionTime: first.collectionTime,
    approvedAt: first.approvedAt,
    approvedBy: first.approvedBy,
    originName: first.originName,
    doctorName: first.doctorName,
    doctorCRM: first.doctorCRM,
    exams: laudos.map((l) => ({
      approvedBy: l.approvedBy,
      approvedAt: l.approvedAt,
      examId: l.exam.id,
      name: l.exam.name,
      material: l.exam.material,
      methodology: l.exam.methodology,
      reportObservations: l.exam.reportObservations,
      internalObservations: l.exam.internalObservations,
      singlePage: l.exam.singlePage,
      reportTemplate: l.exam.template,
      results: l.exam.results,
    })),
  }

  const printLaudo = () => {
    if (!docRef.current) return
    const body = window.document.body
    const root = window.document.createElement('div')
    root.id = 'laudo-print-root'
    root.innerHTML = DOMPurify.sanitize(docRef.current.innerHTML)
    body.appendChild(root)
    body.classList.add('printing-laudo')
    let done = false
    const cleanup = () => {
      if (done) return
      done = true
      body.classList.remove('printing-laudo')
      root.remove()
    }
    window.addEventListener('afterprint', cleanup, { once: true })
    window.print()
    setTimeout(cleanup, 1500)
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex flex-col">
      <div className="flex items-center justify-between gap-2 px-4 py-3 bg-background border-b">
        <div className="min-w-0">
          <p className="text-sm font-semibold truncate">
            {laudos.length > 1 ? `Laudos — ${laudos.length} exames` : `Laudo — ${first.exam.name}`}
          </p>
          <p className="text-xs text-muted-foreground truncate">{first.patientName} · Pedido {first.protocol}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button size="sm" variant="outline" onClick={printLaudo}>
            <Printer className="h-4 w-4 mr-1.5" /> Imprimir
          </Button>
          <Button size="sm" onClick={printLaudo}>
            <Download className="h-4 w-4 mr-1.5" /> Baixar PDF
          </Button>
          <Button size="sm" variant="ghost" onClick={onClose} aria-label="Fechar">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-auto bg-muted/40 py-6 px-2">
        <div ref={docRef}>
          <LaudoDocument
            order={order as never}
            companyLogo={s.logoPrimaryUrl || undefined}
            secondaryLogo={s.logoSecondaryUrl || undefined}
            laboratoryName={s.labName || s.headerTitle || 'Laboratório'}
            laboratorySubtitle={s.headerSubtitle || undefined}
            institutionalWarning={s.institutionalWarning || undefined}
            footerText={s.footerText || undefined}
            technicalResponsible={
              s.signatureName
                ? {
                    name: s.signatureName,
                    register: s.signatureIncludeRegister ? s.signatureRegister || '' : '',
                    signatureUrl: s.signatureImageUrl || undefined,
                    role: 'Responsável Técnico',
                  }
                : undefined
            }
          />
        </div>
      </div>
    </div>
  )
}

function PortalBrandHeader({ branding, fallback }: { branding: PortalBranding | null; fallback: string | null }) {
  const name = branding?.brand_name?.trim() || fallback || 'Portal de Acompanhamento'
  return (
    <div className="w-full flex flex-col items-center justify-center gap-2 py-4">
      {branding?.logo_url && (
        <img
          src={branding.logo_url}
          alt={name}
          className="h-24 w-auto max-w-[280px] object-contain"
        />
      )}
      <span className="text-xl sm:text-2xl font-bold text-foreground text-center leading-tight max-w-[92%]">
        {name}
      </span>
    </div>
  )
}

function PortalSoftwareFooter() {
  return (
    <div className="w-full flex justify-center pb-3 pt-2">
      <a
        href="https://www.inovacodigoia.com.br/"
        target="_blank"
        rel="noopener noreferrer"
        className="text-xs text-muted-foreground/80 hover:text-primary transition-colors"
      >
        Axis Inova
      </a>
    </div>
  )
}

function fmt(dateStr?: string | null, withTime = true) {
  if (!dateStr) return '—'
  try {
    const d = parseISO(dateStr)
    if (!isValid(d)) return dateStr
    return format(d, withTime ? 'dd/MM/yyyy HH:mm' : 'dd/MM/yyyy')
  } catch {
    return dateStr
  }
}

function statusTone(status: string) {
  if (status === 'released' || status === 'completed') return 'bg-emerald-100 text-emerald-700 border-emerald-200'
  if (status === 'cancelled') return 'bg-red-100 text-red-700 border-red-200'
  if (status === 'in_analysis' || status === 'validation' || status === 'typed' || status === 'digitized')
    return 'bg-amber-100 text-amber-700 border-amber-200'
  return 'bg-slate-100 text-slate-700 border-slate-200'
}

export default function ExternalPortalPage() {
  const { codigo = '' } = useParams()
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [checking, setChecking] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<PortalPayload | null>(null)
  const [branding, setBranding] = useState<PortalBranding | null>(null)
  const [laudos, setLaudos] = useState<PortalLaudo[] | null>(null)
  const [laudoLoading, setLaudoLoading] = useState<string | null>(null)
  const [laudoError, setLaudoError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [queryName, setQueryName] = useState('')
  const [startDate, setStartDate] = useState(() => dataLocalSaoPaulo(new Date().toISOString()))
  const [endDate, setEndDate] = useState(() => dataLocalSaoPaulo(new Date().toISOString()))
  const [queryError, setQueryError] = useState<string | null>(null)
  const [appliedFilters, setAppliedFilters] = useState('')
  const filterKey = JSON.stringify([queryName, startDate, endDate])
  const periodError = erroPeriodoPortal(startDate, endDate, queryName)
  const searchPending = normalizarNomePortal(search) !== queryName
  const requestId = useRef(0)
  const [pageSize, setPageSize] = useState(10)
  const [page, setPage] = useState(1)

  useEffect(() => {
    const timer = window.setTimeout(() => setQueryName(normalizarNomePortal(search)), 400)
    return () => window.clearTimeout(timer)
  }, [search])

  const searchParams = () => ({
    p_code: codigo, p_password: password, p_name: queryName,
    p_start: startDate || null, p_end: endDate || null,
  })

  const fetchLaudo = async (examId: string): Promise<PortalLaudo | null> => {
    const { data: res, error: err } = await supabase.rpc('portal_fetch_laudo', {
      p_code: codigo,
      p_password: password,
      p_exam_id: examId,
    } as never)
    if (err || !res) return null
    const payload = res as unknown as { ok: boolean; error?: string; laudo?: PortalLaudo }
    await supabase.rpc('portal_log_attempt', {
      p_code: codigo,
      p_success: !!payload?.ok,
      p_action: 'view_laudo',
    } as never)
    if (!payload?.ok || !payload.laudo) {
      setLaudoError(ERROR_MESSAGES[payload?.error || ''] || 'Não foi possível carregar o laudo.')
      return null
    }
    return payload.laudo
  }

  const openAllLaudos = async (order: PortalOrder) => {
    const released = order.exams.filter((e) => e.status === 'released' && !e.blocked)
    if (released.length === 0) return
    setLaudoLoading(`order-${order.id}`)
    setLaudoError(null)
    const results: PortalLaudo[] = []
    for (const exam of released) {
      const l = await fetchLaudo(exam.id)
      if (l) results.push(l)
    }
    if (results.length > 0) setLaudos(results)
    setLaudoLoading(null)
  }

  const openLaudo = async (examId: string) => {
    setLaudoLoading(examId)
    setLaudoError(null)
    const l = await fetchLaudo(examId)
    if (l) setLaudos([l])
    setLaudoLoading(null)
  }

  // Verifica se o código existe (sem senha) para mostrar mensagem clara
  useEffect(() => {
    let alive = true
    ;(async () => {
      const { data: res } = await supabase.rpc('portal_fetch', { p_code: codigo, p_password: '' } as never)
      if (!alive) return
      const payload = res as unknown as PortalPayload | null
      if (payload?.branding) setBranding(payload.branding)
      if (payload && !payload.ok && payload.error && payload.error !== 'invalid_password') {
        setError(ERROR_MESSAGES[payload.error] || 'Não foi possível validar este acesso.')
      }
      setChecking(false)
    })()
    return () => {
      alive = false
    }
  }, [codigo])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const { data: res, error: err } = await supabase.rpc('portal_fetch', searchParams() as never)
    if (err) {
      setError('Falha de conexão. Tente novamente.')
      setLoading(false)
      return
    }
    const payload = res as unknown as PortalPayload
    if (payload?.branding) setBranding(payload.branding)
    await supabase.rpc('portal_log_attempt', {
      p_code: codigo,
      p_success: !!payload?.ok,
      p_action: 'login',
    } as never)
    if (!payload?.ok) {
      setError(ERROR_MESSAGES[payload?.error || ''] || 'Não foi possível acessar.')
    } else {
      setData(payload)
      setAppliedFilters(filterKey)
    }
    setLoading(false)
  }

  // Atualização automática: o portal acompanha o que muda no Detalhes Atendimento e na
  // Digitação de Resultados sem precisar sair e entrar de novo (a cada 30 s com a página
  // visível, ao voltar para a aba e pelo botão Atualizar).
  const [refreshing, setRefreshing] = useState(false)
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null)
  const loggedIn = !!data
  const refresh = async () => {
    if (periodError && data?.access?.type !== 'paciente') return
    const currentRequest = ++requestId.current
    setRefreshing(true)
    setQueryError(null)
    try {
      const { data: res, error: err } = await supabase.rpc('portal_fetch', searchParams() as never)
      if (currentRequest !== requestId.current) return
      if (err || !res) {
        setQueryError('Não foi possível atualizar os pacientes. Tente novamente.')
        return
      }
      const payload = res as unknown as PortalPayload
      if (payload.ok) {
        setData(payload)
        setAppliedFilters(filterKey)
        setUpdatedAt(new Date())
      } else if (payload.error === 'invalid_period') {
        setQueryError(ERROR_MESSAGES.invalid_period)
      } else if (payload.error && payload.error !== 'locked') {
        // Acesso desativado ou senha trocada: volta para a tela de senha
        setData(null)
        setError(ERROR_MESSAGES[payload.error] || 'Não foi possível acessar.')
      }
    } finally {
      if (currentRequest === requestId.current) setRefreshing(false)
    }
  }
  const refreshRef = useRef(refresh)
  refreshRef.current = refresh
  useEffect(() => {
    if (!loggedIn) return
    // Invalida a resposta anterior assim que o filtro muda.
    ++requestId.current
    if (!periodError) void refreshRef.current()
    else setRefreshing(false)
  }, [loggedIn, filterKey, periodError])
  useEffect(() => {
    if (!loggedIn) return
    setUpdatedAt((d) => d ?? new Date())
    const tick = () => { if (document.visibilityState === 'visible') refreshRef.current() }
    const id = window.setInterval(tick, 30000)
    document.addEventListener('visibilitychange', tick)
    window.addEventListener('focus', tick)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
      window.removeEventListener('focus', tick)
    }
  }, [loggedIn])

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/30">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    )
  }

  if (!data) {
    return (
      <div className="min-h-screen flex flex-col bg-muted/30 px-4">
        <PortalBrandHeader branding={branding} fallback={null} />
        <div className="flex items-start justify-center pt-2 pb-8">
        <Card className="w-full max-w-sm">
          <CardHeader className="text-center space-y-1 pt-4 pb-2">
            {!branding?.logo_url && (
              <div className="mx-auto h-11 w-11 rounded-full bg-primary/10 flex items-center justify-center">
                <Lock className="h-5 w-5 text-primary" />
              </div>
            )}
            <CardTitle className="text-lg">Portal de Acompanhamento</CardTitle>
            <p className="text-sm text-muted-foreground">
              Acesso <span className="font-mono font-semibold">{codigo}</span>
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="senha" className="text-sm font-medium">
                  Senha
                </label>
                <Input
                  id="senha"
                  inputMode="numeric"
                  maxLength={12}
                  autoFocus
                  value={password}
                  onChange={(e) => setPassword(e.target.value.replace(/\D/g, ''))}
                  placeholder="Somente números"
                  className="text-center text-2xl tracking-[0.3em] font-mono h-12"
                />
              </div>
              {error && (
                <div className="flex items-start gap-2 text-sm text-destructive bg-destructive/10 rounded-md p-3">
                  <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              <Button type="submit" className="w-full" disabled={loading || password.length < 4}>
                {loading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Acessar
              </Button>
            </form>
          </CardContent>
        </Card>
        </div>
        <PortalSoftwareFooter />
      </div>
    )
  }

  const allOrders = data.orders || []
  const withFilters = ['parceiro', 'local', 'medico'].includes(data.access?.type || '')
  const awaitingFilters = withFilters && (searchPending || appliedFilters !== filterKey || !!periodError)
  const filtered = awaitingFilters || queryError ? [] : allOrders
  const totalPages = withFilters ? Math.max(1, Math.ceil(filtered.length / pageSize)) : 1
  const curPage = Math.min(page, totalPages)
  const orders = withFilters ? filtered.slice((curPage - 1) * pageSize, curPage * pageSize) : filtered

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <header className="bg-background border-b">
        <div className="max-w-3xl mx-auto px-4 py-3">
          <PortalBrandHeader branding={data.branding ?? branding} fallback={data.company?.name ?? null} />
          <p className="text-sm text-muted-foreground text-center">{data.access?.name}</p>
          <div className="mt-1 flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
            {updatedAt && <span>Atualizado às {format(updatedAt, 'HH:mm:ss')}</span>}
            <Button size="sm" variant="ghost" className="h-6 px-2 text-[11px]" disabled={refreshing || (withFilters && !!periodError)} onClick={() => refresh()}>
              <RefreshCw className={`h-3 w-3 mr-1 ${refreshing ? 'animate-spin' : ''}`} /> Atualizar
            </Button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-6 space-y-4">
        {withFilters && (
          <Card>
            <CardContent className="py-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] items-end">
              <div className="space-y-1 sm:col-span-3">
                <label htmlFor="portal-paciente" className="text-xs font-medium text-muted-foreground">Paciente</label>
                <Input
                  id="portal-paciente"
                  placeholder="Buscar pelo nome do paciente"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                />
              </div>
              <PortalDatePicker label="Data inicial" value={startDate} onChange={(value) => { setStartDate(value); setPage(1) }} />
              <PortalDatePicker label="Data final" value={endDate} onChange={(value) => { setEndDate(value); setPage(1) }} />
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">Por página</label>
                <select
                  className="h-10 rounded-md border border-input bg-background px-2 text-sm"
                  value={pageSize}
                  onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1) }}
                >
                  {[10, 20, 30, 40, 50].map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
            </CardContent>
          </Card>
        )}

        {withFilters && periodError && <p role="alert" className="text-sm text-destructive">{periodError}</p>}
        {queryError && <p role="alert" className="text-sm text-destructive">{queryError}</p>}

        {withFilters && (searchPending || refreshing || (awaitingFilters && !periodError && !queryError)) && (
          <div role="status" className="py-10 text-center text-sm text-muted-foreground">
            <Loader2 className="inline h-4 w-4 animate-spin mr-2" /> Buscando pacientes...
          </div>
        )}

        {orders.length === 0 && !awaitingFilters && !refreshing && !queryError && (
          <Card>
            <CardContent className="py-10 text-center text-muted-foreground text-sm">
              {withFilters ? 'Nenhum paciente encontrado para os filtros escolhidos.' : 'Nenhum pedido encontrado para este acesso.'}
            </CardContent>
          </Card>
        )}

        {orders.map((order) => (
          <Card key={order.id}>
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <FileText className="h-4 w-4 text-primary" />
                    Pedido {order.protocol || order.order_number}
                    {order.exams.some((e) => e.status === 'released' && !e.blocked) && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 px-2 text-[11px] ml-1"
                        disabled={laudoLoading === `order-${order.id}`}
                        onClick={() => openAllLaudos(order)}
                      >
                        {laudoLoading === `order-${order.id}` ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <>
                            <Printer className="h-3.5 w-3.5 mr-1" /> Imprimir Liberados
                          </>
                        )}
                      </Button>
                    )}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-1">
                    {order.patient_name} · {fmt(order.created_at)}
                  </p>
                </div>
                <Badge variant="outline" className={statusTone(order.status)}>
                  {ORDER_STATUS_LABELS[order.status] || order.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                <div>Local: {order.origin_name || '—'}</div>
                <div>Solicitante: {order.doctor_name || '—'}</div>
                <div>Convênio: {order.convenio_name || 'Particular'}</div>
                <div>Previsão: {fmt(order.delivery_date)}</div>
              </div>

              {order.exams.length > 0 && (
                <div className="border rounded-md divide-y">
                  {order.exams.map((exam) => {
                    const recRequestedAt = /^\d{4}-\d{2}-\d{2}/.test(exam.recollection?.requestedAt || '')
                      ? exam.recollection?.requestedAt
                      : null
                    const showRec = withFilters && !exam.blocked && !!exam.recollection
                    return (
                    <div key={exam.id} className="flex items-start justify-between gap-3 px-3 py-2">
                      <div className="min-w-0">
                        <span className="text-sm">{exam.name || exam.code}</span>
                        {exam.blocked && (
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            Exame não disponível para visualização. Em caso de dúvidas, entre em contato com o laboratório responsável pela realização do exame.
                          </p>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-1.5 shrink-0 max-w-[62%]">
                        {exam.blocked ? (
                          <Badge variant="outline" className="text-[11px] bg-muted text-muted-foreground">
                            Indisponível
                          </Badge>
                        ) : (
                          <>
                            {showRec && (
                              <Badge
                                variant="outline"
                                className="text-[11px] gap-1 bg-amber-100 text-amber-700 border-amber-200"
                                title={recRequestedAt ? `Recoleta solicitada em ${fmt(recRequestedAt)}` : 'Recoleta solicitada'}
                              >
                                <AlertTriangle className="h-3 w-3 shrink-0" />
                                Recoleta solicitada
                                {recRequestedAt && (
                                  <span className="font-normal opacity-80">· {fmt(recRequestedAt)}</span>
                                )}
                              </Badge>
                            )}
                            <Badge variant="outline" className={`text-[11px] ${statusTone(exam.status)}`}>
                              {EXAM_STATUS_LABELS[exam.status] || exam.status}
                            </Badge>
                            {exam.status === 'released' && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-[11px]"
                                disabled={laudoLoading === exam.id}
                                onClick={() => openLaudo(exam.id)}
                              >
                                {laudoLoading === exam.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <>
                                    <Download className="h-3.5 w-3.5 mr-1" /> Baixar Laudo
                                  </>
                                )}
                              </Button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                    )
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        ))}

        {withFilters && filtered.length > 0 && (
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{filtered.length} pedido(s) · Página {curPage} de {totalPages}</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={curPage <= 1} onClick={() => setPage(curPage - 1)}>Anterior</Button>
              <Button size="sm" variant="outline" disabled={curPage >= totalPages} onClick={() => setPage(curPage + 1)}>Próxima</Button>
            </div>
          </div>
        )}

        {laudoError && (
          <div className="flex items-start gap-2 text-sm text-destructive bg-destructive/10 rounded-md p-3">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>{laudoError}</span>
          </div>
        )}
      </main>

      <PortalSoftwareFooter />

      {withFilters && <PortalChatBubble code={codigo} password={password} />}

      {laudos && laudos.length > 0 && <PortalLaudoModal laudos={laudos} onClose={() => setLaudos(null)} />}
    </div>
  )
}
