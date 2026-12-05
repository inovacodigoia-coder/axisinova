import { useLocation, useNavigate } from 'react-router-dom'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import PartnersListPage from './PartnersListPage'
import { PartnerOrdersTable } from '@/components/lab/portals/partners/PartnerOrdersTable'
import { PartnerSandboxTab } from '@/components/lab/portals/partners/PartnerSandboxTab'

export default function PartnersHubPage() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const tab = pathname.endsWith('/pedidos') ? 'pedidos' : pathname.endsWith('/homologacao') ? 'homologacao' : 'parceiros'

  return (
    <div className="space-y-5">
      <Tabs
        value={tab}
        onValueChange={v => navigate(v === 'parceiros' ? '/app/portais/parceiros' : `/app/portais/parceiros/${v}`)}
      >
        <TabsList className="h-auto flex-wrap justify-start">
          <TabsTrigger value="parceiros">Parceiros</TabsTrigger>
          <TabsTrigger value="pedidos">Pedidos Recebidos</TabsTrigger>
          <TabsTrigger value="homologacao">Homologação</TabsTrigger>
        </TabsList>

        <TabsContent value="parceiros" className="mt-5">
          <PartnersListPage />
        </TabsContent>

        <TabsContent value="pedidos" className="mt-5 space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Pedidos Recebidos</h1>
            <p className="text-sm text-muted-foreground">Requisições enviadas pelos parceiros via API e o resultado do processamento.</p>
          </div>
          <PartnerOrdersTable />
        </TabsContent>
        <TabsContent value="homologacao" className="mt-5"><PartnerSandboxTab /></TabsContent>
      </Tabs>
    </div>
  )
}
