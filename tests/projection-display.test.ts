import {Projection} from '../src/web/nine-items.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';import {join} from 'node:path';import {createServer} from 'node:net';import {randomUUID} from 'node:crypto';
import {JSDOM} from 'jsdom';import {act,createElement as h} from 'react';
import {loadConfig} from '../src/config.js';import {startDatabase} from '../tools/database.js';import {migrate} from '../tools/migrate.js';import {createPool} from '../src/server/database.js';import {createApp} from '../src/server/app.js';
import {ProjectionSettings,ProjectionLive,ProjectionJoin} from '../src/web/projection-display.js';
import {projectionResultGate,canRevealProjectionResult} from '../src/web/projection-state.js';

test('projection teacher disclosure with real PostgreSQL',async t=>{
 const socket=createServer();await new Promise<void>(r=>socket.listen(0,'127.0.0.1',r));const port=(socket.address() as any).port;await new Promise<void>(r=>socket.close(()=>r()));process.env.QF_DATA_DIR=await mkdtemp(join(tmpdir(),'qf-projection-'));process.env.QF_DB_PORT=String(port);
 const config={...loadConfig(),joinBaseUrl:'http://192.168.50.10:5173/'},db=await startDatabase(config);await migrate(config);const app=await createApp(createPool(config),config),origin='http://127.0.0.1:5173';
 const call=(method:any,url:string,payload?:any,cookie?:string)=>app.inject({method,url,headers:{origin,...(cookie?{cookie}:{})},...(payload!==undefined?{payload}:{})}),cookie=(r:any)=>String(r.headers['set-cookie']).split(';')[0],password=(await readFile(join(config.dataDir,'teacher-password.txt'),'utf8')).trim();
 const T=cookie(await call('POST','/api/teacher/session',{password})),id=(await call('POST','/api/activities',{name:'投影合成驗證',groupCount:2},T)).json().id;await call('POST',`/api/activities/${id}/example`,{kind:'single'},T);
 const snapshot=async()=> (await call('GET',`/api/activities/${id}/snapshot`,undefined,T)).json(),project=async(query='')=>(await call('GET',`/api/activities/${id}/projection${query}`)).json();
 const info=(await call('GET',`/api/activities/${id}/join-info`,undefined,T)).json(),members:string[]=[];for(const g of info.groups)members.push(cookie(await call('POST','/api/member/session',{code:info.code,groupName:g.name,password:g.password})));
 const questions=(await snapshot()).questions,q=questions[0],q2=questions[1];let opts={showQuestions:true,showSubmissions:false,showAnswers:false,questionId:q.id};
 const settings=(v:any,c=T)=>call('PUT',`/api/activities/${id}/projection-settings`,v,c);
 try{
  await t.test('defaults disclose no prompt/status/answers; settings owner, role, Origin and shape checked',async()=>{
   const defaults=await project();assert.equal(defaults.code,info.code);assert.equal(new URL(defaults.joinUrl).searchParams.get('code'),info.code);assert.match(defaults.qr,/^data:image\/png;base64,/);for(const g of info.groups)assert.ok(!JSON.stringify(defaults).includes(g.password));assert.equal(defaults.liveQuestions,undefined);assert.equal(defaults.liveSubmissions,undefined);
   assert.equal((await settings(opts,'')).statusCode,401);assert.equal((await settings(opts,members[0])).statusCode,401);
   const foreignApp=await createApp(createPool(config),{...config,teacherOwnerId:randomUUID()});let F='';try{F=cookie(await foreignApp.inject({method:'POST',url:'/api/teacher/session',headers:{origin},payload:{password}}));}finally{await foreignApp.close();}assert.equal((await settings(opts,F)).statusCode,403);
   assert.equal((await app.inject({method:'PUT',url:`/api/activities/${id}/projection-settings`,headers:{origin:'https://evil.example',cookie:T},payload:opts})).statusCode,403);
   for(const bad of [{...opts,showAnswers:true},{...opts,questionId:randomUUID()},{...opts,showQuestions:'yes'},{...opts,unexpected:true}])assert.equal((await settings(bad)).statusCode,422);
  });
  await t.test('projection prompt independent of student text; safe focused question DTO',async()=>{
   assert.equal((await settings(opts)).statusCode,200);const p=await project();assert.equal(p.liveQuestions.length,1);assert.ok(p.liveQuestions[0].parts[0].prompt.includes('大腦'));for(const field of ['sheet','target','existingAnswer'])assert.equal(p.liveQuestions[0].parts[0][field],undefined);
   await call('PUT',`/api/activities/${id}/settings`,{mode:'correctness',showText:false},T);const own=(await call('GET',`/api/activities/${id}/snapshot?view=member`,undefined,members[0])).json();assert.equal(own.questions[0].parts[0].prompt,undefined);
   await call('PUT',`/api/activities/${id}/settings`,{mode:'correctness',showText:false},T);await call('POST',`/api/activities/${id}/mapping-confirm`,{},T);await call('POST',`/api/activities/${id}/start`,{},T);
   for(let i=0;i<2;i++)assert.equal((await call('POST',`/api/activities/${id}/questions/${q.id}/submissions`,{roundId:id,requestId:randomUUID(),answers:{[q.parts[0].id]:'SECRET_ANSWER_'+i}},members[i])).statusCode,200);
   await call('POST',`/api/activities/${id}/questions/${q2.id}/submissions`,{roundId:id,requestId:randomUUID(),answers:{[q2.parts[0].id]:'OTHER_QUESTION_ANSWER'}},members[1]);assert.equal((await project()).liveSubmissions,undefined);
  });
  await t.test('teacher opts into submission notices; answers absent from API until explicitly enabled',async()=>{
   opts={...opts,showSubmissions:true};assert.equal((await settings(opts)).statusCode,200);const p=await project('?showAnswers=true');assert.equal(p.code,info.code);assert.equal(new URL(p.joinUrl).searchParams.get('code'),info.code);assert.match(p.qr,/^data:image\/png;base64,/);for(const g of info.groups)assert.ok(!JSON.stringify(p).includes(g.password));assert.equal(p.liveSubmissions.length,2);assert.equal(p.liveSubmissions[0].groupName,'第 1 組');assert.ok(!JSON.stringify(p).includes('SECRET_ANSWER'));assert.ok(!JSON.stringify(p).includes('OTHER_QUESTION_ANSWER'));assert.equal(p.liveSubmissions[0].rank,undefined);assert.equal(p.results,undefined);assert.equal(p.outcome,undefined);
   opts={...opts,showAnswers:true};await settings(opts);const visible=await project();assert.equal(visible.liveSubmissions[0].answers[q.parts[0].id],'SECRET_ANSWER_0');assert.equal((await call('GET',`/api/activities/${id}/projection?results=true`)).statusCode,409);
   const own=(await call('GET',`/api/activities/${id}/snapshot?view=member`,undefined,members[0])).json();assert.ok(!JSON.stringify(own).includes('SECRET_ANSWER_1'));assert.equal(own.results,undefined);
  });
  await t.test('answer switch applies after publication too; revoking display removes payload',async()=>{
   await call('POST',`/api/activities/${id}/end`,{},T);assert.equal((await call('GET',`/api/activities/${id}/projection?results=true`)).statusCode,409);
   const rows=(await snapshot()).results;for(const row of rows){const part=questions.find((q:any)=>q.id===row.question_id).parts[0];await call('PUT',`/api/activities/${id}/judgement`,{submissionId:row.id,partId:part.id,correct:true},T);}await call('POST',`/api/activities/${id}/publish`,{},T);
   opts={...opts,showAnswers:false};await settings(opts);const hidden=await project('?results=true');assert.ok(hidden.results.every((r:any)=>Object.keys(r.answers).length===0));assert.ok(hidden.outcome.winners.every((w:any)=>!Object.hasOwn(w,'answer')));assert.ok(!JSON.stringify(hidden).includes('SECRET_ANSWER'));
   const key=hidden.displayKey;opts={...opts,showAnswers:true};await settings(opts);assert.notEqual((await project()).displayKey,key);assert.ok(JSON.stringify(await project('?results=true')).includes('SECRET_ANSWER_0'));
   await settings({...opts,showQuestions:false,showSubmissions:false,showAnswers:false});const off=await project();assert.equal(off.liveQuestions,undefined);assert.equal(off.liveSubmissions,undefined);
  });
  await t.test('new round resets disclosure and cannot show previous round answers',async()=>{
   const next=(await call('POST',`/api/activities/${id}/next-round`,{},T)).json().id;await call('POST',`/api/activities/${next}/example`,{kind:'single'},T);await call('POST',`/api/activities/${next}/mapping-confirm`,{},T);await call('POST',`/api/activities/${next}/start`,{},T);const p=await project();assert.equal(p.roundId,next);assert.equal(p.code,info.code);assert.equal(new URL(p.joinUrl).searchParams.get('code'),info.code);assert.match(p.qr,/^data:image\/png;base64,/);assert.equal(p.liveSubmissions,undefined);assert.equal(p.projectionOptions.showAnswers,false);assert.ok(!JSON.stringify(p).includes('SECRET_ANSWER'));
  });
 }finally{await app.close();await db.stop();}
});

