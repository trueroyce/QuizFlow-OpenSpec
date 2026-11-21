import test from 'node:test';
import assert from 'node:assert/strict';
import {api,ApiError} from '../src/web/client-api.js';

test('client transport classifies incomplete responses as unknown, never as accepted',async t=>{
 const original=globalThis.fetch;
 try{
  await t.test('socket closed before headers',async()=>{globalThis.fetch=async()=>{throw new TypeError('synthetic disconnect');};await assert.rejects(api('/test','POST',{}),e=>e instanceof ApiError&&e.code==='UNKNOWN');});
  await t.test('body stream fails after HTTP200 headers',async()=>{globalThis.fetch=async()=>new Response(new ReadableStream({start(c){c.enqueue(new TextEncoder().encode('{'));c.error(new TypeError('truncated'));}}));await assert.rejects(api('/test','POST',{}),e=>e instanceof ApiError&&e.code==='UNKNOWN'&&e.message.includes('未完整收到'));});
  await t.test('malformed proxy body cannot become a success',async()=>{globalThis.fetch=async()=>new Response('<html>gateway error</html>',{status:502});await assert.rejects(api('/test','POST',{}),e=>e instanceof ApiError&&e.code==='UNKNOWN');});
  await t.test('known rejection and fully received acceptance retain server meaning',async()=>{globalThis.fetch=async()=>Response.json({code:'ACTIVITY_ENDED',message:'活動已結束'},{status:409});await assert.rejects(api('/test','POST',{}),e=>e instanceof ApiError&&e.code==='ACTIVITY_ENDED');globalThis.fetch=async()=>Response.json({status:'accepted',answers:{q:'raw'}});assert.deepEqual(await api('/test','POST',{}),{status:'accepted',answers:{q:'raw'}});});
 }finally{globalThis.fetch=original;}
});

test('development HTTP serves the client transport module as JavaScript, outside the API proxy',async()=>{
 const {createServer}=await import('vite');const {projectRoot}=await import('../src/config.js');const {join}=await import('node:path');
 const vite=await createServer({configFile:join(projectRoot,'vite.config.ts'),server:{host:'127.0.0.1',port:0,strictPort:false}});
 try{await vite.listen();const address=vite.httpServer!.address() as {port:number};const base=`http://127.0.0.1:${address.port}`;const response=await fetch(base+'/main.tsx');assert.equal(response.status,200);const main=await response.text();const transport=main.match(/from\s*["']([^"']*\/client-api\.ts(?:\?[^"']*)?)["']/);assert.ok(transport,'Actual development entry must load the transport module outside /api proxy paths');const module=await fetch(new URL(transport[1],base));assert.equal(module.status,200);assert.match(module.headers.get('content-type')??'',/(javascript|ecmascript)/);assert.ok((await module.text()).includes('UNKNOWN'));const projection=await fetch(base+'/projection.html?activity=synthetic-class');assert.equal(projection.status,200);const html=await projection.text();assert.ok(html.includes('/projection.tsx'));assert.ok(!html.includes('/main.tsx'));const entry=await fetch(base+'/projection.tsx');assert.equal(entry.status,200);const js=await entry.text();assert.ok(js.includes('Projection'));assert.ok(!js.includes('jsxDEV(App'));}finally{await vite.close();}
});

test('manual projection reveal discards a delayed old-round response after a new round starts',async()=>{
 const {canRevealProjectionResult,projectionResultGate}=await import('../src/web/projection-state.js');
 const gate=projectionResultGate();
 const old={roundId:'synthetic-round-1',phase:'ENDED',published:true};
 gate.update(old);
 const ticket=gate.begin();
 assert.ok(ticket);
 assert.equal(gate.update({...old}),false,'ordinary poll keeps an in-flight reveal valid');
 assert.equal(gate.accepts(ticket,{roundId:old.roundId}),true);
 const next={roundId:'synthetic-round-2',phase:'ACTIVE',published:false};
 let finish!:(result:{roundId:string})=>void;
 const later=new Promise<{roundId:string}>(resolve=>{finish=resolve;}).then(result=>gate.accepts(ticket,result));
 gate.update(next);
 finish({roundId:old.roundId});
 assert.equal(await later,false);
 assert.equal(canRevealProjectionResult(next,old),false);
 assert.equal(gate.begin(),null);
 const ended={...next,phase:'ENDED',published:true};
 gate.update(ended);
 assert.equal(canRevealProjectionResult(ended,old),false);
 const run=gate.begin();
 assert.ok(run);
 assert.equal(gate.accepts(run,old),false);
 assert.equal(gate.accepts(run,ended),true);
 gate.update(null);
 assert.equal(gate.accepts(run,ended),false,'unmount or activity change invalidates the request');
});
