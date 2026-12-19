import { describe, expect, it } from 'vitest'
import { deveAvisarChat, type MensagemAviso } from './chatInternoNotificacoes'

const mensagem: MensagemAviso = { id: 'm1', company_id: 'empresa', conversa_id: 'conversa', autor_id: 'colega', tipo: 'texto' }
const conversa = { id: 'conversa', silenciada: false }
describe('avisos do Chat Interno', () => {
  it('avisa mensagem recebida em outra tela ou aba oculta', () => {
    expect(deveAvisarChat(mensagem, 'eu', 'empresa', conversa, null)).toBe(true)
  })
  it('não avisa mensagens próprias', () => {
    expect(deveAvisarChat({ ...mensagem, autor_id: 'eu' }, 'eu', 'empresa', conversa, null)).toBe(false)
  })
  it('não avisa conversas silenciadas', () => {
    expect(deveAvisarChat(mensagem, 'eu', 'empresa', { ...conversa, silenciada: true }, null)).toBe(false)
  })
  it('não avisa quem não participa', () => {
    expect(deveAvisarChat(mensagem, 'eu', 'empresa', undefined, null)).toBe(false)
  })
  it('não avisa mensagens de outra empresa', () => {
    expect(deveAvisarChat(mensagem, 'eu', 'outra', conversa, null)).toBe(false)
  })
  it('não avisa a conversa que está sendo lida em foco', () => {
    expect(deveAvisarChat(mensagem, 'eu', 'empresa', conversa, 'conversa')).toBe(false)
  })
  it('não avisa mensagens apagadas ou de sistema', () => {
    expect(deveAvisarChat({ ...mensagem, apagada: true }, 'eu', 'empresa', conversa, null)).toBe(false)
    expect(deveAvisarChat({ ...mensagem, tipo: 'sistema' }, 'eu', 'empresa', conversa, null)).toBe(false)
  })
  it('avisa mensagens do portal e anexos permitidos', () => {
    expect(deveAvisarChat({ ...mensagem, autor_id: null, tipo: 'anexo' }, 'eu', 'empresa', conversa, null)).toBe(true)
  })
})