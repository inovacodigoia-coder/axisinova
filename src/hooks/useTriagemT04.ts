import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/context/AuthContext'
import { t04Rpc } from '@/lib/triagemT04'

export function useTriagemT04Ativo() {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['triagem-t04-ativo', user?.companyId], enabled: !!user?.companyId,
    queryFn: () => t04Rpc<boolean>('triagem_t04_ativo'), staleTime: 30_000,
  })
}