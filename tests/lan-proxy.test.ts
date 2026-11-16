import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer, request} from 'node:http';
import {connect, type Socket} from 'node:net';
import {once} from 'node:events';
import {startLanProxy} from '../src/server/lan-proxy.js';
import type {Config} from '../src/config.js';

// Two loopback families exercise the actual proxy without enabling a LAN listener.
test('B03 proxy transport on loopback only', {timeout:15000}, async t=>{
 const upstream=createServer(async(req,res)=>{
  if(req.url==='/broken'){res.writeHead(200,{'Content-Length':'100'});res.write('partial');setTimeout(()=>res.destroy(),10);return;}
  let body='';for await(const chunk of req)body+=chunk;
  res.writeHead(201,{'Content-Type':'application/json','Set-Cookie':'synthetic=value; HttpOnly; SameSite=Strict'});
  res.end(JSON.stringify({method:req.method,path:req.url,host:req.headers.host,origin:req.headers.origin,cookie:req.headers.cookie,body}));
 });
 upstream.on('upgrade',(req,socket,head)=>{
  socket.write('HTTP/1.1 101 Switching Protocols\r\nConnection: Upgrade\r\nUpgrade: synthetic\r\n\r\n');
  if(head.length)socket.write(head);socket.on('data',chunk=>socket.write(chunk));socket.on('end',()=>socket.end());
 });
 await new Promise<void>(resolve=>upstream.listen(0,'127.0.0.1',resolve));
 const port=(upstream.address() as {port:number}).port;
 const config={webPort:port,lanHost:'::1',joinBaseUrl:`http://[::1]:${port}/`} as Config;
 let proxy:Awaited<ReturnType<typeof startLanProxy>>;
 let socket:Socket|undefined;
 const call=()=>new Promise<{status:number,headers:any,body:string}>((resolve,reject)=>{
  const req=request({hostname:'::1',port,path:'/api/synthetic?round=2',method:'POST',headers:{Origin:`http://[::1]:${port}`,Cookie:'qf_member=synthetic','Content-Type':'text/plain'}},res=>{let body='';res.setEncoding('utf8');res.on('data',chunk=>body+=chunk);res.on('end',()=>resolve({status:res.statusCode!,headers:res.headers,body}));});
  req.on('error',reject);req.end('合成答案\n001');
 });
 try{
  await t.test('disabled by default',async()=>assert.equal(await startLanProxy({webPort:port} as Config),undefined));
  proxy=await startLanProxy(config);
  await t.test('forwards method, path, body, exact Origin and cookies; rewrites only upstream Host',async()=>{
   const r=await call();assert.equal(r.status,201);assert.deepEqual(r.headers['set-cookie'],['synthetic=value; HttpOnly; SameSite=Strict']);
   assert.deepEqual(JSON.parse(r.body),{method:'POST',path:'/api/synthetic?round=2',host:`127.0.0.1:${port}`,origin:`http://[::1]:${port}`,cookie:'qf_member=synthetic',body:'合成答案\n001'});
   assert.equal((await fetch(`http://127.0.0.1:${port}/`)).status,201);
  });
  await t.test('truncated upstream response closes the client stream rather than hanging',async()=>{
   await new Promise<void>((resolve,reject)=>{
    const req=request({hostname:'::1',port,path:'/broken'},res=>{res.resume();res.on('aborted',resolve);res.on('error',()=>{});res.on('end',()=>reject(new Error('truncated response reported complete')));});
    req.setTimeout(1000,()=>{req.destroy();reject(new Error('proxy left truncated response open'));});req.on('error',reject);req.end();
   });
   assert.equal((await call()).status,201);
  });
  await t.test('upgrades and relays both directions, including bytes sent with upgrade headers',async()=>{
   socket=connect({host:'::1',port});await once(socket,'connect');
   let received='';const response=new Promise<void>((resolve,reject)=>{socket!.on('data',data=>{received+=data.toString();if(received.includes('first-frame')&&received.includes('second-frame'))resolve();});socket!.on('error',reject);});
   socket.write('GET /synthetic-ws HTTP/1.1\r\nHost: synthetic\r\nConnection: Upgrade\r\nUpgrade: synthetic\r\n\r\nfirst-frame');
   socket.write('second-frame');await response;assert.match(received,/101 Switching Protocols/);
  });
  await t.test('close terminates open upgraded connections and releases listener',async()=>{
   const closed=once(socket!,'close');await proxy!.close();proxy=undefined;await closed;
   proxy=await startLanProxy(config);
  });
  await t.test('upstream unavailable returns explicit 503 and recovers after restart',async()=>{
   await new Promise<void>((resolve,reject)=>upstream.close(e=>e?reject(e):resolve()));
   const r=await call();assert.equal(r.status,503);assert.match(r.body,/暫時無法連線/);
   await new Promise<void>(resolve=>upstream.listen(port,'127.0.0.1',resolve));assert.equal((await call()).status,201);
  });
 }finally{socket?.destroy();await proxy?.close();upstream.closeAllConnections();await new Promise<void>(resolve=>upstream.close(()=>resolve()));}
});
