import { webcrypto } from 'node:crypto'
import { beforeAll, afterAll, describe, it, expect, vi } from 'vitest'
import { signIntegrationToken, verifyIntegrationToken, tokenMatchesClient } from '../../supabase/functions/_shared/partnerToken'
import { checkPartnerSecurity, INVALID_CLIENT_BODY } from '../../supabase/functions/_shared/partnerIp'
import { authenticateIntegration, sha256Hex } from '../../supabase/functions/_shared/integrationAuth'
import { oauthTokenHandler } from '../../supabase/functions/oauth-token/handler'
import { linhaDeLog, novoContexto } from '../../supabase/functions/_shared/apiProtecao'
const A='00000000-0000-4000-8000-000000000001',B='00000000-0000-4000-8000-000000000002'
const MASTER='fictional-test-key-not-a-live-credential'
beforeAll(() => {vi.stubGlobal('crypto',webcrypto);vi.stubGlobal('Deno',{env:{get:()=>MASTER}})})
afterAll(() => vi.unstubAllGlobals())
const payload=(company=A) => ({iss:'axisinova',sub:'client-a',company_id:company,scope:'exams:read orders:read orders:write',iat:100,exp:9999999999})
function dbFixture(partner=true,modo='desligado',permitido=true,legacy_until:string|null=null,company=A) {
 const row={secret_hash:'',id:'cred',client_id:'client-a',company_id:company,scopes:['exams:read'],is_active:true,revoked_at:null,partner_id:partner?'partner-a':null,uso:partner?'parceiro':'instrumento'}
 const calls:string[]=[]
 const from=(table:string) => {calls.push(table);const filters:Record<string,string>={};const q:any={select:()=>q,update:()=>q,eq:(k:string,v:string)=>{filters[k]=v;return q},maybeSingle:async()=>({data:table==='integration_oauth_clients'?(!filters.company_id || filters.company_id===company?row:null):table==='api_partners'?{id:'partner-a',status:'active',api_authorized:true,archived_at:null}:{partner_api_enabled:true}}),then:(fn:any)=>Promise.resolve({data:null}).then(fn)};return q}
 const rpc=vi.fn(async(fn:string,_args:Record<string,unknown>)=>({data:fn==='partner_api_seguranca_contexto'?{modo,permitido,legacy_until}:{permitido:true},error:null}))
 return {from,rpc,calls,row}
}
const req=(token:string) => new Request('https://example.invalid/partner-orders',{headers:{authorization:`Bearer ${token}`,'sb-forwarded-for':'203.0.113.11'}})
const auth=async(db:any,token:string) => {const request=req(token);const ctx=novoContexto(request,'partner-orders');return {result:await authenticateIntegration(request,db,undefined,ctx),ctx}}
describe('Etapa 6A — assinatura e isolamento',() => {
 it('token A valida em A, não valida como B nem com empresa adulterada',async() => {const token=await signIntegrationToken(payload(),MASTER,true);const verified=await verifyIntegrationToken(token,MASTER);expect(verified?.derived).toBe(true);if(!verified) throw new Error('Token não verificado');expect(tokenMatchesClient(verified,A,true,null)).toBe(true);expect(tokenMatchesClient(verified,B,true,null)).toBe(false);const parts=token.split('.');parts[1]=Buffer.from(JSON.stringify(payload(B))).toString('base64url');expect(await verifyIntegrationToken(parts.join('.'),MASTER)).toBeNull();expect((await auth(dbFixture(true,'desligado',true,null,B),token)).result).toMatchObject({ok:false,status:401})})
 it('tokens globais de parceiros aceitos só dentro da janela, com ou sem company_id',async() => {for(const data of [payload(),{...payload(),company_id:undefined}]) {const token=await signIntegrationToken(data,MASTER);expect((await auth(dbFixture(true,'desligado',true,new Date(Date.now()+7200000).toISOString()),token)).result.ok).toBe(true);expect((await auth(dbFixture(true,'desligado',true,new Date(Date.now()-1).toISOString()),token)).result).toMatchObject({ok:false,status:401})}})
 it('assinatura global de equipamentos preservada, sem consulta adicional',async() => {const token=await signIntegrationToken(payload(),MASTER);const db=dbFixture(false);expect((await auth(db,token)).result).toMatchObject({ok:true,partnerId:null});expect(db.rpc).not.toHaveBeenCalled();expect(db.calls).toEqual(['integration_oauth_clients','integration_oauth_clients']);const derived=await signIntegrationToken(payload(),MASTER,true);expect((await auth(dbFixture(false),derived)).result).toMatchObject({ok:false,status:401})})
 it('token expirado e algoritmo adulterado são recusados',async() => {const token=await signIntegrationToken({...payload(),exp:1},MASTER,true);expect(await verifyIntegrationToken(token,MASTER)).toBeNull();const valid=await signIntegrationToken(payload(),MASTER,true);const parts=valid.split('.');parts[0]=Buffer.from(JSON.stringify({alg:'none'})).toString('base64url');expect(await verifyIntegrationToken(parts.join('.'),MASTER)).toBeNull()})
})
describe('Etapa 6A — aplicação e logs',() => {
 it('Bloquear fora responde 403 IP_NOT_ALLOWED; registra IP_BLOCKED',async() => {const token=await signIntegrationToken(payload(),MASTER,true);const db=dbFixture(true,'bloquear',false);const {result,ctx}=await auth(db,token);expect(result).toMatchObject({ok:false,status:403,code:'IP_NOT_ALLOWED'});expect(linhaDeLog(ctx,403,'IP_NOT_ALLOWED').error_code).toBe('IP_BLOCKED');expect(db.rpc).toHaveBeenCalledTimes(1)})
 it('oauth usa exatamente a mesma resposta de credencial inválida',() => {expect(INVALID_CLIENT_BODY).toEqual({error:'invalid_client',error_description:'Credenciais inválidas ou revogadas'})})
 it('IP dentro passa e Monitorar fora passa com IP_MONITOR',async() => {const token=await signIntegrationToken(payload(),MASTER,true);expect((await auth(dbFixture(true,'bloquear',true),token)).result.ok).toBe(true);const {result,ctx}=await auth(dbFixture(true,'monitorar',false),token);expect(result.ok).toBe(true);expect(linhaDeLog(ctx,200,null).error_code).toBe('IP_MONITOR')})
 it('falha de banco libera IP e registra IP_CHECK_ERROR, sem cache',async() => {const spy=vi.spyOn(console,'error').mockImplementation(()=>{});const db={rpc:vi.fn(async()=>({data:null,error:{message:'failed'}}))};expect(await checkPartnerSecurity(db,A,'partner',null)).toMatchObject({permitido:true,code:'IP_CHECK_ERROR'});await checkPartnerSecurity(db,A,'partner',null);expect(db.rpc).toHaveBeenCalledTimes(2);spy.mockRestore()})
 it('equipamento não consulta nem ganha logs de IP; desconhecido em Bloquear recusa',async() => {const db={rpc:vi.fn(async()=>({data:{modo:'bloquear',permitido:false},error:null}))};expect(await checkPartnerSecurity(db,A,null,null)).toEqual({permitido:true,legacyUntil:null,code:null});expect(db.rpc).not.toHaveBeenCalled();expect(await checkPartnerSecurity(db,A,'partner',null)).toMatchObject({permitido:false,code:'IP_BLOCKED'})})
})

