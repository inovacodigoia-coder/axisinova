/** Presentation-only overrides travel with the existing template HTML, not clinical data. */
export const LAUDO_FONTS = ['Arial', 'Times New Roman', 'Courier New', 'Georgia', 'Verdana'] as const
export interface LaudoLayout {
  title?: string
  subtitle?: string
  material?: string
  methodology?: string
  laboratoryName?: string
  laboratorySubtitle?: string
  footerText?: string
  fontFamily?: string
  fontSize?: number
  fields?: Record<string, { label?: string; section?: string }>
}
const marker = /<span\s+data-laudo-layout="([^"]*)"\s*>\s*<\/span>/g
export function limparLayoutLaudo(html = '') { return html.replace(marker, '') }
export function lerLayoutLaudo(html = ''): LaudoLayout {
  const match = /data-laudo-layout="([^"]*)"/.exec(html)
  if (!match) return {}
  try {
    const raw = JSON.parse(decodeURIComponent(match[1]))
    const layout: LaudoLayout = {}
    for (const key of ['title', 'subtitle', 'material', 'methodology', 'laboratoryName', 'laboratorySubtitle', 'footerText'] as const) {
      if (typeof raw[key] === 'string') layout[key] = raw[key]
    }
    if (LAUDO_FONTS.some(f => f === raw.fontFamily)) layout.fontFamily = raw.fontFamily
    if (Number.isFinite(raw.fontSize) && raw.fontSize >= 8 && raw.fontSize <= 18) layout.fontSize = raw.fontSize
    if (raw.fields && typeof raw.fields === 'object') {
      layout.fields = Object.fromEntries(Object.entries(raw.fields).flatMap(([id, field]: [string, any]) => {
        if (!field || typeof field !== 'object') return []
        return [[id, { ...(typeof field.label === 'string' ? { label: field.label } : {}), ...(typeof field.section === 'string' ? { section: field.section } : {}) }]]
      }))
    }
    return layout
  } catch { return {} }
}
export function gravarLayoutLaudo(html: string, layout: LaudoLayout) {
  return `${limparLayoutLaudo(html)}<span data-laudo-layout="${encodeURIComponent(JSON.stringify(layout))}"></span>`
}
export function campoDoLaudo(layout: LaudoLayout, row: any) {
  return layout.fields?.[String(row.parameterId)]
}