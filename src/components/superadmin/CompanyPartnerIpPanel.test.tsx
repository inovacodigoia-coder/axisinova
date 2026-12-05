import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CompanyPartnerIpPanel } from './CompanyPartnerIpPanel'
const fixture=vi.hoisted(()=>({role:'super_admin',entries:[] as {id:string;rede:string;rotulo:string;ativo:boolean;created_at:string}[],rpc:vi.fn()}))
vi.mock('@/context/AuthContext',()=>({useAuth:()=>({user:{role:fixture.role}})}))
vi.mock('@/integrations/supabase/client',()=>({supabase:{rpc:(...args:unknown[])=>fixture.rpc(...args)}}))
vi.mock('sonner',()=>({toast:{success:vi.fn(),error:vi.fn()}}))
const COMPANY='00000000-0000-4000-8000-000000000001'
beforeEach(()=>{fixture.role='super_admin';fixture.entries=[];fixture.rpc.mockReset();fixture.rpc.mockImplementation(async(name:string,args:any)=>{
 if(name==='partner_api_ip_painel') return {data:{modo:'desligado',ips:[...fixture.entries],monitor:0,bloqueados:0,legacy_until:null},error:null}
 if(name==='partner_api_ip_salvar') {fixture.entries.push({id:'fixture-ip',rede:args._rede,rotulo:args._rotulo,ativo:true,created_at:'2026-12-05'});return {data:'fixture-ip',error:null}}
 if(name==='partner_api_ip_remover') {fixture.entries=fixture.entries.filter(i=>i.id!==args._id);return {data:null,error:null}}
 return {data:null,error:null}
})})
afterEach(()=>cleanup())
describe('Painel de IP — regras de acesso e gravação',()=>{
 it.each(['company_admin','employee'])('perfil %s não consulta os IPs',async(role)=>{fixture.role=role;render(<CompanyPartnerIpPanel companyId={COMPANY}/>);await Promise.resolve();expect(fixture.rpc).not.toHaveBeenCalled()})
 it('salva o IP na empresa selecionada e lê novamente sem estado operacional local',async()=>{
  render(<CompanyPartnerIpPanel companyId={COMPANY}/>);
  const input=await screen.findByLabelText('IP público ou CIDR');fireEvent.change(input,{target:{value:'203.0.113.10'}});fireEvent.change(screen.getByLabelText('Rótulo'),{target:{value:'Hospital fictício'}})
  fireEvent.click(screen.getByRole('button',{name:'Adicionar IP'}))
  await waitFor(()=>expect(fixture.entries).toEqual([{id:'fixture-ip',rede:'203.0.113.10',rotulo:'Hospital fictício',ativo:true,created_at:'2026-12-05'}]))
  expect(fixture.rpc).toHaveBeenCalledWith('partner_api_ip_salvar',expect.objectContaining({_company_id:COMPANY,_rede:'203.0.113.10',_rotulo:'Hospital fictício',_confirmar:false}))
  await waitFor(()=>expect(fixture.rpc.mock.calls.filter(([name])=>name==='partner_api_ip_painel').length).toBe(2))
 })
})
