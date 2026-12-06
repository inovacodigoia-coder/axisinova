import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react'
import { afterEach, describe, it, expect, vi } from 'vitest'
import { PermissionsMatrix } from './PermissionsMatrix'
vi.mock('@/hooks/useBiHospitalar', () => ({useBiHospitalarHabilitada: () => false}))
vi.mock('@/hooks/useSoroteca', () => ({useSorotecaAcesso: () => ({modulo_ativo:false})}))
vi.mock('@/hooks/usePainelOperacional', () => ({usePainelOperacionalModuloAtivo: () => false}))
vi.mock('@/hooks/useRelatoriosGerenciais', () => ({useRelatoriosGerenciaisModuloAtivo: () => false}))
vi.mock('@/components/farmacia/FarmaciaPermissoes', () => ({FarmaciaPermissoes: () => null}))
afterEach(cleanup)
describe('Permissões multi-farmácia permanecem independentes dos grupos atuais', () => {
  it('marcar e desmarcar todos os módulos não concede nem apaga permissões multi-farmácia', async () => {
    const code = 'farmacia_multi.estoque.ver', onChange = vi.fn()
    render(<PermissionsMatrix permissions={{farmacia_multi:[code]}} onChange={onChange} />)
    fireEvent.click(screen.getAllByRole('checkbox')[0])
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({farmacia_multi:[code]})))
    expect(onChange.mock.lastCall?.[0].pharmacy).toContain('view')
    fireEvent.click(screen.getAllByRole('checkbox')[0])
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith({farmacia_multi:[code]}))
  })
  it('marcar todos os módulos existentes não preenche o novo grupo', async () => {
    const onChange = vi.fn(); render(<PermissionsMatrix permissions={{}} onChange={onChange} />)
    fireEvent.click(screen.getAllByRole('checkbox')[0])
    await waitFor(() => expect(onChange.mock.lastCall?.[0].pharmacy).toContain('view'))
    expect(onChange.mock.lastCall?.[0]).not.toHaveProperty('farmacia_multi')
  })
})
