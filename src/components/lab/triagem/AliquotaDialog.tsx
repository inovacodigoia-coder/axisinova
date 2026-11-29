import { useState } from 'react'
import { toast } from 'sonner'
import { Printer, Scissors } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useLabelConfig } from '@/hooks/useLabelConfig'
import { imprimirAliquotas, t04Rpc, type TuboTriagemT04 } from '@/lib/triagemT04'
import { SampleLabel } from '@/components/lab/print/SampleLabel'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { erroTexto } from './MalotesTab'

export function AliquotaDialog({ c, onClose, existentes = [] }: { c: any; onClose: () => void; existentes?: TuboTriagemT04[] }) {
  const { user } = useAuth()
  const { config } = useLabelConfig()
  const [selecionados, setSelecionados] = useState<string[]>([])
  const [quantidade, setQuantidade] = useState(1)
  const [recipiente, setRecipiente] = useState('Microtubo')
  const [filhos, setFilhos] = useState<TuboTriagemT04[]>(existentes)
  const [salvando, setSalvando] = useState(false)
  const imprimir = async (tubos: TuboTriagemT04[]) => {
    if (!user?.companyId) return
    setSalvando(true)
    try { await imprimirAliquotas(user.companyId, tubos); toast.success('Etiquetas enviadas ao serviço de impressão.') }
    catch (e) { toast.error(erroTexto(e)) } finally { setSalvando(false) }
  }
  const gerar = async () => {
    if (salvando) return
    setSalvando(true)
    try {
      let maeId = c.registro?.id
      if (!maeId) maeId = await t04Rpc<string>('triagem_triar', { p_order: c.l.order_id, p_tubo: c.l.tubo_indice,
        p_resultado: 'aceito', p_motivo: null, p_justificativa: '', p_destinos: c.destinos,
        p_exame_ids: c.r.tubo.exameIds, p_estabilidade: c.estab })
      const novos = await t04Rpc<TuboTriagemT04[]>('triagem_t04_aliquotar', {
        p_mae: maeId, p_exames: selecionados, p_quantidade: quantidade, p_recipiente: recipiente,
      })
      setFilhos(novos)
      toast.success(`${novos.length} alíquota(s) criada(s).`)
      if (user?.companyId) {
        try { await imprimirAliquotas(user.companyId, novos); toast.success('Etiquetas enviadas ao serviço de impressão.') }
        catch (e) { toast.warning(`Alíquotas criadas. ${erroTexto(e)}`) }
      }
    } catch (e) { toast.error(erroTexto(e)) } finally { setSalvando(false) }
  }
  return <Dialog open onOpenChange={o => !o && !salvando && onClose()}>
    <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
      <DialogHeader><DialogTitle>{filhos.length ? 'Etiquetas das alíquotas' : 'Gerar alíquota'}</DialogTitle></DialogHeader>
      <p className="font-mono text-sm">Tubo mãe: {c.r.tubo.hash}</p>
      {!filhos.length ? <>
        <div className="space-y-2">{c.r.exames.map((e: any) => {
          const id = String(e.examId || e.id)
          return <label key={id} className="flex items-center gap-3 border-b border-border py-2 text-sm">
            <Checkbox checked={selecionados.includes(id)} onCheckedChange={v => setSelecionados(p => v ? [...p, id] : p.filter(x => x !== id))} />
            <span className="min-w-0 break-words">{e.name} · {e.bancadaNome || e.workbench || e.apoioNome}</span>
          </label>
        })}</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Label htmlFor="aliquota-quantidade">Tubos filhos</Label><Input id="aliquota-quantidade" type="number" min={1} max={selecionados.length || 1} value={quantidade} onChange={e => setQuantidade(Number(e.target.value))} /></div>
          <div><Label htmlFor="aliquota-recipiente">Recipiente</Label><Input id="aliquota-recipiente" value={recipiente} onChange={e => setRecipiente(e.target.value)} /></div>
        </div>
        {quantidade > 1 && <ul className="text-sm">{Array.from({ length: Math.min(quantidade, selecionados.length) }, (_, i) => <li key={i}>
          Filho {i + 1}: {c.r.exames.filter((e: any) => selecionados.filter((_, n) => n % quantidade === i).includes(String(e.examId || e.id))).map((e: any) => e.name).join(', ')}
        </li>)}</ul>}
      </> : <div className="flex flex-wrap gap-4 overflow-auto">{filhos.map(t => <div key={t.id} className="space-y-2">
        <SampleLabel orderNumber={t.dados_tubo?.pedido || c.l.protocolo} patientName={t.dados_tubo?.paciente || c.l.paciente}
          birthDate={c.l.nascimento || ''} material={t.dados_tubo?.material || c.r.material} tube={t.dados_tubo?.recipiente || ''}
          workbench={(t.destinos || []).map(d => d.nome).filter(Boolean).join(' / ')} printDate={new Date(t.triado_em).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })}
          labelIndex={t.tubo_indice} sampleCode={t.codigo_amostra} barcodeCode={t.codigo_alfanumerico}
          aliquotaMaeCode={t.dados_tubo?.mae} examRefs={(t.dados_tubo?.exames || []).map((e: any) => e.code || e.name)} config={config} />
        <Button size="sm" variant="outline" disabled={salvando} onClick={() => void imprimir([t])}><Printer className="mr-2 h-4 w-4" />Imprimir {t.codigo_alfanumerico}</Button>
      </div>)}</div>}
      <DialogFooter><Button variant="outline" disabled={salvando} onClick={onClose}>Fechar</Button>
        {!filhos.length && <Button disabled={salvando || !selecionados.length || quantidade < 1 || quantidade > selecionados.length || !recipiente.trim()} onClick={() => void gerar()}><Scissors className="mr-2 h-4 w-4" />Gerar e imprimir</Button>}
      </DialogFooter>
    </DialogContent>
  </Dialog>
}