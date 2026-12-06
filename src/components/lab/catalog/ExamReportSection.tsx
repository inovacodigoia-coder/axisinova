import { useEffect, useMemo, useState } from 'react'
import DOMPurify from 'dompurify'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { FileText, Eye, Save, Loader2, Settings2 } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/context/AuthContext'
import { useExamReportConfig, LabReportTemplate } from '@/hooks/useExamReportConfig'
import { useLabSettings } from '@/hooks/useLabSettings'
import PDFPreviewModal from '@/components/lab/PDFPreviewModal'
import LaudoDocument from '@/components/lab/LaudoDocument'
import { LaudoTextEditor } from './LaudoTextEditor'
import { LaudoFieldsEditor } from './LaudoFieldsEditor'
import { lerLayoutLaudo, limparLayoutLaudo, gravarLayoutLaudo, type LaudoLayout } from '@/lib/laudoDesigner'
import { isEasLaudo3 } from '@/lib/easLaudo3'
import './examReportDesigner.css'

interface Props {
  data: any
  parameters: any[]
  onChange: (val: any) => void
  configureRequest?: number
  laudoName?: string
}

/** Converte os valores de referência (texto ou lista de faixas) em uma string. */
function formatReference(p: any): string {
  const raw = p?.referenceValues ?? p?.reference
  if (!raw) return '—'
  if (typeof raw === 'string') return raw
  const list = Array.isArray(raw) ? raw : [raw]
  const parts = list
    .map((r: any) => {
      if (!r || typeof r !== 'object') return String(r ?? '')
      if (r.textRange) return String(r.textRange)
      if (r.normalText) return String(r.normalText)
      const min = r.minValue ?? r.min
      const max = r.maxValue ?? r.max
       if (max != null && String(max).trim() && !Number.isFinite(Number(String(max).replace(',', '.')))) return String(max).trim()
       if (min != null && String(min).trim() && !Number.isFinite(Number(String(min).replace(',', '.')))) return String(min).trim()
      if (min != null && max != null) return `${min} - ${max}`
      if (min != null) return `> ${min}`
      if (max != null) return `< ${max}`
      return String(r.description || '')
    })
    .filter(Boolean)
  return parts.length ? parts.join(' | ') : '—'
}

