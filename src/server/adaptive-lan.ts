import {networkInterfaces,type NetworkInterfaceInfo} from 'node:os';
import type {Config} from '../config.js';
import {startLanProxy} from './lan-proxy.js';
type Interfaces=Record<string,NetworkInterfaceInfo[]|undefined>;
type Address={name:string;address:string};
export function privateIPv4(ip:string){const n=ip.split('.').map(Number);return n.length===4&&n.every(x=>Number.isInteger(x)&&x>=0&&x<=255)&&/^\d+\.\d+\.\d+\.\d+$/.test(ip)&&(n[0]===10||n[0]===192&&n[1]===168||n[0]===172&&n[1]>=16&&n[1]<=31);}
export function lanCandidates(interfaces:Interfaces):Address[]{
 return Object.entries(interfaces).filter(([name])=>! /^(lo\d*|utun|tun|tap|bridge|docker|veth|vmnet|awdl|llw|ap\d|anpi|nan)/i.test(name)).flatMap(([name,values])=>(values??[]).filter(v=>!v.internal&&v.family==='IPv4'&&privateIPv4(v.address)).map(v=>({name,address:v.address})));
}
export function selectLanAddress(interfaces:Interfaces,preferred?:string){const candidates=lanCandidates(interfaces),preferredMatches=candidates.filter(x=>x.name===preferred);return preferredMatches.length===1?preferredMatches[0]:candidates.length===1?candidates[0]:undefined;}
type Listener={close:()=>Promise<void>};
export async function startAdaptiveLan(config:Config,options:{interfaces?:()=>Interfaces;listen?:(c:Config)=>Promise<Listener|undefined>;intervalMs?:number;changed?:(url:string|undefined)=>void}={}){
 if(!config.lanAuto){const fixed=await startLanProxy(config);return fixed?{...fixed,refresh:async()=>{}}:undefined;}
 const read=options.interfaces??networkInterfaces,listen=options.listen??startLanProxy,changed=options.changed??(url=>console.log(url?`手機加入網址已更新：${url}`:'手機連線暫停：尚無唯一可用的區網位址，教師本機仍可使用。'));
 let preferred=lanCandidates(read()).find(x=>x.address===config.lanHost)?.name;
 let listener:Listener|undefined,bound:string|undefined,stopped=false;
 let pending:Promise<void>=Promise.resolve();
 // Publish a QR only after the new private listener has successfully opened.
 const refresh=()=>pending=pending.then(async()=>{
  if(stopped)return;
  const target=selectLanAddress(read(),preferred);
  if(target?.address===bound&&listener)return;
  const previouslyPublished=config.joinBaseUrl;
  config.joinBaseUrl=undefined;config.lanHost=undefined;bound=undefined;
  const old=listener;listener=undefined;await old?.close();
  if(stopped)return;
  if(!target){if(previouslyPublished)changed(undefined);return;}
  const url=`http://${target.address}:${config.webPort}/`;
  try{
   const opened=await listen({...config,lanHost:target.address,joinBaseUrl:url});
   if(stopped){await opened?.close();return;}
   if(!opened)return;
   listener=opened;bound=target.address;preferred=target.name;config.lanHost=target.address;config.joinBaseUrl=url;changed(url);
  }catch{changed(undefined);}
 }).catch(()=>{config.lanHost=undefined;config.joinBaseUrl=undefined;changed(undefined);});
 await refresh();
 const timer=setInterval(()=>void refresh(),options.intervalMs??2000);timer.unref();
 return {refresh,close:async()=>{stopped=true;clearInterval(timer);await pending;await listener?.close();listener=undefined;config.lanHost=undefined;config.joinBaseUrl=undefined;}};
}
