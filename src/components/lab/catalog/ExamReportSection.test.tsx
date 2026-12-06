import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import ExamReportSection from './ExamReportSection'

const mocks = vi.hoisted(() => ({ from: vi.fn(), insert: vi.fn(), preview: vi.fn(), reload: vi.fn(), pdf: vi.fn() }))
const template = { id: 'modelo-l003', name: 'Modelo L003', description: 'layout:eas-touros-l003', header_html: '<p>Cabeçalho original</p>', body_html: '', footer_html: '', is_default: false, is_active: true }
vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: mocks.from } }))
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ user: { companyId: 'empresa-teste' } }) }))
vi.mock('@/hooks/useLabSettings', () => ({ useLabSettings: () => ({ settings: {} }) }))
vi.mock('@/hooks/useExamReportConfig', () => ({ useExamReportConfig: () => ({ templates: [template], loading: false, reload: mocks.reload }) }))
vi.mock('@/components/lab/LaudoDocument', () => ({ default: (props: any) => { mocks.preview(props.order); return <div /> } }))
vi.mock('@/components/lab/PDFPreviewModal', () => ({ default: (props: any) => { if (props.isOpen) mocks.pdf(props.order); return null } }))
vi.mock('./LaudoTextEditor', () => ({ LaudoTextEditor: ({ html, onChange }: any) => <textarea aria-label="Texto do laudo" value={html} onChange={e => onChange(e.target.value)} /> }))

const data = { name: 'EAS', internalCode: 'EAS', reportTemplateId: template.id, reportSinglePage: false }
const parameters = [{ id: '7', name: 'pH', type: 'numerical', referenceValues: '5,0 a 6,5' }]
beforeEach(() => {
  vi.clearAllMocks()
  mocks.from.mockReturnValue({ insert: mocks.insert })
  mocks.insert.mockReturnValue({ select: () => ({ single: async () => ({ data: { id: 'copia-l003' }, error: null }) }) })
})
afterEach(cleanup)

describe('personalização isolada de laudos', () => {
  it('Configurar abre a prévia do modelo escolhido e preserva os parâmetros do exame', async () => {
    const props = { data, parameters, onChange: vi.fn(), laudoName: 'L003' }
    const { rerender } = render(<ExamReportSection {...props} configureRequest={0} />)
    rerender(<ExamReportSection {...props} configureRequest={1} />)
    await screen.findByRole('dialog')
    expect(mocks.preview.mock.lastCall?.[0].exams[0].reportTemplate.id).toBe('modelo-l003')
    expect(mocks.preview.mock.lastCall?.[0].exams[0].results[0]).toMatchObject({ parameterId: '7', value: '0,00', referenceRange: '5,0 a 6,5' })
    expect(mocks.from).not.toHaveBeenCalled()
  })
  it('aplica uma cópia do modelo, preservando L003 e sem atualizar o original', async () => {
    const onChange = vi.fn()
    render(<ExamReportSection data={data} parameters={parameters} onChange={onChange} laudoName="L003" configureRequest={1} />)
    const formatted = '<p><span style="font-family: Georgia; font-size: 14pt">Texto personalizado</span></p>'
    fireEvent.change(await screen.findByRole('textbox', { name: 'Texto do laudo' }), { target: { value: formatted } })
    fireEvent.click(screen.getByRole('button', { name: 'Aplicar ao exame' }))
    await waitFor(() => expect(onChange).toHaveBeenCalledExactlyOnceWith({ reportTemplateId: 'copia-l003' }))
    expect(mocks.from).toHaveBeenCalledExactlyOnceWith('lab_report_templates')
    expect(mocks.insert).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ company_id: 'empresa-teste', description: 'layout:eas-touros-l003', header_html: formatted, is_default: false }))
    expect(template.header_html).toBe('<p>Cabeçalho original</p>')
  })
  it('cancelar descarta a personalização sem gravar nem trocar o modelo', async () => {
    const onChange = vi.fn()
    render(<ExamReportSection data={data} parameters={parameters} onChange={onChange} configureRequest={1} />)
    fireEvent.change(await screen.findByRole('textbox', { name: 'Texto do laudo' }), { target: { value: '<p>Rascunho</p>' } })
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    expect(mocks.from).not.toHaveBeenCalled()
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Visualizar laudo' }))
    expect(mocks.pdf.mock.lastCall?.[0].exams[0].reportTemplate.id).toBe('modelo-l003')
  })
})