export default function ExamReportSection({ data, parameters, onChange, configureRequest = 0, laudoName }: Props) {
  const { user } = useAuth()
  const { templates, reload, loading } = useExamReportConfig()
  const { settings } = useLabSettings()
  const [previewOpen, setPreviewOpen] = useState(false)
  const [designerOpen, setDesignerOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [draft, setDraft] = useState<Partial<LabReportTemplate> | null>(null)
  const [layoutDraft, setLayoutDraft] = useState<LaudoLayout | null>(null)
  const [editorTab, setEditorTab] = useState('information')
  const [selectedField, setSelectedField] = useState('')
  const selected = templates.find(t => t.id === data.reportTemplateId)
    || (!data.reportTemplateId ? templates.find(t => t.is_default && t.is_active) : undefined)
  const baseEditing = draft || selected || null
  const layout = layoutDraft || lerLayoutLaudo(baseEditing?.header_html || '')
  const editing = useMemo(() => layoutDraft ? { ...baseEditing, header_html: gravarLayoutLaudo(baseEditing?.header_html || '', layoutDraft) } : baseEditing, [baseEditing, layoutDraft])
  const eas3 = isEasLaudo3({ reportTemplate: editing })
  useEffect(() => { setDraft(null); setLayoutDraft(null) }, [data.reportTemplateId, laudoName])
  useEffect(() => {
    if (configureRequest > 0) { setDraft(null); setLayoutDraft(null); setEditorTab('information'); setDesignerOpen(true) }
  }, [configureRequest])

  const previewOrder = useMemo(() => {
    const now = new Date().toISOString()
    return {
      protocol: 'PREVIEW-0001', patientName: 'PACIENTE DE DEMONSTRAÇÃO',
      patientBirthDate: '1990-05-12', patientGender: 'F', registeredAt: now,
      collectionTime: now, doctorName: 'Dr. Exemplo', originName: 'MATRIZ',
      exams: [{
        examId: 'preview', collectedAt: now, code: data.internalCode || '—',
        name: data.name || 'Exame sem nome', material: data.defaultMaterial || 'Soro',
        methodology: data.methodology || '', workbench: 'Pré-visualização', workbenchOrder: 0,
        status: 'liberado', singlePage: !!data.reportSinglePage,
        reportObservations: data.reportObservations || '',
        // Explicit empty template prevents a different catalog template from replacing the preview.
        reportTemplate: editing || {},
        results: parameters.map((p: any, i: number) => ({
          parameterId: String(p.id ?? i), parameterCode: p.name, parameterName: p.name,
          section: p.section || '', reportLabel: p.reportLabel || '',
          value: p.type === 'text' || String(p.type).startsWith('sele') ? 'Resultado' : '0,00',
          unit: p.unit || '', referenceRange: formatReference(p), flag: '', status: 'normal',
        })),
      }],
    }
  }, [data, parameters, editing])

  const openDesigner = () => { setDraft(null); setLayoutDraft(null); setEditorTab('information'); setDesignerOpen(true) }
  const closeDesigner = () => { if (saving) return; setDesignerOpen(false); setDraft(null); setLayoutDraft(null) }
  const applyCustomization = async () => {
    if (!draft && !layoutDraft) { closeDesigner(); return }
    if (!user?.companyId) return
    setSaving(true)
    try {
      const { data: created, error } = await supabase.from('lab_report_templates').insert({
        company_id: user.companyId,
        name: `${data.name || 'Exame'} — ${laudoName || 'Laudo personalizado'}`,
        description: editing?.description || null,
        header_html: DOMPurify.sanitize(editing?.header_html || ''),
        body_html: DOMPurify.sanitize(editing?.body_html || ''),
        footer_html: DOMPurify.sanitize(editing?.footer_html || ''),
        single_page: !!data.reportSinglePage, is_default: false, is_active: true,
      }).select('id').single()
      if (error) throw error
      if (!created) throw new Error('Modelo não retornado')
      await reload()
      onChange({ reportTemplateId: created.id })
      setDraft(null)
      setLayoutDraft(null)
      setDesignerOpen(false)
      toast.success('Personalização aplicada. Clique em Salvar Exame para confirmar.')
    } catch { toast.error('Não foi possível aplicar a personalização') }
    finally { setSaving(false) }
  }

  return <section className="space-y-4 border-t border-border pt-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h3 className="flex min-w-0 items-center gap-2 text-sm font-semibold"><FileText className="h-4 w-4 shrink-0 text-primary" /><span className="break-words">{laudoName || 'Laudo do exame'}</span></h3>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={openDesigner} disabled={loading} className="gap-2"><Settings2 className="h-4 w-4" /> Personalizar laudo</Button>
        <Button onClick={() => setPreviewOpen(true)} disabled={loading} className="gap-2"><Eye className="h-4 w-4" /> Visualizar laudo</Button>
      </div>
    </div>
    <div className="grid gap-4 md:grid-cols-2">
      <div className="space-y-1.5">
        <Label>Modelo de laudo atribuído</Label>
        <Select value={data.reportTemplateId || 'none'} onValueChange={v => { setDraft(null); onChange({ reportTemplateId: v === 'none' ? '' : v }) }}>
          <SelectTrigger><SelectValue placeholder="Selecione um modelo" /></SelectTrigger>
          <SelectContent><SelectItem value="none">Padrão do sistema</SelectItem>{templates.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <label className="flex items-center justify-between gap-3 md:pt-6"><span className="text-sm">Laudo em folha exclusiva</span><Switch checked={!!data.reportSinglePage} onCheckedChange={v => onChange({ reportSinglePage: v })} /></label>
    </div>
    <div className="space-y-1.5"><Label>Observações do laudo</Label><Textarea rows={3} value={data.reportObservations || ''} onChange={e => onChange({ reportObservations: e.target.value })} /></div>

    <Dialog open={designerOpen} onOpenChange={open => { if (!open) closeDesigner() }}>
      <DialogContent className="flex h-[92dvh] w-[96vw] max-w-[1400px] flex-col gap-0 overflow-hidden p-0" aria-describedby={undefined}>
        <DialogHeader className="shrink-0 border-b border-border p-5 pr-12"><DialogTitle className="break-words">Personalizar laudo · {laudoName || data.name}</DialogTitle></DialogHeader>
        <div className="grid min-h-0 flex-1 grid-cols-1 overflow-y-auto lg:grid-cols-[minmax(320px,440px)_minmax(0,1fr)] lg:overflow-hidden">
          <div className="min-w-0 space-y-4 p-4 lg:overflow-y-auto">
            <Tabs value={editorTab} onValueChange={setEditorTab}>
              <TabsList className="h-auto w-full flex-wrap justify-start gap-1">
                <TabsTrigger value="information">Exame</TabsTrigger><TabsTrigger value="fields">Campos</TabsTrigger><TabsTrigger value="institution">Cabeçalho</TabsTrigger><TabsTrigger value="appearance">Aparência</TabsTrigger><TabsTrigger value="texts">Textos</TabsTrigger>
              </TabsList>
              {['information', 'fields', 'institution', 'appearance'].map(tab => <TabsContent key={tab} value={tab}>
                <LaudoFieldsEditor tab={tab} data={data} settings={settings} parameters={parameters} layout={layout} onChange={patch => setLayoutDraft({ ...layout, ...patch })} selectedField={selectedField} onSelectField={setSelectedField} eas3={eas3} />
              </TabsContent>)}
              <TabsContent value="texts" className="space-y-5">
                {(['header_html', 'body_html', 'footer_html'] as const).map(field => <div className="space-y-2" key={field}>
                  <Label>{field === 'header_html' ? 'Texto antes dos resultados' : field === 'body_html' ? 'Texto após os resultados' : 'Texto final do exame'}</Label>
                  <LaudoTextEditor html={field === 'header_html' ? limparLayoutLaudo(baseEditing?.[field] || '') : baseEditing?.[field] || ''} onChange={html => setDraft({ ...(baseEditing || {}), [field]: field === 'header_html' ? gravarLayoutLaudo(html, layout) : html })} />
                </div>)}
              </TabsContent>
            </Tabs>
          </div>
          <div className="min-w-0 overflow-auto bg-muted p-4" aria-label="Prévia do laudo" onClick={e => {
            const target = e.target instanceof Element ? e.target.closest('[data-laudo-field]') : null
            const field = target?.getAttribute('data-laudo-field')
            if (!field) return
            if (field.startsWith('parameter:')) { setSelectedField(field.slice(10)); setEditorTab('fields') }
            else setEditorTab(['laboratoryName', 'laboratorySubtitle', 'footerText'].includes(field) ? 'institution' : 'information')
            requestAnimationFrame(() => document.getElementById(`laudo-${field.startsWith('parameter:') ? 'field-label' : field}`)?.focus())
          }}>
            <div className="catalog-report-preview">
              {loading ? <Loader2 className="m-auto h-8 w-8 animate-spin text-primary" /> : <LaudoDocument
                order={previewOrder as any}
                companyLogo={settings?.report_logo_primary_url || undefined}
                secondaryLogo={settings?.report_logo_secondary_url || undefined}
                laboratoryName={settings?.report_header_title || settings?.lab_name || undefined}
                laboratorySubtitle={settings?.report_header_subtitle || undefined}
                headerStyle={settings?.report_header_style}
                institutionalWarning={settings?.report_institutional_warning || undefined}
                footerText={settings?.report_footer_text || undefined}
                technicalResponsible={{ name: settings?.signature_name || settings?.responsible_name || '', register: settings?.signature_include_register === false ? '' : settings?.signature_register || settings?.responsible_register || '', signatureUrl: settings?.signature_image_url || undefined }}
              />}
            </div>
          </div>
        </div>
        <DialogFooter className="shrink-0 border-t border-border p-4">
          <Button variant="outline" disabled={saving} onClick={closeDesigner}>Cancelar</Button>
          <Button disabled={saving || loading} onClick={applyCustomization} className="gap-2">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Aplicar ao exame</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <PDFPreviewModal isOpen={previewOpen} onClose={() => setPreviewOpen(false)} order={previewOrder as any} hideEditLaudo onDownload={() => window.print()} onPrint={() => window.print()} />
  </section>
}
