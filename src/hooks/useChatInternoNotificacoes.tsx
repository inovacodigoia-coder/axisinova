import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { Bell, Volume2 } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/context/AuthContext'
import { supabase } from '@/integrations/supabase/client'
import { resolveCompanyId } from '@/utils/companyId'
import { useCanalRealtime } from '@/hooks/useCanalRealtime'
import type { ChatInternoAcesso } from '@/hooks/useChatInterno'
import { Button } from '@/components/ui/button'
import { conversaEmFoco, deveAvisarChat, encerrarSomChat, prepararSomChat, tocarSomChat, type MensagemAviso } from '@/lib/chatInternoNotificacoes'

/** Único emissor de avisos, montado no portal e desligado ao trocar de sessão. */
export function useChatInternoNotificacoes(ativo: boolean) {
  const { user } = useAuth()
  const empresa = resolveCompanyId(user?.companyId)
  const navigate = useNavigate()
  const { data: acesso } = useQuery({
    queryKey: ['chat-interno-notificacoes-acesso', user?.id, empresa],
    enabled: ativo && !!user?.id && !!empresa,
    queryFn: async () => {
      const { data, error } = await supabase.rpc('chat_interno_meu_acesso')
      if (error) throw error
      return data as unknown as ChatInternoAcesso
    },
  })
  const usuario = ativo && acesso?.ver ? acesso.usuario_id : null
  const estado = useRef<{ vivo: boolean; vistos: Set<string>; avisos: Set<Notification> }>({ vivo: false, vistos: new Set(), avisos: new Set() })
  useEffect(() => {
    const atual = { vivo: true, vistos: new Set<string>(), avisos: new Set<Notification>() }
    estado.current = atual
    const preparar = () => { if (usuario) void prepararSomChat() }
    window.addEventListener('pointerdown', preparar)
    window.addEventListener('keydown', preparar)
    return () => {
      atual.vivo = false
      atual.avisos.forEach(n => n.close())
      window.removeEventListener('pointerdown', preparar)
      window.removeEventListener('keydown', preparar)
      encerrarSomChat()
    }
  }, [usuario, empresa])

  useCanalRealtime(usuario && empresa ? 'chat-interno-avisos' : null, ch => ch
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_interno_mensagem', filter: `company_id=eq.${empresa}` }, payload => {
      const m = payload.new as MensagemAviso
      const atual = estado.current
      if (!usuario || !empresa || m.company_id !== empresa || m.autor_id === usuario
        || m.tipo === 'sistema' || m.apagada || atual.vistos.has(m.id)) return
      atual.vistos.add(m.id)
      if (atual.vistos.size > 2000) atual.vistos.delete(atual.vistos.values().next().value!)
      void (async () => {
        // Revalida participação e silêncio no servidor, inclusive em grupos recém-criados.
        const { data, error } = await supabase.rpc('chat_interno_minhas_conversas')
        if (!atual.vivo || error) return
        const conversa = (data as { id: string; nome: string; silenciada: boolean }[] | null)?.find(c => c.id === m.conversa_id)
        if (!deveAvisarChat(m, usuario, empresa, conversa, conversaEmFoco())) return
        const abrir = () => {
          if (!atual.vivo) return
          window.focus()
          navigate(`/app/chat-interno?conversa=${encodeURIComponent(m.conversa_id)}`)
        }
        tocarSomChat()
        toast.message(`Nova mensagem em ${conversa!.nome}`, { action: { label: 'Abrir conversa', onClick: abrir } })
        if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
          try {
            const n = new Notification(`Chat Interno · ${conversa!.nome}`, {
              body: (m.conteudo || (m.tipo === 'anexo' ? 'Novo anexo recebido' : 'Nova mensagem recebida')).slice(0, 160),
              icon: '/favicon-32x32.png', tag: `chat-interno-${m.id}`, silent: true,
            })
            atual.avisos.add(n)
            n.onclick = () => { abrir(); n.close(); atual.avisos.delete(n) }
            n.onclose = () => atual.avisos.delete(n)
          } catch { /* O aviso interno continua disponível se o sistema bloquear o balão. */ }
        }
      })()
    }), [usuario, empresa, navigate], { manterEmSegundoPlano: true })
}

export function ChatInternoAtivarNotificacoes() {
  const [permissao, setPermissao] = useState<NotificationPermission | 'indisponivel'>(() =>
    typeof Notification === 'undefined' ? 'indisponivel' : Notification.permission)
  const [pedindo, setPedindo] = useState(false)
  const ativar = async () => {
    setPedindo(true)
    try {
      await prepararSomChat()
      if (typeof Notification === 'undefined') { toast.info('Este navegador não oferece avisos no computador.'); return }
      const resultado = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission
      setPermissao(resultado)
      if (resultado === 'granted') { tocarSomChat(); toast.success('Avisos no computador e som ativados nesta sessão.') }
      else toast.info('Permita notificações nas configurações deste site no navegador. O som continua disponível.')
    } catch { toast.info('Abra o sistema diretamente no navegador para permitir notificações.') }
    finally { setPedindo(false) }
  }
  return <div className="border-b border-border p-3">
    <Button variant="outline" size="sm" className="w-full" disabled={pedindo} onClick={() => void ativar()}>
      {permissao === 'granted' ? <Volume2 className="mr-2 h-4 w-4" /> : <Bell className="mr-2 h-4 w-4" />}
      {permissao === 'granted' ? 'Testar aviso sonoro' : 'Ativar notificações no computador'}
    </Button>
    <p className="mt-2 text-xs text-muted-foreground">Mantenha o sistema aberto. Avisos dependem da permissão do navegador e do Windows.</p>
  </div>
}