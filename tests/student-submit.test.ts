import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {act,createElement,useState} from 'react';
import type {Snapshot} from '../src/web/main.js';
import {StudentQuestions} from '../src/web/student-questions.js';
import {createRequestId} from '../src/web/client-uuid.js';

const uuidV4=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const qid='10000000-0000-4000-8000-000000000001';
const part='part-1';
const snapshot:Snapshot={id:'20000000-0000-4000-8000-000000000002',roundId:'30000000-0000-4000-8000-000000000003',roundNumber:1,name:'合成LAN提交',phase:'ACTIVE',role:'member',groupName:'合成A組',own:{},questions:[{id:qid,label:'1',parts:[{id:part,label:'1'}]}]};

test('LAN HTTP student form without crypto.randomUUID',async t=>{
 const dom=new JSDOM('<!doctype html><div id="root"></div>',{url:'http://192.168.50.2:5173/'});
 const names=['window','document','navigator','HTMLElement','HTMLTextAreaElement','Event','crypto','IS_REACT_ACT_ENVIRONMENT'] as const;
 const descriptors=new Map(names.map(n=>[n,Object.getOwnPropertyDescriptor(globalThis,n)]));
 const savedFetch=globalThis.fetch;
 const values:Record<string,unknown>={window:dom.window,document:dom.window.document,navigator:dom.window.navigator,HTMLElement:dom.window.HTMLElement,HTMLTextAreaElement:dom.window.HTMLTextAreaElement,Event:dom.window.Event,crypto:dom.window.crypto,IS_REACT_ACT_ENVIRONMENT:true};
 for(const n of names)Object.defineProperty(globalThis,n,{configurable:true,writable:true,value:values[n]});
 // Model the actual LAN failure: getRandomValues exists, randomUUID does not.
 Object.defineProperty(dom.window.crypto,'randomUUID',{configurable:true,value:undefined});
 const {createRoot}=await import('react-dom/client');
 const container=document.getElementById('root')!;
 let root:ReturnType<typeof createRoot>|undefined;
 let own:Record<string,Record<string,string>>={};
 let posts:any[]=[];
 let respond:(body:any)=>Promise<Response>=async body=>{own={[qid]:body.answers};return Response.json({status:'accepted',answers:body.answers});};
 let errors:string[]=[];
 let unknowns=0;
 function Harness(){
  const [s,setSnapshot]=useState(snapshot),[offline,setOffline]=useState(false),[error,setError]=useState('');
  return createElement('section',null,
   createElement('p',{'data-testid':'error'},error),
   createElement(StudentQuestions,{s,offline,onError:(message:string)=>{errors.push(message);setError(message);},onUnknown:()=>{unknowns++;setOffline(true);},onRefresh:async()=>{setSnapshot({...snapshot,own:{...own}});setOffline(false);}}));
 }
 const button=()=>container.querySelector('button') as HTMLButtonElement|null;
 const textarea=()=>container.querySelector('textarea') as HTMLTextAreaElement;
 async function mount(){
  if(root)await act(async()=>root!.unmount());
  own={};posts=[];errors=[];unknowns=0;
  respond=async body=>{own={[qid]:body.answers};return Response.json({status:'accepted',answers:body.answers});};
  globalThis.fetch=async(url,init)=>{
   assert.equal(url,`/api/activities/${snapshot.id}/questions/${qid}/submissions`);
   assert.equal(init?.method,'POST');
   const body=JSON.parse(init?.body as string);posts.push(body);return respond(body);
  };
  root=createRoot(container);await act(async()=>root!.render(createElement(Harness)));
 }
 async function input(text:string){
  const area=textarea();
  await act(async()=>{Object.getOwnPropertyDescriptor(dom.window.HTMLTextAreaElement.prototype,'value')!.set!.call(area,text);area.dispatchEvent(new dom.window.Event('input',{bubbles:true}));});
 }
 async function submit(){await act(async()=>{container.querySelector('form')!.dispatchEvent(new dom.window.Event('submit',{bubbles:true,cancelable:true}));});}
 try{
  await t.test('UUID v4 uses secure random bytes with correct version/variant and no Math.random fallback',()=>{
   assert.equal(typeof crypto.randomUUID,'undefined');
   const original=Math.random;Math.random=()=>{throw Error('Math.random must never generate request identifiers');};
   try{const ids=Array.from({length:256},()=>createRequestId());assert.ok(ids.every(id=>uuidV4.test(id)));assert.equal(new Set(ids).size,ids.length);}finally{Math.random=original;}
  });
  await t.test('real React form sends a valid requestId and unlocks only into accepted, immutable answers',async()=>{
   await mount();await input('合成答案');
   let finish!:(r:Response)=>void;
   respond=()=>new Promise(resolve=>{finish=resolve;});
   await submit();assert.equal(posts.length,1);assert.match(posts[0].requestId,uuidV4);assert.equal(posts[0].roundId,snapshot.roundId);assert.deepEqual(posts[0].answers,{[part]:'合成答案'});
   assert.equal(button()!.disabled,true);assert.equal(button()!.textContent,'確認送出結果…');
   await act(async()=>{own={[qid]:posts[0].answers};finish(Response.json({status:'accepted',answers:posts[0].answers}));});
   assert.equal(textarea().disabled,true);assert.equal(textarea().value,'合成答案');assert.equal(button(),null);assert.match(container.textContent!,/已成功送出/);assert.match(container.textContent!,/其他成員無法覆寫/);
  });
  await t.test('random generator exception before POST releases sending state and allows a subsequent successful attempt',async()=>{
   await mount();await input('重試答案');
   Object.defineProperty(globalThis,'crypto',{configurable:true,value:{getRandomValues(){throw Error('synthetic random source unavailable');}}});
   try{await submit();assert.equal(posts.length,0);assert.equal(button()!.disabled,false);assert.equal(textarea().disabled,false);assert.ok(errors.includes('synthetic random source unavailable'));}finally{Object.defineProperty(globalThis,'crypto',{configurable:true,writable:true,value:dom.window.crypto});}
   await submit();assert.equal(posts.length,1);assert.match(posts[0].requestId,uuidV4);assert.equal(button(),null);
  });
  await t.test('unknown transport outcome retains the exact requestId and answers for retry',async()=>{
   await mount();await input('保留同一答案');
   respond=async()=>{throw new TypeError('synthetic lost connection');};
   await submit();assert.equal(posts.length,1);const first=structuredClone(posts[0]);assert.equal(unknowns,1);assert.equal(button()!.disabled,false);assert.match(container.textContent!,/伺服器尚未收到/);
   respond=async body=>{own={[qid]:body.answers};return Response.json({status:'accepted',answers:body.answers});};
   await submit();assert.equal(posts.length,2);assert.deepEqual(posts[1],first);assert.equal(textarea().disabled,true);assert.equal(button(),null);
  });
  await t.test('known rejection permits correction with a new requestId and already-submitted response locks the server answer',async()=>{
   await mount();await input('第一份答案');respond=async()=>Response.json({code:'VALIDATION_ERROR',message:'synthetic rejection'},{status:422});
   await submit();const first=posts[0].requestId;assert.equal(button()!.disabled,false);
   await input('修正答案');respond=async()=>{own={[qid]:{[part]:'組員已保存'}};return Response.json({status:'already_submitted',answers:own[qid]});};
   await submit();assert.notEqual(posts[1].requestId,first);assert.match(posts[1].requestId,uuidV4);assert.equal(textarea().value,'組員已保存');assert.equal(textarea().disabled,true);assert.equal(button(),null);assert.match(container.textContent!,/已由組員提交/);
  });
  await t.test('blank validation makes no POST and does not leave the form sending',async()=>{
   await mount();await input('   ');await submit();assert.equal(posts.length,0);assert.equal(button()!.disabled,false);assert.equal(textarea().disabled,false);assert.ok(errors.some(x=>x.includes('請填妥所有小題')));
  });
 }finally{
  if(root)await act(async()=>root!.unmount());
  globalThis.fetch=savedFetch;dom.window.close();
  for(const n of names){const d=descriptors.get(n);if(d)Object.defineProperty(globalThis,n,d);else Reflect.deleteProperty(globalThis,n);}
 }
});
