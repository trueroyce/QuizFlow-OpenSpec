import type {FastifyInstance,FastifyRequest} from 'fastify';
import type pg from 'pg';
import type {Config} from '../config.js';
import {GoogleClientStore,type GoogleFetch} from './google-client.js';
import {GoogleService} from './google-service.js';
import {requireValue} from './security.js';
export async function registerGoogleRoutes(app:FastifyInstance,pool:pg.Pool,config:Config,teacher:(r:FastifyRequest)=>Promise<{owner_id:string|null;token_hash:string}>,fetcher?:GoogleFetch){
 const google=new GoogleClientStore(pool,config,fetcher),service=new GoogleService(pool,google);
 const input=(r:FastifyRequest,keys:string[])=>{requireValue(r.body&&typeof r.body==='object'&&!Array.isArray(r.body));const b=r.body as any;requireValue(Object.keys(b).every(k=>keys.includes(k)));return b;};
 app.get('/api/google/status',async r=>google.status((await teacher(r)).owner_id!));
 app.post('/api/google/config',async r=>{const user=await teacher(r);await google.save(user.owner_id!,input(r,['credentials','apiKey','projectNumber']));return {ok:true};});
 app.post('/api/google/connect',async(r,reply)=>{const user=await teacher(r);input(r,[]);const flow=await google.begin(user.owner_id!,user.token_hash);reply.header('Set-Cookie',`qf_google_state=${flow.state}; HttpOnly; SameSite=Lax; Path=/api/google/callback; Max-Age=600`);return {url:flow.url};});
 app.get('/api/google/callback',async(r,reply)=>{const query=r.query as any,stateCookie=r.headers.cookie?.split(';').map(v=>v.trim()).find(v=>v.startsWith('qf_google_state='))?.slice(16);let result='connected';try{await google.finish(query.state,stateCookie,query.code);}catch{result='not_connected';}reply.header('Set-Cookie','qf_google_state=; HttpOnly; SameSite=Lax; Path=/api/google/callback; Max-Age=0');return reply.redirect(`http://127.0.0.1:${config.webPort}/?google=${result}#/teacher`);});
 app.post('/api/google/disconnect',async r=>{const user=await teacher(r);input(r,[]);await google.disconnect(user.owner_id!);return {ok:true};});
 app.post('/api/google/picker',async r=>{const user=await teacher(r);input(r,[]);const client=await google.client(user.owner_id!);return {accessToken:await google.access(user.owner_id!),apiKey:client.apiKey,appId:client.projectNumber};});
 app.post('/api/activities/:id/source-google',async r=>{const user=await teacher(r);await service.owned(pool,(r.params as any).id,user.owner_id!);const body=input(r,['fileId','folderId','requestId']);return service.import(user.owner_id!,(r.params as any).id,body);});
 app.post('/api/activities/:id/export/sheets',async r=>{const user=await teacher(r);input(r,[]);return service.export(user.owner_id!,(r.params as any).id);});
 app.post('/api/activities/:id/export/sheets-original',async r=>{
  const user=await teacher(r),body=input(r,['confirm']);
  requireValue(body.confirm===true,'GOOGLE_CONFIRM_REQUIRED',422,'請先確認要寫回匯入時選取的原試算表');
  return service.export(user.owner_id!,(r.params as any).id,'original');
 });
 app.get('/api/activities/:id/google-operations',async r=>({operations:await service.list((await teacher(r)).owner_id!,(r.params as any).id)}));
 app.post('/api/activities/:id/google-operations/:operation/recheck',async r=>{const user=await teacher(r);input(r,[]);const {id,operation}=r.params as any;await service.owned(pool,id,user.owner_id!);const op=(await pool.query('SELECT id FROM google_operations WHERE id=$1 AND activity_id=$2 AND owner_id=$3',[operation,id,user.owner_id])).rows[0];requireValue(op,'FORBIDDEN',403);return service.run(user.owner_id!,operation);});
}
