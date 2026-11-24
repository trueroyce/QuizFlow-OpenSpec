import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {act,createElement as h} from 'react';
import {RoundSettings} from '../src/web/nine-items.js';
import {ReviewAndStart} from '../src/web/review-and-start.js';

test('teacher preparation: native prompts, draft recovery and review before start',async t=>{
 const dom=new JSDOM('<div id="root"></div>',{url:'http://127.0.0.1:5173/'});
 const globals={window:dom.window,document:dom.window.document,navigator:dom.window.navigator,HTMLElement:dom.window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true};
 const previous=new Map(Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)])),fetchBefore=globalThis.fetch;
 for(const [key,value]of Object.entries(globals))Object.defineProperty(globalThis,key,{configurable:true,value,writable:true});
 const {createRoot}=await import('react-dom/client'),container=document.getElementById('root')!;
 let root=createRoot(container),dirty=false,done=0;const requests:any[]=[];
 const snapshot={roundId:'round-1',sourceName:'Google Sheets 來源快照',googleSource:true,mode:'speed',showText:false,plan:{questions:[{id:'q1',enabled:true,label:'1',parts:[{id:'p1',label:'1',prompt:'Google小題一'},{id:'p2',label:'2',prompt:'Google小題二'}]}]}};
 const settings=(s:any)=>h(RoundSettings,{s,onDirty:(v:boolean)=>{dirty=v;},onDone:async()=>{done++;}});
 async function render(element:any){await act(async()=>root.render(element));}
 const checkbox=()=>container.querySelector('input[type=checkbox]') as HTMLInputElement;
 const save=()=>[...container.querySelectorAll('button')].find(b=>b.textContent==='手動儲存模式與題文')!;
 globalThis.fetch=async(_url,init)=>{requests.push(JSON.parse(String(init?.body)));return Response.json({ok:true});};
 try{
  await t.test('native checkbox previews each part and persists without Google writes',async()=>{
   await render(settings(snapshot));assert.equal(checkbox().disabled,false);assert.equal(dirty,false);
   await act(async()=>checkbox().click());assert.equal(dirty,true);assert.ok(container.textContent?.includes('Google小題一'));assert.ok(container.textContent?.includes('Google小題二'));
   await act(async()=>save().click());assert.deepEqual(requests.at(-1),{mode:'speed',showText:true});assert.equal(done,1);
   await render(settings({...snapshot,showText:true}));assert.equal(dirty,false);assert.equal(checkbox().checked,true);
  });
  await t.test('polling preserves edits; replacing source clears stale draft even when saved flag stays false',async()=>{
   await render(settings(snapshot));await act(async()=>checkbox().click());assert.equal(dirty,true);
   await render(settings(structuredClone(snapshot)));assert.equal(checkbox().checked,true);assert.equal(dirty,true);
   await render(settings({...snapshot,plan:{questions:[{...snapshot.plan.questions[0],id:'replacement-question'}]}}));assert.equal(checkbox().checked,false);assert.equal(dirty,false);
  });
  await t.test('failed save retains draft, reports error and releases save state',async()=>{
   await act(async()=>checkbox().click());globalThis.fetch=async()=>Response.json({code:'TEST_FAILURE',message:'合成儲存失敗'},{status:500});
   await act(async()=>save().click());assert.equal(save().disabled,false);assert.equal(checkbox().disabled,false);assert.equal(checkbox().checked,true);assert.equal(dirty,true);assert.ok(container.querySelector('[role=alert]'));
  });
  await t.test('missing Google text falls back to question number',async()=>{
   await render(settings({...snapshot,showText:true,plan:{questions:[{id:'missing',enabled:true,label:'2',parts:[{id:'p',label:'1'}]}]}}));
   assert.ok(container.textContent?.includes('第2題'));assert.ok(container.textContent?.includes('沒有可辨識題文，學生只看題號'));
  });
  await t.test('review comes before start; unsaved settings explain block and cannot start',async()=>{
   let starts=0;const props={confirmed:true,busy:false,offline:false,settingsDirty:true,mappingDirty:false,onStart:()=>{starts++;},children:h('section',null,h('h2',null,'核對題號與答案格'))};
   await render(h(ReviewAndStart,props));const headings=[...container.querySelectorAll('h2')].map(e=>e.textContent);assert.deepEqual(headings,['核對題號與答案格','題目與答案格都看過了嗎？']);
   const start=()=>container.querySelector('button')!;assert.equal(start().disabled,true);assert.ok(container.textContent?.includes('手動儲存模式與題文'));await act(async()=>start().click());assert.equal(starts,0);
   await render(h(ReviewAndStart,{...props,settingsDirty:false}));assert.equal(start().disabled,false);await act(async()=>start().click());assert.equal(starts,1);
   for(const blocked of [{confirmed:false},{mappingDirty:true},{offline:true},{busy:true}]){await render(h(ReviewAndStart,{...props,settingsDirty:false,...blocked}));assert.equal(start().disabled,true);}
  });
 }finally{
  await act(async()=>root.unmount());globalThis.fetch=fetchBefore;
  for(const [key,value]of previous){if(value)Object.defineProperty(globalThis,key,value);else Reflect.deleteProperty(globalThis,key);}
  dom.window.close();
 }
});
