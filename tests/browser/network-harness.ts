// Standalone test-only fault proxy. Never registered by the application or dev launcher.
import {createServer} from 'node:http';
import {mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {join,extname,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {loadConfig,projectRoot} from '../../src/config.js';
import {createPool} from '../../src/server/database.js';
import {createApp} from '../../src/server/app.js';
import {startDatabase} from '../../tools/database.js';
import {migrate} from '../../tools/migrate.js';
const directory=process.env.QF_NETWORK_DATA_DIR??await mkdtemp(join(tmpdir(),'qf-network-browser-'));
process.env.QF_DATA_DIR=directory;process.env.QF_DB_PORT=process.env.QF_TEST_DB_PORT??'55439';process.env.QF_WEB_PORT=process.env.QF_TEST_WEB_PORT??'5184';
const config=loadConfig();const database=await startDatabase(config);await migrate(config);const app=await createApp(createPool(config),config);
const control=join(directory,'mode.json');await writeFile(control,JSON.stringify({mode:'normal'}));
const server=createServer(async(req,res)=>{try{
 const mode=JSON.parse(await readFile(control,'utf8')).mode;
 if(req.url?.startsWith('/api/')){
  if(mode==='offline'){res.destroy();return;}
  const chunks:Buffer[]=[];for await(const c of req)chunks.push(Buffer.from(c));
  const submitting=req.method==='POST'&&req.url.endsWith('/submissions');
  if(submitting&&mode==='before'){await writeFile(control,JSON.stringify({mode:'normal'}));res.destroy();return;}
  const r=await app.inject({method:req.method as any,url:req.url,headers:req.headers as any,payload:chunks.length?Buffer.concat(chunks):undefined});
  if(submitting&&mode==='after'){await writeFile(control,JSON.stringify({mode:'normal'}));res.writeHead(r.statusCode,{'Content-Type':'application/json','Content-Length':r.rawPayload.length+100});res.write(r.rawPayload.subarray(0,1));setTimeout(()=>res.destroy(),15);return;}
  res.writeHead(r.statusCode,r.headers as any);res.end(r.rawPayload);return;
 }
 const url=new URL(req.url??'/',`http://127.0.0.1:${config.webPort}`);const root=resolve(projectRoot,'dist/web');const path=resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname));if(!path.startsWith(root+'/')){res.writeHead(404);res.end();return;}
 const bytes=await readFile(path);res.setHeader('Content-Type',extname(path)==='.js'?'text/javascript':extname(path)==='.css'?'text/css':'text/html');res.end(bytes);
}catch{res.writeHead(503);res.end();}});
await new Promise<void>(r=>server.listen(config.webPort,'127.0.0.1',r));await writeFile('/private/tmp/quizflow-network-session.json',JSON.stringify({directory,control,url:`http://127.0.0.1:${config.webPort}`}));console.log('Isolated browser network harness ready; session metadata: /private/tmp/quizflow-network-session.json');
const stop=async()=>{server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));await app.close();await database.stop();};for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{void stop();});
