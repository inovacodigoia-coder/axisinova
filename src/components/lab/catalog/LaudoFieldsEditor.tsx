import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { LAUDO_FONTS, type LaudoLayout } from '@/lib/laudoDesigner'

interface Props {
  layout: LaudoLayout
  onChange: (patch: Partial<LaudoLayout>) => void
  data: any
  settings: any
  parameters: any[]
  tab: string
  selectedField: string
  onSelectField: (id: string) => void
  eas3: boolean
}
export function LaudoFieldsEditor({ layout, onChange, data, settings, parameters, tab, selectedField, onSelectField, eas3 }: Props) {
  const input = (key: keyof LaudoLayout, label: string, fallback = '') => <div className="space-y-1.5" key={key}>
    <Label htmlFor={`laudo-${key}`}>{label}</Label>
    <Input id={`laudo-${key}`} value={String(layout[key] ?? fallback)} onChange={e => onChange({ [key]: e.target.value })} />
  </div>
  if (tab === 'information') return <div className="space-y-4">
    {input('title', 'Título do exame no laudo', eas3 ? 'URINÁLISE' : data.name)}
    {eas3 && input('subtitle', 'Subtítulo do exame', 'SUMÁRIO DE URINA TIPO I')}
    {input('material', 'Texto do material', data.defaultMaterial || 'Soro')}
    <div className="space-y-1.5"><Label htmlFor="laudo-methodology">Texto do método</Label><Textarea id="laudo-methodology" rows={5} value={layout.methodology ?? data.methodology ?? ''} onChange={e => onChange({ methodology: e.target.value })} /></div>
  </div>
  if (tab === 'institution') return <div className="space-y-4">
    {input('laboratoryName', 'Título do cabeçalho', settings?.report_header_title || settings?.lab_name || '')}
    <div className="space-y-1.5"><Label htmlFor="laudo-laboratorySubtitle">Subtítulo do cabeçalho</Label><Textarea id="laudo-laboratorySubtitle" rows={4} value={layout.laboratorySubtitle ?? settings?.report_header_subtitle ?? ''} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) e.preventDefault() }} onChange={e => onChange({ laboratorySubtitle: e.target.value })} /></div>
    <div className="space-y-1.5"><Label htmlFor="laudo-footerText">Rodapé institucional</Label><Textarea id="laudo-footerText" rows={5} value={layout.footerText ?? settings?.report_footer_text ?? ''} onChange={e => onChange({ footerText: e.target.value })} /></div>
  </div>
  if (tab === 'appearance') return <div className="space-y-4">
    <div className="space-y-1.5"><Label>Fonte das informações do exame</Label><Select value={layout.fontFamily || (eas3 ? 'Courier New' : 'Arial')} onValueChange={fontFamily => onChange({ fontFamily })}><SelectTrigger aria-label="Fonte do exame"><SelectValue /></SelectTrigger><SelectContent>{LAUDO_FONTS.map(f => <SelectItem key={f} value={f}>{f}</SelectItem>)}</SelectContent></Select></div>
    <div className="space-y-1.5"><Label>Tamanho das informações do exame</Label><Select value={String(layout.fontSize || 10)} onValueChange={v => onChange({ fontSize: Number(v) })}><SelectTrigger aria-label="Tamanho da fonte do exame"><SelectValue /></SelectTrigger><SelectContent>{[8,9,10,11,12,14,16,18].map(n => <SelectItem key={n} value={String(n)}>{n} pt</SelectItem>)}</SelectContent></Select></div>
  </div>
  const parameter = parameters.find((p, i) => String(p.id ?? i) === selectedField) || parameters[0]
  const id = parameter ? String(parameter.id ?? parameters.indexOf(parameter)) : ''
  const field = layout.fields?.[id]
  const changeField = (patch: { label?: string; section?: string }) => onChange({ fields: { ...layout.fields, [id]: { ...field, ...patch } } })
  return <div className="space-y-4">
    <div className="max-h-48 space-y-1 overflow-y-auto border-b border-border pb-3">
      {parameters.map((p, i) => { const key = String(p.id ?? i); return <Button key={key} variant={key === id ? 'secondary' : 'ghost'} className="h-auto w-full justify-start whitespace-normal text-left" onClick={() => onSelectField(key)}>{layout.fields?.[key]?.label ?? (p.reportLabel || p.name)}</Button> })}
    </div>
    {parameter && <>
      <div className="space-y-1.5"><Label htmlFor="laudo-field-label">Nome no laudo</Label><Input id="laudo-field-label" value={field?.label ?? (parameter.reportLabel || parameter.name)} onChange={e => changeField({ label: e.target.value })} /></div>
      <div className="space-y-1.5"><Label htmlFor="laudo-field-section">Título da seção</Label><Input id="laudo-field-section" value={field?.section ?? parameter.section ?? ''} onChange={e => {
        const group = parameter.section || ''
        const fields = { ...layout.fields }
        parameters.filter(p => (p.section || '') === group).forEach(p => { const key = String(p.id ?? parameters.indexOf(p)); fields[key] = { ...fields[key], section: e.target.value } })
        onChange({ fields })
      }} /></div>
    </>}
  </div>
}