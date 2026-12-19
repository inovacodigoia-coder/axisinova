export interface MensagemAviso {
  id: string
  company_id: string
  conversa_id: string
  autor_id: string | null
  tipo: string
  apagada?: boolean
  conteudo?: string | null
  anexo_nome?: string | null
}

export function deveAvisarChat(m: MensagemAviso, usuario: string, empresa: string,
  conversa: { id: string; silenciada: boolean } | undefined, emFoco: string | null) {
  return m.company_id === empresa && m.autor_id !== usuario && m.tipo !== 'sistema'
    && !m.apagada && !!conversa && !conversa.silenciada && emFoco !== m.conversa_id
}

let conversaAberta: string | null = null
export function definirConversaAberta(id: string | null) { conversaAberta = id }
export function conversaEmFoco() {
  return document.visibilityState === 'visible' && document.hasFocus() ? conversaAberta : null
}

let audio: AudioContext | null = null
export async function prepararSomChat() {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') await audio.resume()
  } catch { /* O navegador pode bloquear áudio até uma interação. */ }
}
export function tocarSomChat() {
  if (!audio || audio.state !== 'running') return
  const oscilador = audio.createOscillator()
  const ganho = audio.createGain()
  oscilador.frequency.value = 880
  ganho.gain.setValueAtTime(0.08, audio.currentTime)
  ganho.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.25)
  oscilador.connect(ganho); ganho.connect(audio.destination)
  oscilador.onended = () => { oscilador.disconnect(); ganho.disconnect() }
  oscilador.start(); oscilador.stop(audio.currentTime + 0.25)
}
export function encerrarSomChat() {
  if (audio) void audio.close().catch(() => {})
  audio = null
  conversaAberta = null
}