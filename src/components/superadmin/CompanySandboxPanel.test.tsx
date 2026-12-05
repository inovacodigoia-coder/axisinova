import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CompanySandboxPanel } from './CompanySandboxPanel'
const fixture = vi.hoisted(() => ({ role: 'super_admin', load: vi.fn(), rpc: vi.fn(), cpfs: [] as { cpf: string; rotulo: string; ativo: boolean }[] }))
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ user: { role: fixture.role } }) }))
vi.mock('@/lib/partnerSandboxConfig', () => ({ fetchSandboxGuideContext: (...args: unknown[]) => fixture.load(...args), sandboxRpc: (...args: unknown[]) => fixture.rpc(...args) }))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
const COMPANY = '00000000-0000-4000-8000-000000000007'
beforeEach(() => {
  fixture.role = 'super_admin'; fixture.cpfs = []; fixture.rpc.mockReset(); fixture.load.mockReset()
  fixture.load.mockImplementation(async () => ({ is_sandbox: true, cpfs: [...fixture.cpfs], base_url: 'https://example.invalid' }))
  fixture.rpc.mockImplementation(async (name: string, args: any) => { if (name === 'partner_homologacao_cpf_salvar') fixture.cpfs.push({ cpf: args._cpf, rotulo: args._rotulo, ativo: args._ativo }) })
})
afterEach(cleanup)
describe('Etapa 7 — painel preparado, sem habilitar na aplicação', () => {
  it.each(['company_admin', 'employee'])('perfil %s não consulta configuração de homologação', async role => {
    fixture.role = role
    render(<CompanySandboxPanel companyId={COMPANY} catalogSourceId="source" catalogSourceName="LabSaúde" />)
    await Promise.resolve()
    expect(fixture.load).not.toHaveBeenCalled(); expect(fixture.rpc).not.toHaveBeenCalled()
  })
  it('salva CPF na empresa selecionada e relê o estado do servidor', async () => {
    render(<CompanySandboxPanel companyId={COMPANY} catalogSourceId="source" catalogSourceName="LabSaúde" />)
    const cpf = await screen.findByLabelText('CPF de teste')
    fireEvent.change(cpf, { target: { value: '90000000175' } })
    fireEvent.change(screen.getByLabelText('Identificação fictícia'), { target: { value: 'Paciente fictício 1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Adicionar CPF de teste' }))
    await waitFor(() => expect(fixture.rpc).toHaveBeenCalledWith('partner_homologacao_cpf_salvar', { _company_id: COMPANY, _cpf: '90000000175', _rotulo: 'Paciente fictício 1', _ativo: true }))
    await waitFor(() => expect(fixture.load).toHaveBeenCalledTimes(2))
    expect(fixture.cpfs).toEqual([{ cpf: '90000000175', rotulo: 'Paciente fictício 1', ativo: true }])
  })
})