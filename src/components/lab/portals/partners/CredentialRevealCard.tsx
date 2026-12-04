import { useEffect, useState } from 'react'
import { Copy, Check, ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { toast } from 'sonner'
import type { GeneratedCredential } from '@/stores/apiPartnersStore'
import { partnerApiEndpoints } from '@/lib/partnerApiEndpoints'
import { fetchPartnerApiDocumentationConfig } from '@/lib/partnerApiConfig'

function Field({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(value)
    setCopied(true)
    toast.success(`${label} copiado`)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <div className="space-y-1">
      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
      <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2">
        <code className="flex-1 break-all text-xs font-mono text-foreground">{value}</code>
        <Button type="button" size="icon" variant="ghost" className="h-9 w-9 shrink-0" onClick={copy} aria-label={`Copiar ${label}`}>
          {copied ? <Check className="h-4 w-4 text-[hsl(145,63%,42%)]" /> : <Copy className="h-4 w-4" />}
        </Button>
      </div>
    </div>
  )
}

export function CredentialRevealCard({ credential }: { credential: GeneratedCredential }) {
  const [urls, setUrls] = useState(() => partnerApiEndpoints())
  useEffect(() => {
    let active = true
    void fetchPartnerApiDocumentationConfig().then(config => {
      if (active) setUrls(partnerApiEndpoints(config.baseUrl))
    }).catch(() => {})
    return () => { active = false }
  }, [])
  return (
    <div className="space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-4">
      <div className="flex items-start gap-2 text-sm">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[hsl(38,92%,45%)]" />
        <p className="text-muted-foreground">
          Guarde estas credenciais agora — elas <strong className="text-foreground">não serão exibidas novamente</strong>.
        </p>
      </div>
      <Field label="Token URL — usar requisição POST" value={urls.tokenUrl} />
      <p className="text-xs text-muted-foreground">
        Não abra esta URL no navegador. Configure o fluxo como <strong className="text-foreground">Client Credentials</strong> e envie <code>grant_type=client_credentials</code> no corpo da requisição.
      </p>
      <Field label="URL de Envio de Pedidos" value={urls.ordersUrl} />
      <Field label="Client ID" value={credential.clientId} />
      <Field label="Client Secret" value={credential.clientSecret} />
    </div>
  )
}
