import { useCallback, useEffect, useState } from 'react'
import { supabase } from '@/integrations/supabase/client'
import { useAuth } from '@/context/AuthContext'
import {
  COLUNA_APARECE_EM,
  filtrarMotivosPorTela,
  type MotivoColeta,
  type TelaMotivoColeta,
} from '@/lib/motivosColeta'

/** Consulta única dos motivos ativos por tela; a Triagem Lab usará o mesmo filtro. */
export function useMotivosColeta(tela: TelaMotivoColeta) {
  const { user } = useAuth()
  const [motivos, setMotivos] = useState<MotivoColeta[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)

  const carregar = useCallback(async () => {
    if (!user?.companyId) {
      setMotivos([])
      setCarregando(false)
      return
    }
    setCarregando(true)
    setErro(null)
    const { data, error } = await supabase
      .from('lab_motivo_coleta')
      .select('*')
      .eq('ativo', true)
      .eq(COLUNA_APARECE_EM[tela], true)
      .order('ordem')
      .order('descricao')

    if (error) {
      setMotivos([])
      setErro('Não foi possível carregar os motivos de coleta')
    } else {
      setMotivos(filtrarMotivosPorTela((data ?? []) as MotivoColeta[], tela, true))
    }
    setCarregando(false)
  }, [user?.companyId, tela])

  useEffect(() => { void carregar() }, [carregar])

  return { motivos, carregando, erro, recarregar: carregar }
}
