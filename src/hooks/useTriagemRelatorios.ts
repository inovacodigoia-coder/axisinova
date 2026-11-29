import { useEffect, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/context/AuthContext'
import { useTriagemPermissions } from '@/hooks/useTriagem'

/** Relatórios da Triagem (T06): ligados por empresa (triagem_t06_ativo) + "Ver relatórios da triagem". */
export function useTriagemRelatoriosAcesso(): boolean {
  const { user } = useAuth()
  const { has } = useTriagemPermissions()
  const [ativo, setAtivo] = useState(false)
  useEffect(() => {
    let vivo = true
    if (!user?.id) { setAtivo(false); return }
    void (supabase.rpc as any)('triagem_t06_ativo').then(({ data }: any) => { if (vivo) setAtivo(data === true) })
    return () => { vivo = false }
  }, [user?.id, user?.companyId])
  return ativo && has('triagem.relatorios.ver')
}