test('projection display switch invalidates delayed published results',()=>{
 const gate=projectionResultGate(),shown={roundId:'round',phase:'ENDED',published:true,displayKey:'answers-on'};gate.update(shown);const ticket=gate.begin()!;assert.equal(gate.accepts(ticket,ticket),true,'active ticket can still report fetch failures');gate.update({...shown,displayKey:'answers-off'});assert.equal(gate.accepts(ticket,shown),false);assert.equal(canRevealProjectionResult({...shown,displayKey:'answers-off'},shown),false);gate.update(shown);assert.equal(gate.accepts(ticket,shown),false);
});

test('projection controls and question/submission view DOM',async()=>{
 const dom=new JSDOM('<div id="root"></div>',{url:'http://127.0.0.1:5173/'}),savedFetch=globalThis.fetch,globals={window:dom.window,document:dom.window.document,navigator:dom.window.navigator,HTMLElement:dom.window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true},previous=new Map(Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));for(const [k,value]of Object.entries(globals))Object.defineProperty(globalThis,k,{value,configurable:true,writable:true});
 const {createRoot}=await import('react-dom/client'),container=document.getElementById('root')!,root=createRoot(container);const requests:any[]=[];globalThis.fetch=async(_url,init)=>{requests.push(JSON.parse(String(init?.body)));return Response.json({ok:true});};
 const q={id:'q',label:'1',enabled:true,parts:[{id:'p',label:'1',prompt:'投影合成題文'}]},opts={showQuestions:true,showSubmissions:true,showAnswers:false,questionId:null};
 try{
  await act(async()=>root.render(h(ProjectionSettings,{s:{roundId:'r',projectionOptions:opts,plan:{questions:[q]}},onDone:async()=>{}})));const checks=container.querySelectorAll('input');await act(async()=>checks[2].click());assert.ok(container.textContent?.includes('全班可見'));await act(async()=>container.querySelector('button')!.click());assert.equal(requests[0].showAnswers,true);
  const state={projectionOptions:opts,liveQuestions:[q],liveSubmissions:[{id:'s',questionId:'q',groupName:'第 1 組',answers:{p:'<script>raw answer</script>'}}]};await act(async()=>root.render(h(ProjectionLive,{state})));assert.ok(container.textContent?.includes('投影合成題文'));assert.ok(container.textContent?.includes('第 1 組 已提交'));assert.ok(!container.textContent?.includes('raw answer'));
  await act(async()=>root.render(h(ProjectionLive,{state:{...state,projectionOptions:{...opts,showAnswers:true}}})));assert.ok(container.textContent?.includes('<script>raw answer</script>'));assert.equal(container.querySelector('script'),null);await act(async()=>root.render(h(ProjectionLive,{state:{...state,liveQuestions:[q,{...q,id:'q2',label:'2'}]}})));assert.ok(container.querySelector('.projection-live.multiple'));assert.equal(container.querySelectorAll('.projection-question').length,2);

  const live={...state,roundId:'round',roundNumber:1,phase:'ACTIVE',code:'CLASS123',joinUrl:'http://192.168.50.10:5173/?code=CLASS123#/join',qr:'data:image/png;base64,c3ludGhldGlj'};
  globalThis.fetch=async()=>Response.json(live);
  await act(async()=>root.render(h(Projection,{id:'classroom',renderResults:()=>null})));
  assert.ok(container.textContent?.includes('投影合成題文'));assert.ok(container.querySelector('.projection-header .projection-join'));assert.equal(container.querySelector('.projection-join-code')?.textContent,'CLASS123');assert.equal(container.querySelector('.projection-join img')?.getAttribute('src'),live.qr);assert.equal(container.querySelector('.projection-join a')?.getAttribute('href'),live.joinUrl);assert.ok(!container.textContent?.includes('raw answer'));
  await act(async()=>root.render(h(ProjectionJoin,{state:{...live,phase:'WAITING'}})));assert.equal(container.querySelector('.projection-join-code')?.textContent,'CLASS123');
  await act(async()=>root.render(h(ProjectionJoin,{state:{...live,qr:null,joinUrl:null,reason:'尚未設定同網路可達的加入網址'}})));assert.equal(container.querySelector('img'),null);assert.equal(container.querySelector('a'),null);assert.ok(container.textContent?.includes('CLASS123'));assert.ok(container.textContent?.includes('尚未設定同網路可達'));
  await act(async()=>root.render(h(ProjectionJoin,{state:{...live,phase:'ENDED'}})));assert.equal(container.querySelector('.projection-join'),null);
 }finally{await act(async()=>root.unmount());globalThis.fetch=savedFetch;for(const [k,v]of previous){if(v)Object.defineProperty(globalThis,k,v);else Reflect.deleteProperty(globalThis,k);}dom.window.close();}
});