describe('Etapa 6A — requisições OAuth reais no processador, sem banco operacional',() => {
 const request=(secret:string) => new Request('https://example.invalid/oauth-token',{method:'POST',headers:{'content-type':'application/json','sb-forwarded-for':'203.0.113.11'},body:JSON.stringify({grant_type:'client_credentials',client_id:'client-a',client_secret:secret})})
 it('IP bloqueado devolve exatamente o mesmo 401 da senha inválida e registra IP_BLOCKED',async() => {
  const db=dbFixture(true,'bloquear',false);db.row.secret_hash=await sha256Hex('fixture-secret')
  const handler=oauthTokenHandler(db,{})
  const blocked=await handler(request('fixture-secret'))
  const invalid=await handler(request('invalid-fixture'))
  expect(blocked.status).toBe(401);expect(invalid.status).toBe(401)
  expect(await blocked.json()).toEqual(await invalid.json())
  expect(db.rpc.mock.calls.some(([name,args])=>name==='api_oauth_resultado' && (args._log as any).error_code==='IP_BLOCKED')).toBe(true)
 })
 it('IP permitido emite token por empresa; equipamento continua com assinatura global sem consulta de IP',async() => {
  for(const partner of [true,false]) {
   const db=dbFixture(partner,'bloquear',true);db.row.secret_hash=await sha256Hex('fixture-secret')
   const res=await oauthTokenHandler(db,{})(request('fixture-secret'));expect(res.status).toBe(200)
   const body=await res.json();expect(body.expires_in).toBe(3600)
   const token=await verifyIntegrationToken(body.access_token,MASTER);expect(token?.derived).toBe(partner)
   expect(db.rpc.mock.calls.filter(([name])=>name==='partner_api_seguranca_contexto')).toHaveLength(partner?1:0)
  }
 })
})
