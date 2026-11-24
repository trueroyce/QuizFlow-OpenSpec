import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {act,createElement as h} from 'react';
import {ActivityList} from '../src/web/activity-list.js';
import {MappingEditor} from '../src/web/mapping-editor.js';
import {GoogleImport,GoogleOperations,folderPickerView} from '../src/web/google-sheets.js';

test('teacher recovery UI',async t=>{
 const dom=new JSDOM('<div id="root"></div>',{url:'http://127.0.0.1:5173/'}),savedFetch=globalThis.fetch;
 const globals={window:dom.window,document:dom.window.document,navigator:dom.window.navigator,HTMLElement:dom.window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true};
 const before=new Map(Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));for(const [k,value]of Object.entries(globals))Object.defineProperty(globalThis,k,{value,configurable:true,writable:true});
 const {createRoot}=await import('react-dom/client'),container=document.getElementById('root')!;let root=createRoot(container);
 const buttons=()=>[...container.querySelectorAll('button')],button=(text:string)=>buttons().find(b=>b.textContent===text)!;
 async function mount(element:any){await act(async()=>root.unmount());root=createRoot(container);await act(async()=>root.render(element));}
 try{
  await t.test('delete requires explicit confirmation; trash can restore and active deletion stays disabled',async()=>{
   let deleted=false;const posts:string[]=[];globalThis.fetch=async(url,init)=>{const path=String(url);if(init?.method==='POST'){posts.push(path);deleted=path.endsWith('/trash');return Response.json({ok:true});}return Response.json({activities:path.includes('trash=true')?(deleted?[{id:'old',name:'合成活動',phase:'ENDED',created_at:'2026-11-24'}]:[]):[...(!deleted?[{id:'old',name:'合成活動',phase:'ENDED',created_at:'2026-11-24'}]:[]),{id:'active',name:'進行中',phase:'ACTIVE',created_at:'2026-11-24'}]});};
   await mount(h(ActivityList,{onOpen:()=>{}}));assert.equal(button('進行中，結束後可刪除').disabled,true);
   await act(async()=>button('刪除活動').click());assert.ok(container.querySelector('[role=dialog]'));assert.equal(posts.length,0);
   await act(async()=>button('取消').click());assert.equal(container.querySelector('[role=dialog]'),null);assert.equal(posts.length,0);
   await act(async()=>button('刪除活動').click());await act(async()=>button('確認移至回收區').click());assert.deepEqual(posts,['/api/activities/old/trash']);
   await act(async()=>button('查看已刪除活動').click());assert.ok(container.textContent?.includes('活動回收區'));await act(async()=>button('復原活動').click());assert.equal(posts.at(-1),'/api/activities/old/restore');
  });
  await t.test('folder picker starts at Drive root; UI names cloud storage and exposes My Drive link',async()=>{
   const seen:any[]=[];class View{constructor(id:any){seen.push(['view',id]);}setIncludeFolders(v:any){seen.push(['include',v]);return this;}setSelectFolderEnabled(v:any){seen.push(['select',v]);return this;}setParent(v:any){seen.push(['parent',v]);return this;}}
   folderPickerView({DocsView:View,ViewId:{FOLDERS:'folders'}});assert.deepEqual(seen,[['view','folders'],['include',true],['select',true],['parent','root']]);
   globalThis.fetch=async()=>Response.json({connected:true});await mount(h(GoogleImport,{id:'activity',disabled:false,onDone:async()=>{}}));
   assert.ok(container.querySelector('a[href="https://drive.google.com/drive/my-drive"]'));assert.ok(container.textContent?.includes('不是Mac本機'));assert.ok(button('從雲端主資料夾選取輸出位置'));
  });
  await t.test('cloud output exposes saved folder, verified named result and local-only explanation',async()=>{
   const folder='https://drive.google.com/drive/folders/synthetic-folder',url='https://docs.google.com/spreadsheets/d/synthetic-result/edit',name='QuizFlow 合成活動｜ABC123｜第1輪｜答案完成版';
   let operations:any[]=[{id:'source',kind:'snapshot',status:'verified',folderUrl:folder},{id:'result',kind:'completed',status:'verified',folderUrl:folder,url,name}];
   globalThis.fetch=async()=>Response.json({operations});await mount(h(GoogleOperations,{id:'cloud',ended:true,native:true,pending:false,onDone:async()=>{}}));
   assert.ok(container.querySelector(`a[href="${folder}"]`));assert.ok(container.querySelector(`a[href="${url}"]`));assert.ok(container.textContent?.includes(name));assert.ok(container.textContent?.includes('自動建立'));
   operations=[{id:'unknown',kind:'completed',status:'unknown',folderUrl:folder}];await mount(h(GoogleOperations,{id:'unknown',ended:true,native:true,pending:false,onDone:async()=>{}}));assert.equal(container.querySelector(`a[href="${url}"]`),null);assert.ok(container.textContent?.includes('結果未知'));
   operations=[];await mount(h(GoogleOperations,{id:'local',ended:true,native:false,pending:false,onDone:async()=>{}}));assert.ok(container.textContent?.includes('不會自動出現在 Google Drive'));assert.ok(container.querySelector('a[href="/api/activities/local/export/workbook"]'));
  });
  await t.test('automatic mapping suggestion requires old-answer acknowledgement before save and confirm',async()=>{
   const q={id:'q1',label:'1',enabled:true,parts:[{id:'p1',label:'1',sheet:'工作表1',target:'',prompt:'合成題文'}]},plan={questions:[q],sheets:[{name:'工作表1',columns:3,rows:[{number:4,cells:[{address:'F4',text:'111'}]}]}],warnings:['答案區含既有內容']};
   const requests:any[]=[];globalThis.fetch=async(url,init)=>{const path=String(url),body=init?.body?JSON.parse(String(init.body)):{};requests.push({path,body});return Response.json(path.endsWith('mapping-repair')?{questions:[{...q,parts:[{...q.parts[0],target:'F4',existingAnswer:'111',replaceExisting:false}]}],repaired:1,unresolved:0}:{ok:true});};
   let dirty=false;await mount(h(MappingEditor,{id:'activity',plan,confirmed:false,disabled:false,onDone:async()=>{},onError:()=>{},onDirty:(v:boolean)=>{dirty=v;}}));
   await act(async()=>button('自動修復答案格').click());assert.equal(requests.length,1);assert.equal(dirty,true);assert.ok(container.textContent?.includes('111'));const acknowledgement=container.querySelector('.existing-answer input') as HTMLInputElement;assert.equal(acknowledgement.checked,false);
   await act(async()=>acknowledgement.click());await act(async()=>button('確認這份答案映射 ✓').click());assert.equal(requests[1].path,'/api/activities/activity/mapping-draft');assert.equal(requests[1].body.questions[0].parts[0].replaceExisting,true);assert.equal(requests[2].path,'/api/activities/activity/mapping-confirm');
  });
 }finally{await act(async()=>root.unmount());globalThis.fetch=savedFetch;for(const [k,v]of before){if(v)Object.defineProperty(globalThis,k,v);else Reflect.deleteProperty(globalThis,k);}dom.window.close();}
});
