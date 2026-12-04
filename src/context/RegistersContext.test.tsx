import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { RegistersProvider, useRegisters } from './RegistersContext'

const api = vi.hoisted(() => ({
  row: { id: 'fa590745-bc81-491e-91ff-94546d8317df', company_id: 'touros-test', name: 'Beta-HCG Qualitativo', type: 'lab', selected_materials: ['Soro'], default_material: 'Soro / Plasma / Urina', is_active: true },
  filters: [] as string[],
  fail: false,
}))
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ user: { companyId: 'touros-test' } }) }))
vi.mock('@/utils/companyId', () => ({ resolveCompanyId: (id: string) => id }))
vi.mock('@/lib/authEventos', () => ({ aoEntrarOuRenovar: () => () => {} }))
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }))
vi.mock('@/integrations/supabase/client', () => ({ supabase: {
  auth: { getSession: async () => ({ data: { session: { user: { id: 'test' } } } }) },
  from: (table: string) => {
    let updating = false
    const reply = () => ({ data: table === 'exams' ? [{ ...api.row }] : [], error: api.fail ? { message: 'offline' } : null })
    const query = {
      select: () => query,
      eq: (column: string, value: string) => { if (column === 'company_id') api.filters.push(value); return query },
      order: () => query,
      range: async () => reply(),
      update: () => { updating = true; return query },
      single: async () => ({ data: { ...api.row, default_material: updating ? 'Soro' : api.row.default_material }, error: null }),
      then: (resolve: (value: ReturnType<typeof reply>) => unknown) => Promise.resolve(reply()).then(resolve),
    }
    return query
  },
} }))

describe('atualização do catálogo após salvar', () => {
  beforeEach(() => { api.row.default_material = 'Soro / Plasma / Urina'; api.filters = []; api.fail = false })
  const abrir = () => renderHook(() => useRegisters(), { wrapper: RegistersProvider })

  it('relê o material Soro salvo ao voltar ao catálogo, limitado à empresa', async () => {
    const { result } = abrir()
    await waitFor(() => expect(result.current.exams).toHaveLength(1))
    expect(result.current.exams[0].defaultMaterial).toBe('Soro / Plasma / Urina')
    api.row.default_material = 'Soro'
    await act(async () => { await result.current.recarregarExames() })
    expect(result.current.exams[0].defaultMaterial).toBe('Soro')
    expect(api.filters.length).toBeGreaterThan(0)
    expect(api.filters.every(id => id === 'touros-test')).toBe(true)
  })

  it('usa o registro retornado pelo salvamento, não o estado antigo otimista', async () => {
    const { result } = abrir()
    await waitFor(() => expect(result.current.exams).toHaveLength(1))
    await act(async () => { await result.current.updateExam(result.current.exams[0]) })
    expect(result.current.exams[0].defaultMaterial).toBe('Soro')
  })

  it('uma falha na atualização não apaga o catálogo já carregado', async () => {
    const { result } = abrir()
    await waitFor(() => expect(result.current.exams).toHaveLength(1))
    api.fail = true
    await act(async () => { await result.current.recarregarExames() })
    expect(result.current.exams[0].id).toBe(api.row.id)
  })
})