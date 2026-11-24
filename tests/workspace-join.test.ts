import {StudentTextControl} from '../src/web/student-text-control.js';
import {StudentQuestions} from '../src/web/student-questions.js';
import {Results} from '../src/web/results.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {act,createElement as h} from 'react';
import {mkdtemp,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:net';
import {ActivityList} from '../src/web/activity-list.js';
import {studentEntryUrl,isLocalStudentHost} from '../src/shared/student-entry.js';
import {createRequestId} from '../src/web/client-uuid.js';
import {loadConfig} from '../src/config.js';
import {startDatabase} from '../tools/database.js';
import {migrate} from '../tools/migrate.js';
import {createPool} from '../src/server/database.js';
import {createApp} from '../src/server/app.js';

const first='10000000-0000-4000-8000-000000000001',second='20000000-0000-4000-8000-000000000002';
test('student links isolate each local activity and group; LAN links remain reachable',()=>{
 const a=new URL(studentEntryUrl('http://127.0.0.1:5173',first,'CODE','第 1 組',0)),b=new URL(studentEntryUrl('http://127.0.0.1:5173',first,'CODE','第 2 組',1)),other=new URL(studentEntryUrl('http://127.0.0.1:5173',second,'CODE','第 1 組',0));
 assert.notEqual(a.hostname,b.hostname);assert.notEqual(a.hostname,other.hostname);assert.ok(isLocalStudentHost(a.hostname));assert.equal(a.port,'5173');assert.equal(a.searchParams.get('group'),'第 1 組');assert.equal(a.hash,'#/join');
 assert.equal(isLocalStudentHost(a.hostname+'.evil.test'),false);assert.equal(isLocalStudentHost(`qf-${first}-g21.localhost`),false);assert.throws(()=>studentEntryUrl(a.origin,'invalid','CODE','第1組',0));
 assert.equal(new URL(studentEntryUrl('http://192.168.50.2:5173',first,'CODE','第 1 組',0)).hostname,'192.168.50.2');
});

test('join information is usable directly on teacher workspace without opening an activity',async()=>{
 const dom=new JSDOM('<div id="root"></div>',{url:'http://127.0.0.1:5173/'}),savedFetch=globalThis.fetch;
 const globals={window:dom.window,document:dom.window.document,navigator:dom.window.navigator,HTMLElement:dom.window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true},before=new Map(Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 for(const [k,value]of Object.entries(globals))Object.defineProperty(globalThis,k,{value,configurable:true,writable:true});
 const paths:string[]=[];globalThis.fetch=async url=>{const path=String(url);paths.push(path);if(path.includes('/join-link'))return Response.json({qr:null,joinUrl:null,reason:'合成環境未啟用LAN'});if(path.includes('/join-info'))return Response.json({classroomId:path.includes(first)?first:second,code:'SYNTHETIC',groups:[{id:'a',name:'第 1 組',password:'synthetic-a'},{id:'b',name:'第 2 組',password:'synthetic-b'}]});return Response.json({activities:[first,second].map(id=>({id,name:'合成課堂',phase:'WAITING',created_at:'2026-11-24'}))});};
 const {createRoot}=await import('react-dom/client'),container=document.getElementById('root')!,root=createRoot(container);let opened=0;
 try{
  await act(async()=>root.render(h(ActivityList,{onOpen:()=>{opened++;}})));assert.ok(!paths.some(p=>p.includes('join-info')));
  const panels=container.querySelectorAll('.workspace-join');assert.equal(panels.length,2);await act(async()=>(panels[0].querySelector('button') as HTMLButtonElement).click());
  assert.equal(opened,0);assert.ok(container.textContent?.includes('本活動組別加入資訊')||container.querySelector('[aria-label="本活動組別加入資訊"]'));assert.ok(container.textContent?.includes('QR／連結加入'));
  assert.ok(!container.textContent?.includes('synthetic-a'));const links=panels[0].querySelectorAll('a');assert.equal(links.length,2);assert.notEqual(new URL(links[0].href).hostname,new URL(links[1].href).hostname);
  await act(async()=>(panels[1].querySelector('button') as HTMLButtonElement).click());assert.notEqual(new URL(links[0].href).hostname,new URL(panels[1].querySelector('a')!.href).hostname);assert.equal(opened,0);
 }finally{await act(async()=>root.unmount());globalThis.fetch=savedFetch;for(const [k,v]of before){if(v)Object.defineProperty(globalThis,k,v);else Reflect.deleteProperty(globalThis,k);}dom.window.close();}
});

test('isolated local origins submit both groups and teacher receives persisted answers',async()=>{
 const socket=createServer();await new Promise<void>(r=>socket.listen(0,'127.0.0.1',r));const port=(socket.address() as any).port;await new Promise<void>(r=>socket.close(()=>r()));
 process.env.QF_DATA_DIR=await mkdtemp(join(tmpdir(),'qf-workspace-submit-'));process.env.QF_DB_PORT=String(port);const config=loadConfig(),db=await startDatabase(config);await migrate(config);const app=await createApp(createPool(config),config);
 const origin='http://127.0.0.1:5173',call=(method:any,url:string,payload?:any,cookie?:string,from=origin)=>app.inject({method,url,headers:{origin:from,...(cookie?{cookie}:{})},...(payload!==undefined?{payload}:{})}),cookie=(r:any)=>String(r.headers['set-cookie']).split(';')[0];
 try{
  const password=(await readFile(join(config.dataDir,'teacher-password.txt'),'utf8')).trim(),T=cookie(await call('POST','/api/teacher/session',{password})),id=(await call('POST','/api/activities',{name:'同瀏覽器雙組合成驗證',groupCount:2},T)).json().id;
  const info=(await call('GET',`/api/activities/${id}/join-info`,undefined,T)).json();assert.equal(info.classroomId,id);const members:string[]=[],origins:string[]=[];
  for(let i=0;i<2;i++){const g=info.groups[i],from=new URL(studentEntryUrl(origin,info.classroomId,info.code,g.name,i)).origin;origins.push(from);const login=await call('POST','/api/member/session',{code:info.code,groupName:g.name,password:g.password},undefined,from);assert.equal(login.statusCode,200,login.body);assert.ok(!String(login.headers['set-cookie']).includes('Domain='));members.push(cookie(login));}
  const both=T+'; '+members[0];assert.equal((await call('GET','/api/session',undefined,both)).json().teacher,true);assert.equal((await call('GET','/api/session',undefined,both)).json().member.activityId,id);
  await call('POST',`/api/activities/${id}/example`,{kind:'single'},T);await call('POST',`/api/activities/${id}/mapping-confirm`,{},T);await call('POST',`/api/activities/${id}/start`,{},T);
  const q=(await call('GET',`/api/activities/${id}/snapshot`,undefined,T)).json().questions[0];const payload={roundId:id,requestId:createRequestId(),answers:{[q.parts[0].id]:'A合成答案'}};
  assert.equal((await call('POST',`/api/activities/${id}/questions/${q.id}/submissions`,payload,both,origins[0])).json().status,'accepted');
  assert.equal((await call('POST',`/api/activities/${id}/questions/${q.id}/submissions`,payload,members[0],origins[0])).json().status,'already_submitted');
  assert.equal((await call('POST',`/api/activities/${id}/questions/${q.id}/submissions`,{...payload,requestId:createRequestId(),answers:{[q.parts[0].id]:'B合成答案'}},members[1],origins[1])).json().status,'accepted');
  const teacher=(await call('GET',`/api/activities/${id}/snapshot`,undefined,T)).json();assert.equal(teacher.results.length,2);assert.deepEqual(teacher.results.map((r:any)=>r.rank),[1,2]);
  const own=(await call('GET',`/api/activities/${id}/snapshot?view=member`,undefined,both)).json();assert.deepEqual(own.own[q.id],payload.answers);assert.equal(own.plan,undefined);assert.equal(own.results,undefined);
  assert.equal((await call('POST',`/api/activities/${id}/questions/${q.id}/submissions`,payload,members[0],origins[0]+'.evil.test')).statusCode,403);
  assert.ok(own.questions[0].parts[0].prompt.includes('大腦'),'import defaults to student text visible');
  assert.equal((await call('PUT',`/api/activities/${id}/student-display`,{showText:false},members[0])).statusCode,401);
  assert.equal((await call('PUT',`/api/activities/${id}/student-display`,{showText:false,mode:'correctness'},T)).statusCode,422);
  assert.equal((await call('PUT',`/api/activities/${id}/student-display`,{showText:false},T)).statusCode,200);
  assert.equal((await call('GET',`/api/activities/${id}/snapshot?view=member`,undefined,members[0])).json().questions[0].parts[0].prompt,undefined);
  assert.equal((await call('PUT',`/api/activities/${id}/settings`,{mode:'correctness',showText:true},T)).statusCode,409,'mode and legacy frozen settings cannot change');
  assert.equal((await call('PUT',`/api/activities/${id}/student-display`,{showText:true},T)).statusCode,200);
  const displayed=(await call('GET',`/api/activities/${id}/snapshot?view=member`,undefined,members[0])).json();assert.ok(displayed.questions[0].parts[0].prompt.includes('大腦'));assert.deepEqual(displayed.own,own.own);assert.deepEqual((await call('GET',`/api/activities/${id}/snapshot`,undefined,T)).json().results,teacher.results);

 }finally{await app.close();await db.stop();}
});


test('student single/grouped prompts, missing text, results and active display control DOM',async()=>{
 const dom=new JSDOM('<div id="root"></div>',{url:'http://127.0.0.1:5173/'}),savedFetch=globalThis.fetch,globals={window:dom.window,document:dom.window.document,navigator:dom.window.navigator,HTMLElement:dom.window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true},before=new Map(Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));for(const [k,value]of Object.entries(globals))Object.defineProperty(globalThis,k,{value,configurable:true,writable:true});
 const {createRoot}=await import('react-dom/client'),container=document.getElementById('root')!,root=createRoot(container);const requests:any[]=[];globalThis.fetch=async(url,init)=>{requests.push({url:String(url),body:JSON.parse(String(init?.body))});return Response.json({ok:true});};
 const s:any={id:first,roundId:first,name:'合成',phase:'ACTIVE',role:'member',groupName:'合成A',showText:true,own:{},questions:[{id:'q1',label:'1',parts:[{id:'p1',label:'1',prompt:'CPU合成題文'},{id:'p2',label:'2',prompt:'Windows合成小題'}]},{id:'q2',label:'2',parts:[{id:'p3',label:'1'}]}]};
 try{await act(async()=>root.render(h(StudentQuestions,{s,offline:false,onRefresh:async()=>{},onError:()=>{},onUnknown:()=>{}})));assert.ok(container.textContent?.includes('CPU合成題文'));assert.ok(container.textContent?.includes('Windows合成小題'));assert.ok(container.textContent?.includes('來源沒有可辨識題文'));
  await act(async()=>root.render(h(Results,{s:{...s,phase:'ENDED',published:true,results:[]}})));assert.ok(container.textContent?.includes('CPU合成題文'));
  await act(async()=>root.render(h(StudentTextControl,{s:{...s,showText:false},onDone:async()=>{}})));await act(async()=>container.querySelector('input')!.click());await act(async()=>container.querySelector('button')!.click());assert.equal(requests[0].url,`/api/activities/${first}/student-display`);assert.deepEqual(requests[0].body,{showText:true});
 }finally{await act(async()=>root.unmount());globalThis.fetch=savedFetch;for(const [k,v]of before){if(v)Object.defineProperty(globalThis,k,v);else Reflect.deleteProperty(globalThis,k);}dom.window.close();}
});
