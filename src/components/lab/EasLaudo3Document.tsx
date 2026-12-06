import { linhasDoLaudo } from '@/lib/laudoParametrosOpcionais'
import { semReferencia } from '@/lib/laudoValorTexto'
import { coletaEasLaudo3 } from '@/lib/easLaudo3'
import DOMPurify from 'dompurify'
import { buildLaudoTagContext, renderLaudoTemplate } from '@/utils/laudoTags'
import { lerLayoutLaudo, limparLayoutLaudo, campoDoLaudo } from '@/lib/laudoDesigner'
import type { CSSProperties } from 'react'

const sections = ['MÉTODO DE COLETA', 'EXAME FÍSICO', 'EXAME QUÍMICO', 'EXAME MICROSCÓPICO DO SEDIMENTO']

/** Exam body only: company header, identity and signatures stay in LaudoDocument. */
export function EasLaudo3Document({ exam, order }: { exam: any; order: any }) {
  const rows = linhasDoLaudo(exam.results || [])
  const collectedLabel = coletaEasLaudo3(exam, order)
  const ctx = buildLaudoTagContext(order, exam)
  const layout = lerLayoutLaudo(exam.reportTemplate?.header_html)
  const templateText = (field: 'header_html' | 'body_html' | 'footer_html') => exam.reportTemplate?.[field]
    ? <div className="laudo-tpl mt-2 whitespace-pre-line text-[10px]" dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(renderLaudoTemplate(field === 'header_html' ? limparLayoutLaudo(exam.reportTemplate[field]) : exam.reportTemplate[field], ctx)) }} />
    : null
  return <section className={`eas3-document exame-section ${layout.fontFamily ? 'laudo-custom-font' : ''} ${layout.fontSize ? 'laudo-custom-size' : ''}`} style={{ '--laudo-font-family': layout.fontFamily, '--laudo-font-size': layout.fontSize ? `${layout.fontSize}pt` : undefined } as CSSProperties}>
    <h3 data-laudo-field="title" className="text-center text-base font-bold">{layout.title ?? 'URINÁLISE'}</h3>
    <div className="mb-2 mt-3 text-xs"><span data-laudo-field="subtitle">{layout.subtitle ?? 'SUMÁRIO DE URINA TIPO I'}</span>
      <p className="mt-1 text-[9px]">[DATA DA COLETA: {collectedLabel}]</p>
    </div>
    {layout.material !== undefined && <p data-laudo-field="material" className="text-[9px]">Material: {layout.material}</p>}
    {layout.methodology !== undefined && <p data-laudo-field="methodology" className="whitespace-pre-line text-[9px]">Método: {layout.methodology}</p>}
    {templateText('header_html')}
    <table className="eas3-table w-full table-fixed text-[11px]">
      <colgroup><col className="w-[30%]" /><col className="w-[40%]" /><col className="w-[30%]" /></colgroup>
      <thead><tr><th /><th className="pb-2 text-left font-normal">Resultado</th><th className="pb-2 text-left font-normal">Valor de referência</th></tr></thead>
      <tbody>{sections.map(section => {
        const group = rows.filter((r: any) => r.section === section)
        if (!group.length) return null
        return group.map((r: any, i: number) => <tr key={`${section}:${r.parameterId || i}`}>
          <td colSpan={3} className="p-0">
            {i === 0 && <div data-laudo-field={`parameter:${r.parameterId}`} className="eas3-section pt-1 font-bold">{campoDoLaudo(layout, r)?.section ?? section}</div>}
            <div className="eas3-row">
              <div data-laudo-field={`parameter:${r.parameterId}`} className="eas3-label">{section !== sections[0] && <><span>{campoDoLaudo(layout, r)?.label ?? (r.reportLabel || r.parameterName || r.parameterCode)}</span><span className="eas3-leader" /></>}</div>
              <div className="eas3-value">{r.value === '' || r.value == null ? '—' : String(r.value)}{r.unit && !['-', '—'].includes(r.unit) ? ` ${r.unit}` : ''}</div>
              <div className="eas3-reference">{semReferencia(r.referenceRange) ? '' : r.referenceRange}</div>
            </div>
          </td>
        </tr>)
      })}</tbody>
    </table>
    {templateText('body_html')}
    {exam.internalObservations && <p className="mt-2 whitespace-pre-wrap text-[10px]">Obs.: {exam.internalObservations}</p>}
    {exam.reportObservations && <p className="mt-2 whitespace-pre-wrap text-[10px]">{exam.reportObservations}</p>}
    {templateText('footer_html')}
    <style>{`
      .eas3-document { color: var(--document-ink); font-family: 'Courier New', monospace; letter-spacing: 0; }
      .eas3-row { display: grid; grid-template-columns: 30% 40% 30%; min-height: 18px; line-height: 1.4; }
      .eas3-label { display: flex; gap: 3px; min-width: 0; padding-right: 6px; }
      .eas3-label > span:first-child { overflow-wrap: anywhere; }
      .eas3-leader { flex: 1; min-width: 4px; border-bottom: 1px dotted var(--document-ink); height: 12px; }
      .eas3-value, .eas3-reference { min-width: 0; padding-right: 8px; overflow-wrap: anywhere; white-space: pre-wrap; }
      .eas3-reference { font-size: 9px; }
      .eas3-section { margin-top: 3px; margin-bottom: 1px; }
      .eas3-page .laudo-body { margin-top: 16px; }
      .eas3-page .laudo-footer { margin-top: 16px; }
      .eas3-table tr { break-inside: avoid; }
    `}</style>
  </section>
}