import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import { afterEach, describe, it, expect, vi } from 'vitest'
import { FarmaciaPermissoes } from './FarmaciaPermissoes'
const state = vi.hoisted(() => ({ data: {gerenciar:false,funcoes:[] as {codigo:string;nome:string;acao:string;ativo:boolean}[]} }))
vi.mock('@/hooks/useFarmaciaFuncoes', () => ({useFarmaciaFuncoes: () => ({data:state.data})}))
vi.mock('@/context/AuthContext', () => ({useAuth: () => ({user:{companyId:'empresa'}})}))
const code = 'farmacia_multi.estoque.ver'
const inactive = {codigo:code,nome:'Ver estoque da própria farmácia',acao:'view',ativo:false}
afterEach(cleanup)
describe('Seleção de permissões multi-farmácia', () => {
  it('função inativa não pode ser marcada mesmo presente no perfil', () => {
    state.data = {gerenciar:false,funcoes:[inactive]}
    const onChange = vi.fn(); render(<FarmaciaPermissoes values={[code]} onChange={onChange} />)
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0); expect(onChange).not.toHaveBeenCalled()
  })
  it('ativar não marca por padrão; seleção explícita guarda apenas o código selecionado', () => {
    state.data = {gerenciar:false,funcoes:[{...inactive,ativo:true}]}
    const onChange = vi.fn(); render(<FarmaciaPermissoes values={[]} onChange={onChange} />)
    expect(screen.getByRole('checkbox')).not.toBeChecked()
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('checkbox')); expect(onChange).toHaveBeenCalledWith([code])
  })
  it('desativar remove a opção sem reescrever as permissões gravadas', () => {
    state.data = {gerenciar:false,funcoes:[{...inactive,ativo:true}]}
    const onChange = vi.fn(); const {rerender} = render(<FarmaciaPermissoes values={[code]} onChange={onChange} />)
    state.data = {gerenciar:false,funcoes:[]}; rerender(<FarmaciaPermissoes values={[code]} onChange={onChange} />)
    expect(screen.queryAllByRole('checkbox')).toHaveLength(0); expect(onChange).not.toHaveBeenCalled()
  })
})
