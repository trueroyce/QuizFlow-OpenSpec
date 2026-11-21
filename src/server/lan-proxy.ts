import {createServer,request} from 'node:http';
import {createConnection,type Socket} from 'node:net';
import type {Config} from '../config.js';
// Opt-in second listener: loopback remains available for existing links and OAuth.
export async function startLanProxy(config:Config){
 if(!config.lanHost||!config.joinBaseUrl)return undefined;
 const sockets=new Set<Socket>();
 const server=createServer((incoming,outgoing)=>{
  const upstream=request({hostname:'127.0.0.1',port:config.webPort,path:incoming.url,method:incoming.method,headers:{...incoming.headers,host:`127.0.0.1:${config.webPort}`}},response=>{response.on('aborted',()=>outgoing.destroy());response.on('error',()=>outgoing.destroy());outgoing.writeHead(response.statusCode??502,response.headers);response.pipe(outgoing);});
  upstream.on('error',()=>{if(!outgoing.headersSent)outgoing.writeHead(503,{'Content-Type':'text/plain; charset=utf-8'});outgoing.end('本機服務暫時無法連線');});incoming.on('error',()=>upstream.destroy());outgoing.once('close',()=>upstream.destroy());incoming.pipe(upstream);
 });
 server.on('connection',socket=>{sockets.add(socket);socket.once('close',()=>sockets.delete(socket));});
 server.on('upgrade',(req,socket,head)=>{
  const target=createConnection({host:'127.0.0.1',port:config.webPort},()=>{
   const headers={...req.headers,host:`127.0.0.1:${config.webPort}`};target.write(`${req.method} ${req.url} HTTP/1.1\r\n`+Object.entries(headers).filter(([,v])=>v!==undefined).map(([k,v])=>`${k}: ${Array.isArray(v)?v.join(', '):v}`).join('\r\n')+'\r\n\r\n');if(head.length)target.write(head);socket.pipe(target).pipe(socket);
  });target.on('error',()=>socket.destroy());target.once('close',()=>socket.destroy());socket.on('error',()=>target.destroy());socket.once('close',()=>target.destroy());
 });
 await new Promise<void>((resolve,reject)=>{server.once('error',reject);server.listen(config.webPort,config.lanHost,()=>{server.off('error',reject);resolve();});});
 return {close:async()=>{for(const socket of sockets)socket.destroy();await new Promise<void>((resolve,reject)=>server.close(e=>e?reject(e):resolve()));}};
}
