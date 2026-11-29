import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/context/AuthContext'
import { useTriagemPermissions } from '@/hooks/useTriagem'
import { buscarEmBlocos, emPedacos } from '@/lib/buscarEmBlocos'
import { supabase } from '@/integrations/supabase/client'
import { erroTexto } from './MalotesTab'

export function IndicadoresT04() {
  const { user } = useAuth()
  const { has } = useTriagemPermissions()
  const dados = useQuery({ queryKey: ['triagem-t04-indicadores', user?.companyId], enabled: has('triagem.relatorios.ver'),
    queryFn: async () => {
      const db = supabase as any
      const rows = (await buscarEmBlocos<any>((de, ate) => db.rpc('triagem_t04_indicadores').range(de, ate))).linhas
      const nomes = async (tabela: string, ids: string[]) => {
        const mapa = new Map<string, string>()
        for (const parte of emPedacos([...new Set(ids.filter(Boolean))], 50)) {
          const { data, error } = await db.from(tabela).select('id,name').eq('company_id', user?.companyId).in('id', parte)
          if (error) throw error
          for (const r of data || []) mapa.set(r.id, r.name)
        }
        return mapa
      }
      const [unidades, exames] = await Promise.all([nomes('origins', rows.map(r => r.unidade)), nomes('exams', rows.map(r => r.exame))])
      return rows.map(r => ({ ...r, unidade_nome: unidades.get(r.unidade) || 'Não informada', exame_nome: exames.get(r.exame) || 'Não informado' }))
    } })
  if (!has('triagem.relatorios.ver')) return null
  return <section className="space-y-2 border-t border-border pt-4">
    <h2 className="text-base font-semibold">Não conformidades ({(dados.data || []).reduce((n, r) => n + Number(r.total), 0)})</h2>
    {dados.isError && <p className="text-sm text-destructive">{erroTexto(dados.error)}</p>}
    <div className="overflow-auto"><table className="w-full text-sm"><thead className="text-left text-muted-foreground"><tr>
      <th className="p-2">Categoria</th><th className="p-2">Unidade</th><th className="p-2">Coletor</th><th className="p-2">Exame</th><th className="p-2">Motivo</th><th className="p-2">Total</th>
    </tr></thead><tbody>{(dados.data || []).map((r, i) => <tr className="border-t border-border" key={i}>
      <td className="p-2">{r.categoria}</td><td className="p-2">{r.unidade_nome || r.unidade}</td><td className="p-2">{r.coletor?.name || 'Não informado'}</td><td className="p-2">{r.exame_nome || r.exame}</td><td className="p-2">{r.motivo}</td><td className="p-2">{r.total}</td>
    </tr>)}</tbody></table></div>
  </section>
}