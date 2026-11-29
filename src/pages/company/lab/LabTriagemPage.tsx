import { useEffect, useState } from 'react'
import { Card } from '@/components/ui/card'
import { Lock } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { supabase } from '@/integrations/supabase/client'
import { useTriagemPermissions } from '@/hooks/useTriagem'
import { MalotesTab } from '@/components/lab/triagem/MalotesTab'
import { RecebimentoTab } from '@/components/lab/triagem/RecebimentoTab'
import { TriagemTab } from '@/components/lab/triagem/TriagemTab'
import { PainelTab } from '@/components/lab/triagem/PainelTab'
import { TriagemRelatoriosView } from '@/components/lab/triagem/TriagemRelatoriosView'
import { useTriagemRelatoriosAcesso } from '@/hooks/useTriagemRelatorios'

export default function LabTriagemPage() {
  const { has } = useTriagemPermissions()
  const [ativo, setAtivo] = useState<boolean | null>(null)
  useEffect(() => {
    let vivo = true
    void (supabase.rpc as any)('triagem_modulo_ativo').then(({ data }: any) => { if (vivo) setAtivo(data === true) })
    return () => { vivo = false }
  }, [])
  const [painelAtivo, setPainelAtivo] = useState(false)
  useEffect(() => { void (supabase.rpc as any)('triagem_t05_ativo').then(({ data }: any) => setPainelAtivo(data === true)) }, [])
  const podePainel = painelAtivo && has('triagem.painel.ver')
  const podeRelatorios = useTriagemRelatoriosAcesso()
  const podeMalote = has('triagem.malote.despachar') || has('triagem.malote.receber') || has('triagem.triar') || podePainel || podeRelatorios
  const bloqueio = ativo === false ? 'A Triagem Lab não está ativa nesta empresa.' : !podeMalote ? 'Peça ao administrador uma permissão de malote ou triagem do grupo "Triagem Lab" em Perfis de Acesso.' : null
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Triagem Lab</h1>
        <p className="text-sm text-muted-foreground">Triagem de amostras recebidas das unidades de coleta (não é a triagem de paciente).</p>
      </div>
      {ativo === null ? null : bloqueio ? (
        <Card className="flex flex-col items-center justify-center gap-3 p-12 text-center">
          <Lock className="h-10 w-10 text-muted-foreground" />
          <p className="max-w-md text-sm text-muted-foreground">{bloqueio}</p>
        </Card>
      ) : (
        <Tabs defaultValue={has('triagem.malote.despachar') ? 'malotes' : has('triagem.malote.receber') ? 'receber' : has('triagem.triar') ? 'triagem' : podePainel ? 'painel' : 'relatorios'}>
          <TabsList>
            {has('triagem.malote.despachar') && <TabsTrigger value="malotes">Malotes</TabsTrigger>}
            {has('triagem.malote.receber') && <TabsTrigger value="receber">Receber</TabsTrigger>}
            {has('triagem.triar') && <TabsTrigger value="triagem">Triagem</TabsTrigger>}
            {podePainel && <TabsTrigger value="painel">Painel</TabsTrigger>}
            {podeRelatorios && <TabsTrigger value="relatorios">Relatórios</TabsTrigger>}
          </TabsList>
          <TabsContent value="malotes"><MalotesTab /></TabsContent>
          <TabsContent value="receber"><RecebimentoTab /></TabsContent>
          <TabsContent value="triagem"><TriagemTab /></TabsContent>
          {podePainel && <TabsContent value="painel"><PainelTab /></TabsContent>}
          {podeRelatorios && <TabsContent value="relatorios"><TriagemRelatoriosView /></TabsContent>}
        </Tabs>
      )}
    </div>
  )
}
