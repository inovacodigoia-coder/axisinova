import { useEffect, useState } from 'react'
import { Card } from '@/components/ui/card'
import { Lock } from 'lucide-react'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { supabase } from '@/integrations/supabase/client'
import { useTriagemPermissions } from '@/hooks/useTriagem'
import { MalotesTab } from '@/components/lab/triagem/MalotesTab'

export default function LabTriagemPage() {
  const { has } = useTriagemPermissions()
  const [ativo, setAtivo] = useState<boolean | null>(null)
  useEffect(() => {
    let vivo = true
    void (supabase.rpc as any)('triagem_modulo_ativo').then(({ data }: any) => { if (vivo) setAtivo(data === true) })
    return () => { vivo = false }
  }, [])
  const podeMalote = has('triagem.malote.despachar') || has('triagem.malote.receber')
  const bloqueio = ativo === false ? 'A Triagem Lab não está ativa nesta empresa.' : !podeMalote ? 'Peça ao administrador a permissão "Montar e despachar malote" em Perfis de Acesso.' : null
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
        <Tabs defaultValue="malotes">
          <TabsList><TabsTrigger value="malotes">Malotes</TabsTrigger></TabsList>
          <TabsContent value="malotes"><MalotesTab /></TabsContent>
        </Tabs>
      )}
    </div>
  )
}
