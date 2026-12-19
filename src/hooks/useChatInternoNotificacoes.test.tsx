import { act, renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ReactNode } from 'react'

const mocks = vi.hoisted(() => ({ rpc: vi.fn(), toast: vi.fn(), som: vi.fn(), fechar: vi.fn(), receber: null as null | ((p: any) => void) }))
vi.mock('@/context/AuthContext', () => ({ useAuth: () => ({ user: { id: 'eu', companyId: 'empresa' } }) }))
vi.mock('@/utils/companyId', () => ({ resolveCompanyId: (id: string) => id }))
vi.mock('@/integrations/supabase/client', () => ({ supabase: { rpc: mocks.rpc } }))
vi.mock('sonner', () => ({ toast: { message: mocks.toast } }))
vi.mock('@/lib/chatInternoNotificacoes', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/chatInternoNotificacoes')>(),
  tocarSomChat: mocks.som, prepararSomChat: vi.fn(), encerrarSomChat: vi.fn(), conversaEmFoco: () => null,
}))
vi.mock('@/hooks/useCanalRealtime', () => ({ useCanalRealtime: (nome: string | null, montar: any) => {
  if (nome) montar({ on: (_tipo: string, _filtro: any, receber: any) => { mocks.receber = receber } })
} }))
import { useChatInternoNotificacoes } from './useChatInternoNotificacoes'

function montar() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return renderHook(() => { useChatInternoNotificacoes(true); return useLocation() }, {
    wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}><MemoryRouter initialEntries={['/app/dashboard']}>{children}</MemoryRouter></QueryClientProvider>,
  })
}
const m = { id: 'm1', company_id: 'empresa', conversa_id: 'c1', autor_id: 'colega', tipo: 'texto', conteudo: 'Mensagem fictícia' }
describe('notificação global', () => {
  let avisos: any[]
  beforeEach(() => {
    vi.clearAllMocks(); mocks.receber = null; avisos = []
    mocks.rpc.mockImplementation(async (nome: string) => ({ data: nome === 'chat_interno_meu_acesso'
      ? { ver: true, usuario_id: 'eu' } : [{ id: 'c1', nome: 'Equipe', silenciada: false }], error: null }))
    class Aviso {
      static permission = 'granted'
      close = mocks.fechar
      onclick: (() => void) | null = null
      constructor(public titulo: string, public opcoes: any) { avisos.push(this) }
    }
    vi.stubGlobal('Notification', Aviso)
    vi.spyOn(window, 'focus').mockImplementation(() => {})
  })
  it('recebe no Dashboard, emite uma vez e abre a conversa ao clicar', async () => {
    const hook = montar()
    await waitFor(() => expect(mocks.receber).not.toBeNull())
    act(() => { mocks.receber!({ new: m }); mocks.receber!({ new: m }) })
    await waitFor(() => expect(avisos).toHaveLength(1))
    expect(mocks.som).toHaveBeenCalledTimes(1)
    expect(mocks.toast).toHaveBeenCalledTimes(1)
    expect(avisos[0].opcoes.body).toBe('Mensagem fictícia')
    act(() => avisos[0].onclick())
    expect(hook.result.current.pathname).toBe('/app/chat-interno')
    expect(hook.result.current.search).toBe('?conversa=c1')
    hook.unmount()
  })
  it('descarta a resposta pendente depois de sair da sessão', async () => {
    const hook = montar()
    await waitFor(() => expect(mocks.receber).not.toBeNull())
    let resolver: any
    mocks.rpc.mockImplementationOnce(() => new Promise(resolve => { resolver = resolve }))
    act(() => mocks.receber!({ new: m }))
    hook.unmount()
    await act(async () => resolver({ data: [{ id: 'c1', nome: 'Equipe', silenciada: false }], error: null }))
    expect(avisos).toHaveLength(0)
    expect(mocks.som).not.toHaveBeenCalled()
  })
  it('silêncio confirmado no servidor impede som e balão', async () => {
    const hook = montar()
    await waitFor(() => expect(mocks.receber).not.toBeNull())
    mocks.rpc.mockResolvedValueOnce({ data: [{ id: 'c1', nome: 'Equipe', silenciada: true }], error: null })
    await act(async () => mocks.receber!({ new: m }))
    expect(avisos).toHaveLength(0)
    expect(mocks.som).not.toHaveBeenCalled()
    hook.unmount()
  })
})