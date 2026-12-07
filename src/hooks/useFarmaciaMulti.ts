import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/context/AuthContext'
import { useCompanyContext } from '@/context/CompanyContext'

export interface FarmaciaMultiAcesso { funcoes: string[]; central: boolean }

/** Funções Multi-Farmácia que o servidor confirma para o usuário (ativas na empresa + marcadas no perfil). */
export function useFarmaciaMulti() {
  const { user } = useAuth()
  const { activeProfile, activeSector } = useCompanyContext()
  const q = useQuery({
    queryKey: ['farmacia-multi-acesso', user?.id, user?.companyId, activeProfile?.id, activeSector?.id],
    enabled: !!user?.id,
    staleTime: 60_000,
    queryFn: async (): Promise<FarmaciaMultiAcesso> => {
      const { data, error } = await supabase.rpc('farmacia_multi_minhas_funcoes')
      if (error) return { funcoes: [], central: false }
      const d = data as unknown as FarmaciaMultiAcesso
      return { funcoes: d?.funcoes ?? [], central: !!d?.central }
    },
  })
  const funcoes = q.data?.funcoes ?? []
  const tem = (c: string) => funcoes.includes(`farmacia_multi.${c}`)
  return { ...q, funcoes, central: !!q.data?.central, tem }
}

/** Funções que abrem a tela de Distribuição. */
export const FUNCOES_DISTRIBUICAO = ['catalogo.ver', 'solicitacoes.criar', 'solicitacoes.ver', 'solicitacoes.aprovar', 'solicitacoes.recusar', 'envio.criar', 'movimentos.ver', 'estoque.ver', 'estoque.ajustar', 'alertas.ver', 'alertas.configurar']
