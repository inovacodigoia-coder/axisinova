import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import LaudoDocument from './LaudoDocument'
import { gravarLayoutLaudo } from '@/lib/laudoDesigner'

vi.mock('@/integrations/supabase/client', () => ({ supabase: { from: () => ({ select: () => Promise.resolve({ data: [] }) }) } }))
afterEach(cleanup)
const result = { parameterId: '7', parameterName: 'pH', section: 'Exame químico', value: '6,2', referenceRange: '5,0 a 6,5' }
const exam = { name: 'EAS', material: 'Urina', methodology: 'Fita antiga', results: [result] }
describe('laudo com informações existentes personalizadas', () => {
  it('renderiza alterações de apresentação e preserva resultados e referências', () => {
    const header_html = gravarLayoutLaudo('', { title: 'Sumário de Urina', methodology: 'Fita e microscopia', material: 'Urina isolada', laboratoryName: 'Laboratório de teste', fields: { '7': { label: 'pH urinário', section: 'Análise química' } } })
    render(<LaudoDocument order={{ patientName: 'Paciente Fictício', exams: [{ ...exam, reportTemplate: { header_html } }] } as any} />)
    expect(screen.getByText('Sumário de Urina')).toBeInTheDocument()
    expect(screen.getByText('Método: Fita e microscopia')).toBeInTheDocument()
    expect(screen.getByText('Material: Urina isolada')).toBeInTheDocument()
    expect(screen.getByText('pH urinário')).toBeInTheDocument()
    expect(screen.getByText('Análise química')).toBeInTheDocument()
    expect(screen.getByText('6,2')).toBeInTheDocument()
    expect(screen.getByText('5,0 a 6,5')).toBeInTheDocument()
    expect(result).toEqual({ parameterId: '7', parameterName: 'pH', section: 'Exame químico', value: '6,2', referenceRange: '5,0 a 6,5' })
  })
  it('sem metadados mantém título, método e nomes anteriores', () => {
    render(<LaudoDocument order={{ patientName: 'Paciente Fictício', exams: [exam] } as any} />)
    expect(screen.getByText('EAS')).toBeInTheDocument()
    expect(screen.getByText('Método: Fita antiga')).toBeInTheDocument()
    expect(screen.getByText('pH')).toBeInTheDocument()
  })
})