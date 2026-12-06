import { useCallback, useEffect, useState } from 'react'
import { Search, Clock, CheckCircle2, AlertTriangle, Pill, User } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { supabase } from '@/integrations/supabase/client'
import { useCanalRealtime } from '@/hooks/useCanalRealtime'
import { useAuth } from '@/context/AuthContext'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { usePharmacyScope } from '@/components/farmacia/PharmacyScope'
import { buscarEmBlocos } from '@/lib/buscarEmBlocos'

const db = supabase as any

export default function LabPharmacyPrescriptionsPage() {
  const { user } = useAuth()
  const companyId = user?.companyId
  const { active, canDispense } = usePharmacyScope()
  const [loadError, setLoadError] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [status, setStatus] = useState('pending')
  const [rows, setRows] = useState<any[]>([])
  const [disp, setDisp] = useState<any | null>(null)
  const [qtd, setQtd] = useState<Record<string, string>>({})
  const [solicitante, setSolicitante] = useState('')
  const [retirado, setRetirado] = useState('')
  const [setor, setSetor] = useState('')
  const [enviando, setEnviando] = useState(false)
  const abrir = (r: any) => { setDisp(r); setQtd({}); setSolicitante(''); setRetirado(''); setSetor(r.setor_solicitante || '') }
  const confirmar = async () => {
    if (!disp || !active || !canDispense) return
    setEnviando(true)
    const itens = (disp.prescriptions?.prescription_items || []).map((i: any) => ({ item_id: i.id, quantidade: (qtd[i.id] || '').replace(',', '.') }))
    const { error } = await db.rpc('farmacia_dispensar_local', { _dispensation_id: disp.id, _itens: itens, _solicitante: solicitante, _retirado_por: retirado, _setor: setor || null, _farmacia: active.id })
    setEnviando(false)
    if (error) return toast.error(error.message)
    toast.success('Dispensado'); setDisp(null); load()
  }
  const itensDisp: any[] = disp?.prescriptions?.prescription_items || []
  const podeConfirmar = !!solicitante.trim() && !!retirado.trim() && itensDisp.every(i => Number((qtd[i.id] || '').replace(',', '.')) > 0)

  const load = useCallback(async () => {
    if (!companyId || !active) { setRows([]); return }
    setLoadError('')
    try {
      const { linhas } = await buscarEmBlocos<any>((de, ate) => {
        let q = db.from('pharmacy_dispensations').select('*, prescriptions(patient_name, doctor_name, created_at, bed_id, beds(name), origem, prescription_items(id, medication, dose, route, quantidade_dispensada))')
          .eq('company_id', companyId).eq('farmacia_id', active.id).order('created_at', { ascending: false }).order('id')
        if (status !== 'todos') q = q.eq('status', status)
        return q.range(de, ate)
      }, { tela: 'Dispensações' })
      setRows(linhas)
    } catch (error) { setRows([]); setLoadError(error instanceof Error ? error.message : 'Não foi possível carregar as prescrições') }
  }, [companyId, status, active?.id])
  useEffect(() => { load() }, [load])
  useCanalRealtime(companyId ? 'pharm-' + companyId : null, (ch) => ch
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pharmacy_dispensations', filter: `company_id=eq.${companyId}` }, load),
  [companyId, load], { aoRetomar: load })

  const list = rows.filter(r => !searchTerm || r.prescriptions?.patient_name?.toLowerCase().includes(searchTerm.toLowerCase()))

  const badge = (r: any) => {
    if (r.urgent && r.status === 'pending') return <Badge variant="destructive" className="gap-1"><AlertTriangle className="h-3 w-3" /> URGENTE</Badge>
    if (r.status === 'pending') return <Badge variant="outline" className="gap-1 text-warning border-warning"><Clock className="h-3 w-3" /> Pendente</Badge>
    if (r.status === 'dispensed') return <Badge className="gap-1"><CheckCircle2 className="h-3 w-3" /> Dispensado</Badge>
    return <Badge variant="secondary">Cancelado</Badge>
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Prescrições</h1>
        <p className="text-muted-foreground">Fila de dispensação das prescrições dos postos de coleta</p>
      </div>
      <Card>
        <CardContent className="p-6 grid gap-4 md:grid-cols-3 items-end">
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="search">Paciente</Label>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input id="search" className="pl-8" value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="pending">Pendente</SelectItem>
                <SelectItem value="dispensed">Dispensado</SelectItem>
                <SelectItem value="cancelled">Cancelado</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>
      {loadError && <p role="alert" className="text-destructive">{loadError}</p>}
      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Paciente</TableHead><TableHead>Leito</TableHead><TableHead>Médico</TableHead>
              <TableHead>Data / Hora</TableHead><TableHead>Itens</TableHead><TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.length === 0 && <TableRow><TableCell colSpan={7} className="text-center text-muted-foreground py-8">Nenhuma solicitação.</TableCell></TableRow>}
            {list.map(r => {
              const p = r.prescriptions || {}
              return (
                <TableRow key={r.id}>
                  <TableCell><div className="flex items-center gap-2"><User className="h-4 w-4 text-muted-foreground" /><span className="font-medium">{p.patient_name}</span></div></TableCell>
                  <TableCell className="text-sm">{p.beds?.name || (p.origem === 'atendimento' ? 'Atendimento médico' : '—')}</TableCell>
                  <TableCell className="text-sm">{p.doctor_name || '—'}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{new Date(r.created_at).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</TableCell>
                  <TableCell className="text-sm">{(p.prescription_items || []).map((i: any) => `${i.medication} ${i.dose || ''} (${i.route})${i.quantidade_dispensada ? ` · entregue ${i.quantidade_dispensada}` : ''}`).join('; ')}</TableCell>
                  <TableCell>{badge(r)}</TableCell>
                  <TableCell className="text-right">
                    {r.status === 'pending' && canDispense && <Button size="sm" className="gap-1" onClick={() => abrir(r)}><Pill className="h-3.5 w-3.5" />Dispensar</Button>}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </Card>
      <Dialog open={!!disp} onOpenChange={o => !o && setDisp(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Dispensar — {disp?.prescriptions?.patient_name}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            {itensDisp.map(i => (
              <div key={i.id} className="flex items-center gap-3">
                <span className="flex-1 text-sm">{i.medication} {i.dose}</span>
                <Input className="w-28" inputMode="decimal" placeholder="Qtd entregue" value={qtd[i.id] || ''} onChange={e => setQtd(q => ({ ...q, [i.id]: e.target.value }))} />
              </div>
            ))}
            <div className="space-y-1.5"><Label>Setor solicitante</Label><Input value={setor} onChange={e => setSetor(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Quem solicitou (técnico/profissional) *</Label><Input value={solicitante} onChange={e => setSolicitante(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Quem retirou o material *</Label><Input value={retirado} onChange={e => setRetirado(e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDisp(null)}>Cancelar</Button>
            <Button onClick={confirmar} disabled={!podeConfirmar || enviando}>Confirmar dispensação</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
