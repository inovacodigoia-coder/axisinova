import { useEffect } from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { PharmacyScope, usePharmacyScope } from './PharmacyScope'
const mocks = vi.hoisted(() => ({ rpc: vi.fn(), canAccess: vi.fn(() => true) }))
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: mocks.rpc } }))
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'user-test', companyId: 'company-test' } }) }))
vi.mock('@/context/CompanyContext', () => ({ useCompanyContext: () => ({ canAccess: mocks.canAccess, activeProfile: { id: 'profile-test' }, activeSector: { id: 'sector-test' } }) }))
// Minimal controlled selector: tests context selection, not Radix presentation.
vi.mock('@/components/ui/select', async () => {
  const React = await import('react')
  const SelectContext = React.createContext<(v: string) => void>(() => {})
  return {
    Select: ({ children, onValueChange }: any) => <SelectContext.Provider value={onValueChange}>{children}</SelectContext.Provider>,
    SelectTrigger: ({ children }: any) => <div>{children}</div>, SelectContent: ({ children }: any) => <div>{children}</div>, SelectValue: () => null,
    SelectItem: ({ value, children }: any) => { const change = React.useContext(SelectContext); return <input type="radio" aria-label={children} onChange={() => change(value)} /> },
  }
})
const north = { id: 'norte', nome: 'Farmácia Norte', subtipo: 'unidade' }, south = { id: 'sul', nome: 'Farmácia Sul', subtipo: 'unidade' }
function open(farmacias: object[], seen: string[], dispensar = true) {
  mocks.rpc.mockResolvedValue({ data: { farmacias, dispensar }, error: null })
  function Probe() {
    const scope = usePharmacyScope()
    useEffect(() => { if (scope.active) seen.push(scope.active.id) }, [scope.active?.id])
    return null
  }
  return render(<MemoryRouter initialEntries={['/farmacia']}><Routes><Route path="farmacia" element={<PharmacyScope />}><Route index element={<Probe />} /></Route></Routes></MemoryRouter>)
}
describe('Seleção de farmácia em memória', () => {
  beforeEach(() => { vi.clearAllMocks(); mocks.canAccess.mockReturnValue(true) })
  it('um vínculo entra diretamente na farmácia autorizada', async () => {
    const seen: string[] = []; open([north], seen)
    await waitFor(() => expect(seen).toEqual(['norte']))
    expect(mocks.rpc).toHaveBeenCalledWith('farmacia_contexto')
  })
  it('Norte + Sul alterna o contexto inteiro para Sul', async () => {
    const seen: string[] = []; open([north, south], seen)
    await waitFor(() => expect(seen).toEqual(['norte']))
    fireEvent.click(screen.getByRole('radio', { name: 'Farmácia Sul' }))
    await waitFor(() => expect(seen).toEqual(['norte', 'sul']))
  })
  it('sem vínculo não monta nenhuma tela operacional', async () => {
    const seen: string[] = []; open([], seen)
    await waitFor(() => expect(mocks.rpc).toHaveBeenCalledTimes(1))
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
    expect(seen).toEqual([])
  })
  it('vínculo sem permissão do módulo também não monta tela operacional', async () => {
    mocks.canAccess.mockReturnValue(false)
    const seen: string[] = []; open([north], seen)
    await waitFor(() => expect(screen.queryByRole('status')).toBeNull())
    expect(seen).toEqual([])
  })
})
