import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/integrations/supabase/client'
import type { PermissionAction } from '@/types/permissions.types'
import { useAuth } from '@/context/AuthContext'

export interface FarmaciaFuncao {
  codigo: string
  nome: string
  acao: PermissionAction
  ativo: boolean
}
export interface FarmaciaFuncoes { gerenciar: boolean; funcoes: FarmaciaFuncao[] }

export function useFarmaciaFuncoes(companyId: string | null | undefined) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: ['farmacia_funcoes', companyId, user?.id],
    enabled: !!companyId && !!user?.id,
    queryFn: async (): Promise<FarmaciaFuncoes> => {
      if (!companyId) return { gerenciar: false, funcoes: [] }
      const { data, error } = await supabase.rpc('farmacia_funcoes_listar', { p_company: companyId })
      if (error) throw error
      return data as unknown as FarmaciaFuncoes
    },
    staleTime: 0,
    refetchOnWindowFocus: 'always',
  })
  const definir = async (codigo: string, ativo: boolean) => {
    if (!companyId) throw new Error('Empresa não identificada')
    const { error } = await supabase.rpc('farmacia_funcao_definir', { p_company: companyId, p_codigo: codigo, p_ativo: ativo })
    if (error) throw error
    await queryClient.invalidateQueries({ queryKey: ['farmacia_funcoes', companyId] })
  }
  return { ...query, definir }
}
