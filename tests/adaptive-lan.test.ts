import test from 'node:test';
import assert from 'node:assert/strict';
import type {NetworkInterfaceInfo} from 'node:os';
import type {Config} from '../src/config.js';
import {privateIPv4,selectLanAddress,startAdaptiveLan} from '../src/server/adaptive-lan.js';
function nic(ip:string){return [{address:ip,netmask:'255.255.255.0',family:'IPv4',mac:'00:00:00:00:00:00',internal:false,cidr:ip+'/24'}] as NetworkInterfaceInfo[];}
test('adaptive LAN chooses a private physical address, excludes VPN/virtual/public and avoids ambiguity',()=>{
 for(const ip of ['10.1.2.3','172.16.1.2','172.31.9.1','192.168.0.89'])assert.ok(privateIPv4(ip));
 for(const ip of ['127.0.0.1','0.0.0.0','140.115.1.2','172.32.0.1','192.168.0.999','192.168.0.-1','::1'])assert.equal(privateIPv4(ip),false);
 assert.deepEqual(selectLanAddress({utun4:nic('10.2.3.4'),bridge0:nic('192.168.9.1'),en1:nic('192.168.0.89')}),{name:'en1',address:'192.168.0.89'});
 assert.equal(selectLanAddress({en0:nic('192.168.1.2'),en1:nic('192.168.2.3')}),undefined);
 assert.equal(selectLanAddress({en0:nic('192.168.1.2'),en1:nic('192.168.2.3')},'en1')?.address,'192.168.2.3');
});
test('Wi-Fi IP changes replace only the private proxy and published QR origin; disconnect and retry remain safe',async()=>{
 let addresses={en1:nic('192.168.0.89')},fail=false;const events:string[]=[];
 const config={webPort:5173,apiPort:3000,dbPort:55432,lanAuto:true,lanHost:'192.168.0.89',joinBaseUrl:'http://192.168.0.89:5173/'} as Config;
 const manager=await startAdaptiveLan(config,{interfaces:()=>addresses,intervalMs:3600000,changed:u=>events.push('publish '+u),listen:async c=>{assert.equal(config.joinBaseUrl,undefined,'do not advertise before bind');events.push('open '+c.lanHost);if(fail)throw new Error('synthetic bind failure');return {close:async()=>{events.push('close '+c.lanHost);}};}});
 try{
  assert.equal(config.joinBaseUrl,'http://192.168.0.89:5173/');const unchanged=events.length;await manager!.refresh();assert.equal(events.length,unchanged);
  addresses={en1:nic('192.168.28.187')};await manager!.refresh();assert.equal(config.joinBaseUrl,'http://192.168.28.187:5173/');assert.ok(events.indexOf('close 192.168.0.89')<events.indexOf('open 192.168.28.187'));
  addresses={en1:[]};await manager!.refresh();assert.equal(config.joinBaseUrl,undefined);assert.equal(config.lanHost,undefined);
  addresses={en1:nic('192.168.0.126')};fail=true;await manager!.refresh();assert.equal(config.joinBaseUrl,undefined,'a failed bind must not produce a QR');
  fail=false;await manager!.refresh();assert.equal(config.joinBaseUrl,'http://192.168.0.126:5173/');assert.equal(config.dbPort,55432);assert.equal(config.apiPort,3000);
 }finally{await manager!.close();}
 const afterClose=events.length;await manager!.refresh();assert.equal(events.length,afterClose);assert.equal(config.joinBaseUrl,undefined);
});
test('shutdown during listener creation closes it without publishing or reopening',async()=>{
 let release!:(v:any)=>void;let started!:()=>void;const ready=new Promise<void>(r=>started=r);let called=0,closed=0;
 const config={webPort:5173,lanAuto:true} as Config;let interfaces={en1:[] as NetworkInterfaceInfo[]};
 const manager=await startAdaptiveLan(config,{interfaces:()=>interfaces,intervalMs:3600000,changed:()=>called++,listen:async()=>{started();return new Promise(r=>release=r);}});
 interfaces={en1:nic('192.168.1.2')};const refresh=manager!.refresh();await ready;const close=manager!.close();release({close:async()=>{closed++;}});await Promise.all([refresh,close]);assert.equal(closed,1);assert.equal(called,0);assert.equal(config.joinBaseUrl,undefined);
});

import {JSDOM} from 'jsdom';
import {act,createElement as h} from 'react';
import {JoinCard} from '../src/web/nine-items.js';
test('QR card refreshes changed Wi-Fi origin, hides old activity and ignores late responses',async()=>{
 const dom=new JSDOM('<div id="root"></div>',{url:'http://127.0.0.1:5173/'}),savedFetch=globalThis.fetch,savedInterval=globalThis.setInterval,savedClear=globalThis.clearInterval;
 const globals={window:dom.window,document:dom.window.document,navigator:dom.window.navigator,IS_REACT_ACT_ENVIRONMENT:true},previous=new Map(Object.keys(globals).map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));for(const[k,value]of Object.entries(globals))Object.defineProperty(globalThis,k,{value,configurable:true,writable:true});
 let poll!:()=>Promise<void>,held=false,releaseOld!:(r:Response)=>void,releaseNew!:(r:Response)=>void,url='http://192.168.0.89:5173/?code=AAA#/join';
 globalThis.setInterval=((callback:any)=>{poll=callback;return 123;}) as any;globalThis.clearInterval=(()=>{}) as any;
 const response=(value:string)=>Response.json({joinUrl:value,qr:'data:image/png;base64,c3ludGhldGlj'});
 globalThis.fetch=async path=>String(path).includes('/B/')?new Promise(r=>releaseNew=r):held?new Promise(r=>releaseOld=r):response(url);
 const {createRoot}=await import('react-dom/client'),container=document.getElementById('root')!,root=createRoot(container);
 try{
  await act(async()=>root.render(h(JoinCard,{id:'A'})));assert.equal((container.querySelector('input') as HTMLInputElement).value,url);
  url='http://192.168.28.187:5173/?code=AAA#/join';await act(async()=>{await poll();});assert.equal((container.querySelector('input') as HTMLInputElement).value,url);
  held=true;let oldRead!:Promise<void>;await act(async()=>{oldRead=poll();});await act(async()=>root.render(h(JoinCard,{id:'B'})));assert.equal(container.querySelector('img'),null,'old QR is hidden while new activity loads');
  const next='http://192.168.28.187:5173/?code=BBB#/join';await act(async()=>releaseNew(response(next)));await act(async()=>{releaseOld(response(url));await oldRead;});assert.equal((container.querySelector('input') as HTMLInputElement).value,next);
 }finally{await act(async()=>root.unmount());globalThis.fetch=savedFetch;globalThis.setInterval=savedInterval;globalThis.clearInterval=savedClear;for(const[k,v]of previous){if(v)Object.defineProperty(globalThis,k,v);else Reflect.deleteProperty(globalThis,k);}dom.window.close();}
});

import {mkdtemp,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:net';
import {loadConfig} from '../src/config.js';
import {startDatabase} from '../tools/database.js';
import {migrate} from '../tools/migrate.js';
import {createPool} from '../src/server/database.js';
import {createApp} from '../src/server/app.js';
test('after address change all activity QR links use new origin and only that LAN Origin may join',async()=>{
 const socket=createServer();await new Promise<void>(r=>socket.listen(0,'127.0.0.1',r));const port=(socket.address() as any).port;await new Promise<void>(r=>socket.close(()=>r()));
 process.env.QF_DATA_DIR=await mkdtemp(join(tmpdir(),'qf-wifi-'));process.env.QF_DB_PORT=String(port);
 const config={...loadConfig(),lanAuto:true,lanHost:'192.168.0.89',joinBaseUrl:'http://192.168.0.89:5173/'},db=await startDatabase(config);await migrate(config);const app=await createApp(createPool(config),config);
 let addresses={en1:nic('192.168.0.89')};const manager=await startAdaptiveLan(config,{interfaces:()=>addresses,intervalMs:3600000,changed:()=>{},listen:async()=>({close:async()=>{}})});
 const origin='http://127.0.0.1:5173',call=(method:any,url:string,payload?:any,cookie?:string,source=origin)=>app.inject({method,url,headers:{origin:source,...(cookie?{cookie}:{})},...(payload!==undefined?{payload}:{})});
 try{
  const password=(await readFile(join(config.dataDir,'teacher-password.txt'),'utf8')).trim(),T=String((await call('POST','/api/teacher/session',{password})).headers['set-cookie']).split(';')[0];
  const ids=[];for(let i=0;i<2;i++)ids.push((await call('POST','/api/activities',{name:'合成換網路測試'+i,groupCount:2},T)).json().id);
  const oldCodes=[];for(const id of ids){const p=(await call('GET',`/api/activities/${id}/projection`)).json();assert.equal(new URL(p.joinUrl).hostname,'192.168.0.89');oldCodes.push(p.code);}
  addresses={en1:nic('192.168.28.187')};await manager!.refresh();
  for(const [i,id]of ids.entries()){const p=(await call('GET',`/api/activities/${id}/projection`)).json();assert.equal(new URL(p.joinUrl).hostname,'192.168.28.187');assert.equal(p.code,oldCodes[i]);assert.ok(p.qr);assert.equal(p.phase,'WAITING');}
  const info=(await call('GET',`/api/activities/${ids[1]}/join-info`,undefined,T)).json(),payload={code:info.code,groupName:info.groups[0].name,password:info.groups[0].password};
  assert.equal((await call('POST','/api/member/session',payload,undefined,'http://192.168.0.89:5173')).statusCode,403);
  const joined=await call('POST','/api/member/session',payload,undefined,'http://192.168.28.187:5173');assert.equal(joined.statusCode,200);assert.equal(joined.json().activityId,ids[1]);
 }finally{await manager!.close();await app.close();await db.stop();}
});
