import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:net';
import {randomUUID} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {performance} from 'node:perf_hooks';
import {loadConfig} from '../src/config.js';
import {startDatabase} from '../tools/database.js';
import {migrate} from '../tools/migrate.js';
import {createPool} from '../src/server/database.js';
import {createApp} from '../src/server/app.js';
import {digest,canonical} from '../src/server/security.js';

async function freePort(){const s=createServer();await new Promise<void>(r=>s.listen(0,'127.0.0.1',r));const p=(s.address() as any).port;await new Promise<void>(r=>s.close(()=>r()));return p;}
const cookie=(r:any)=>String(r.headers['set-cookie']).split(';')[0];
const tokenHash=(c:string)=>digest(c.slice(c.indexOf('=')+1));
let seed=20261107;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};

test('advanced real-PostgreSQL adversarial and load regressions',{timeout:240000},async t=>{
 process.env.QF_DATA_DIR=await mkdtemp(join(tmpdir(),'qf-advanced-'));
 process.env.QF_DB_PORT=String(await freePort());process.env.QF_API_PORT=String(await freePort());
 const config=loadConfig(),database=await startDatabase(config);await migrate(config);
 const admin=createPool(config,'quizflow',true),app=await createApp(createPool(config),config);
 const origin='http://127.0.0.1:5173';
 const call=(method:string,url:string,payload?:any,c?:string,headers:Record<string,string>={})=>app.inject({method:method as any,url,headers:{origin,...(c?{cookie:c}:{}),...headers},...(payload===undefined?{}:{payload})});
 const password=(await readFile(join(config.dataDir,'teacher-password.txt'),'utf8')).trim();
 const T=cookie(await call('POST','/api/teacher/session',{password}));
 const setup=async(groups=2,kind='single')=>{const r=await call('POST','/api/activities',{name:'Advanced synthetic activity',groupCount:groups},T);assert.equal(r.statusCode,200);const id=r.json().id;const imp=await call('POST',`/api/activities/${id}/example`,{kind},T);assert.equal(imp.statusCode,200);assert.equal((await call('POST',`/api/activities/${id}/mapping-confirm`,{},T)).statusCode,200);const info=(await call('GET',`/api/activities/${id}/join-info`,undefined,T)).json();return {id,plan:imp.json().plan,info};};
 const joinPayload=(s:any,i=0)=>({code:s.info.code,groupName:s.info.groups[i].name,password:s.info.groups[i].password});
 const member=async(s:any,i=0)=>{const r=await call('POST','/api/member/session',joinPayload(s,i));assert.equal(r.statusCode,200);return cookie(r);};
 const start=async(s:any)=>assert.equal((await call('POST',`/api/activities/${s.id}/start`,{},T)).statusCode,200);
 const end=(s:any)=>call('POST',`/api/activities/${s.id}/end`,{},T);
 const send=(s:any,c:string,q=0,value='synthetic',requestId=randomUUID(),headers:Record<string,string>={})=>call('POST',`/api/activities/${s.id}/questions/${s.plan.questions[q].id}/submissions`,{requestId,answers:Object.fromEntries(s.plan.questions[q].parts.map((p:any)=>[p.id,value]))},c,headers);
 const count=async(s:any)=>(await admin.query('SELECT count(*)::int n FROM submissions WHERE activity_id=$1',[s.id])).rows[0].n;
 const state=async(s:any)=>(await admin.query('SELECT phase,event_seq,end_seq,source_hash,mapping_hash,mapping_confirmed FROM activities WHERE id=$1',[s.id])).rows[0];
 async function hold(s:any){const c=await admin.connect();await c.query('BEGIN');await c.query('SELECT id FROM activities WHERE id=$1 FOR UPDATE',[s.id]);return c;}
 async function queued(n:number){for(let i=0;i<200;i++){const r=await admin.query("SELECT count(*)::int n FROM pg_stat_activity WHERE wait_event_type='Lock' AND query='SELECT * FROM activities WHERE id=$1 FOR UPDATE'");if(r.rows[0].n>=n)return;await delay(5);}throw Error('Expected independent PostgreSQL lock waiters did not reach barrier');}
 const snapshot=(s:any,c:string)=>call('GET',`/api/activities/${s.id}/snapshot?view=member`,undefined,c);
 try{
  await t.test('H01: 100 fresh-activity A1/A2 lock races, alternate queue order and safe retries',async()=>{
   for(let round=0;round<100;round++){
    const s=await setup(),a=await member(s),a2=await member(s);await start(s);const lock=await hold(s);
    const first=round%2?a2:a,second=round%2?a:a2;const req=randomUUID();let one:any,two:any;
    try{one=send(s,first,0,'first-'+round,req);await queued(1);await delay(Math.floor(random()*3));two=send(s,second,0,'second-'+round);await queued(2);}finally{await lock.query('COMMIT');lock.release();}
    const responses=await Promise.all([one,two]);assert.deepEqual(responses.map(r=>r.json().status),['accepted','already_submitted']);assert.equal(await count(s),1);
    const saved=(await admin.query('SELECT answers,rank,event_seq FROM submissions WHERE activity_id=$1',[s.id])).rows[0];assert.equal(saved.rank,1);assert.equal(Object.values(saved.answers)[0],'first-'+round);
    assert.equal((await send(s,first,0,'first-'+round,req)).json().status,'already_submitted');
    assert.equal((await send(s,first,0,'changed',req)).json().code,'REQUEST_REUSED');
    assert.equal((await send(s,second,0,'changed')).json().status,'already_submitted');assert.equal(await count(s),1);
    assert.deepEqual((await admin.query('SELECT answers,rank,event_seq FROM submissions WHERE activity_id=$1',[s.id])).rows[0],saved);
   }
   t.diagnostic('H01: 100/100 rounds; alternating A1/A2 first lock waiter; seed=20261107; each retained 1 submission, rank1 and immutable rawText.');
  });
  await t.test('H02: 50 fresh 20-group races, late 20th rank and independent q2, forged clocks ignored',async()=>{
   for(let round=0;round<50;round++){
    const s=await setup(20),members=[];for(let i=0;i<20;i++)members.push(await member(s,i));await start(s);
    const order=members.map((c,i)=>({c,i,jitter:random()})).sort((a,b)=>a.jitter-b.jitter),lock=await hold(s);let pending:any[]=[];
    try{pending=order.slice(0,19).map(({c,i})=>send(s,c,0,'group-'+i,randomUUID(),{'x-client-time':i%2?'2000-01-01T00:00:00Z':'2099-01-01T00:00:00Z'}));await queued(8);}finally{await lock.query('COMMIT');lock.release();}
    assert.ok((await Promise.all(pending)).every(r=>r.statusCode===200&&r.json().status==='accepted'));
    assert.equal((await send(s,order[19].c,0,'late')).json().status,'accepted');
    assert.ok((await Promise.all([send(s,members[0],1,'q2-A'),send(s,members[1],1,'q2-B')])).every(r=>r.statusCode===200));
    const rows=(await admin.query('SELECT question_id,rank,event_seq FROM submissions WHERE activity_id=$1 ORDER BY event_seq',[s.id])).rows;
    assert.deepEqual(rows.filter(r=>r.question_id===s.plan.questions[0].id).map(r=>r.rank),Array.from({length:20},(_,i)=>i+1));
    assert.deepEqual(rows.filter(r=>r.question_id===s.plan.questions[1].id).map(r=>r.rank),[1,2]);assert.equal(await count(s),22);
   }
   t.diagnostic('H02: 50/50 rounds × 20 groups; 1100 accepted rows; q1 ranks1..20, q2 ranks1..2; synthetic date headers never affected authority.');
  });
  await t.test('H18: join/end both lock orders after password validation; cookie only on committed join',async()=>{
   for(const first of ['join','end']){
    const s=await setup();await start(s);const before=(await admin.query('SELECT count(*)::int n FROM sessions WHERE activity_id=$1',[s.id])).rows[0].n;
    const lock=await hold(s);let a:any,b:any;
    const join=()=>call('POST','/api/member/session',joinPayload(s));
    try{a=first==='join'?join():end(s);await queued(1);b=first==='join'?end(s):join();await queued(2);}finally{await lock.query('COMMIT');lock.release();}
    const results=await Promise.all([a,b]);const joined=results[first==='join'?0:1];const after=(await admin.query('SELECT count(*)::int n FROM sessions WHERE activity_id=$1',[s.id])).rows[0].n;
    if(first==='join'){assert.equal(joined.statusCode,200);assert.equal(after,before+1);const c=cookie(joined);assert.equal((await snapshot(s,c)).json().phase,'ENDED');assert.equal((await send(s,c)).statusCode,409);}else{assert.equal(joined.statusCode,409);assert.equal(joined.headers['set-cookie'],undefined);assert.equal(after,before);}
    assert.equal((await state(s)).phase,'ENDED');
   }
  });
  await t.test('H04/H06: post-insert transaction failure rolls back answers, event and sequence before retry/end',async()=>{
   const s=await setup(2,'grouped'),a=await member(s);await start(s);const before=await state(s);
   await admin.query("CREATE FUNCTION qf_test_fail_event() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NEW.kind='accepted' THEN RAISE EXCEPTION 'synthetic test fault'; END IF; RETURN NEW; END $$");
   await admin.query('CREATE TRIGGER qf_test_event_fault BEFORE INSERT ON activity_events FOR EACH ROW EXECUTE FUNCTION qf_test_fail_event()');
   try{const rejected=await send(s,a);assert.equal(rejected.statusCode,503);assert.equal(rejected.json().code,'SERVICE_UNAVAILABLE');assert.equal(await count(s),0);assert.deepEqual(await state(s),before);}finally{await admin.query('DROP TRIGGER qf_test_event_fault ON activity_events');await admin.query('DROP FUNCTION qf_test_fail_event()');}
   assert.equal((await send(s,a,0,'recovered')).json().status,'accepted');assert.equal(await count(s),1);assert.equal((await end(s)).statusCode,200);const ended=await state(s);await end(s);assert.deepEqual(await state(s),ended);assert.equal((await call('POST',`/api/activities/${s.id}/start`,{},T)).statusCode,409);
   const r=(await admin.query('SELECT rank,event_seq,answers FROM submissions WHERE activity_id=$1',[s.id])).rows[0];assert.equal(r.rank,1);assert.equal(Number(r.event_seq),Number(before.event_seq)+1);assert.equal(Object.keys(r.answers).length,2);
  });
  await t.test('draft boundaries: all ECMAScript whitespace, Unicode 2000/2001 and preserved rawText',async()=>{
   const s=await setup(),a=await member(s);await start(s);
   const blanks=[9,10,11,12,13,32,160,5760,...Array.from({length:11},(_,i)=>8192+i),8232,8233,8239,8287,12288,65279].map(x=>String.fromCodePoint(x));
   for(const v of ['',...blanks,blanks.join(''),'😀'.repeat(2001),'e\u0301'.repeat(1000)+'x']){assert.equal((await send(s,a,0,v)).statusCode,422);assert.equal(await count(s),0);}
   const values=['😀'.repeat(2000),'e\u0301'.repeat(1000),'0',' \nA\t ','\u200b','中'.repeat(2000)];
   for(let i=0;i<values.length;i++){assert.equal((await send(s,a,i,values[i])).statusCode,200);const own=(await snapshot(s,a)).json().own;assert.equal(Object.values(own[s.plan.questions[i].id])[0],values[i]);}
  });
  await t.test('draft rate limits: rolling9/10/11, simulated59/60seconds, per-group isolation and spoof resistance',async()=>{
   const s=await setup();const wrong={...joinPayload(s),password:'wrong'};for(let i=1;i<=10;i++)assert.equal((await call('POST','/api/member/session',wrong)).statusCode,401);
   const blocked=await call('POST','/api/member/session',joinPayload(s));assert.equal(blocked.statusCode,429);assert.equal(blocked.headers['retry-after'],'60');
   const original=(await admin.query('SELECT key,until_at FROM login_blocks')).rows[0];
   assert.equal((await call('POST','/api/member/session',wrong,undefined,{'x-forwarded-for':'198.51.100.9'})).statusCode,429);
   assert.equal((await admin.query('SELECT until_at FROM login_blocks WHERE key=$1',[original.key])).rows[0].until_at.getTime(),original.until_at.getTime());
   await member(s,1); // One group's block must not lock another group.
   await admin.query("UPDATE login_blocks SET until_at=now()+interval '1 seconds' WHERE key=$1",[original.key]);assert.equal((await call('POST','/api/member/session',joinPayload(s))).statusCode,429);
   await admin.query("UPDATE login_failures SET occurred_at=now()-interval '61 seconds' WHERE key=$1",[original.key]);await admin.query("UPDATE login_blocks SET until_at=now()-interval '1 milliseconds' WHERE key=$1",[original.key]);
   assert.equal((await call('POST','/api/member/session',joinPayload(s))).statusCode,200);
   const failures=(await admin.query('SELECT count(*)::int n FROM login_failures WHERE key=$1',[original.key])).rows[0].n;assert.equal(failures,10);
   t.diagnostic('Time boundaries advanced using isolated DB timestamps; no wall-clock sleep or production clock changes. Values remain PROPOSED, not joint-approved.');
  });
  await t.test('draft session idle8h/absolute24h before/after, teacher and member, expiry cannot create submissions',async()=>{
   const s=await setup();await start(s);
   for(const role of ['member','teacher'])for(const mode of ['idle-before','idle-after','absolute-before','absolute-after']){
    const c=role==='member'?await member(s):cookie(await call('POST','/api/teacher/session',{password}));
    const issued=mode.startsWith('absolute')?(mode.endsWith('before')?'23 hours 59 minutes 59 seconds':'24 hours 1 seconds'):'1 hours';
    const idle=mode.startsWith('idle')?(mode.endsWith('before')?'7 hours 59 minutes 59 seconds':'8 hours 1 seconds'):'1 seconds';
    await admin.query('UPDATE sessions SET issued_at=now()-$2::interval,last_seen=now()-$3::interval WHERE token_hash=$1',[tokenHash(c),issued,idle]);
    const r=await call('GET',`/api/activities/${s.id}/snapshot${role==='member'?'?view=member':''}`,undefined,c);assert.equal(r.statusCode,mode.endsWith('before')?200:401);
    if(role==='member'&&mode.endsWith('after'))assert.equal((await send(s,c)).statusCode,401);
   }
   assert.equal(await count(s),0);
  });
  await t.test('H07: role/owner matrix and rejected requests leave activity, source and submissions unchanged',async()=>{
   const s=await setup(),other=await setup();const a=await member(s),b=await member(s,1),cross=await member(other);
   const otherApp=await createApp(createPool(config),{...config,teacherOwnerId:randomUUID()});let foreign='';try{foreign=cookie(await otherApp.inject({method:'POST',url:'/api/teacher/session',headers:{origin},payload:{password}}));}finally{await otherApp.close();}
   const routes:[string,string,any][]=[['POST','start',{}],['POST','end',{}],['PUT','mapping-draft',{questions:s.plan.questions}],['POST','mapping-confirm',{}],['GET','join-info',undefined],['GET','snapshot',undefined],['GET','results',undefined],['GET','export/workbook',undefined],['GET','export/csv',undefined],['POST','example',{kind:'single'}],['POST','source-url',{url:'https://example.invalid/not-google'}],['POST','source',{}]];
   for(const phase of ['WAITING','ACTIVE','ENDED']){
    if(phase==='ACTIVE')await start(s);if(phase==='ENDED')await end(s);const before=await state(s),n=await count(s);
    for(const c of [undefined,a,b,foreign])for(const [method,path,payload]of routes){const r=await call(method,`/api/activities/${s.id}/${path}`,payload,c);assert.equal(r.statusCode,c===foreign?403:401,`${phase} ${method} ${path} unauthorized role`);for(const secret of [password,config.encryptionKey,s.info.groups[0].password,s.info.groups[1].password])assert.ok(!r.body.includes(secret));}
    assert.deepEqual(await state(s),before);assert.equal(await count(s),n);
   }
   assert.equal((await snapshot(s,cross)).statusCode,403);
   assert.equal((await call('POST',`/api/activities/${other.id}/questions/${other.plan.questions[0].id}/submissions`,{requestId:randomUUID(),answers:{[other.plan.questions[0].parts[0].id]:'cross'}},a)).statusCode,403);
   assert.equal((await call('POST',`/api/activities/${s.id}/questions/${other.plan.questions[0].id}/submissions`,{requestId:randomUUID(),answers:{}},a)).statusCode,422);
   const target=`/api/activities/${other.id}/questions/${other.plan.questions[0].id}/submissions`;
   for(const key of ['groupId','rank','winner','role','acceptedAt','mappingVersion'])assert.equal((await call('POST',target,{requestId:randomUUID(),answers:{},[key]:'forged'},cross)).statusCode,422);
   const before=await state(other);for(const badOrigin of ['https://evil.example','null','http://127.0.0.1:9999'])assert.equal((await call('POST',`/api/activities/${other.id}/start`,{},T,{origin:badOrigin})).statusCode,403);assert.deepEqual(await state(other),before);
   assert.equal((await call('GET',`/api/activities/${s.id}/join-info`,undefined,T)).statusCode,200);
  });
  await t.test('H08: WAITING/ACTIVE no interference, no cache counters, concurrent end never yields ACTIVE results',async()=>{
   const s=await setup(),a=await member(s),a2=await member(s),b=await member(s,1);
   const waiting=await snapshot(s,a);assert.ok(!('results' in waiting.json()));assert.equal(waiting.headers.etag,undefined);assert.match(String(waiting.headers['cache-control']),/no-store/);
   await start(s);const before=await snapshot(s,a);await send(s,b,0,'B private');const after=await snapshot(s,a);assert.deepEqual(after.json(),before.json());assert.equal(after.headers.etag,before.headers.etag);
   await send(s,a2,1,'A shared');assert.equal(Object.values((await snapshot(s,a)).json().own[s.plan.questions[1].id])[0],'A shared');
   const reads=Array.from({length:100},()=>snapshot(s,a));const ended=end(s);for(const r of await Promise.all(reads)){const data=r.json();if(data.phase==='ACTIVE'){assert.ok(!('results'in data));assert.ok(!('event_seq'in data));assert.ok(!r.body.includes('B private'));}else assert.equal(data.phase,'ENDED');}
   await ended;assert.equal((await snapshot(s,a)).json().results.length,2);
  });
  await t.test('H13: mapping edit/start two ordered barriers invalidate old confirmation or freeze it',async()=>{
   for(const first of ['edit','start']){
    const s=await setup();const lock=await hold(s);let a:any,b:any;
    const edit=()=>call('PUT',`/api/activities/${s.id}/mapping-draft`,{questions:s.plan.questions},T);
    const go=()=>call('POST',`/api/activities/${s.id}/start`,{},T);
    try{a=first==='edit'?edit():go();await queued(1);b=first==='edit'?go():edit();await queued(2);}finally{await lock.query('COMMIT');lock.release();}
    const r=await Promise.all([a,b]);assert.equal(r[0].statusCode,200);assert.equal(r[1].statusCode,first==='edit'?422:409);const st=await state(s);assert.equal(st.phase,first==='edit'?'WAITING':'ACTIVE');assert.equal(st.mapping_confirmed,first!=='edit');
   }
  });
  await t.test('H05 transport: discard committed response, pre-commit disconnect, safe recovery in ACTIVE and ENDED',async()=>{
   const {createServer:createHttpServer}=await import('node:http');let mode='normal';
   const proxy=createHttpServer(async(req,res)=>{try{const chunks:Buffer[]=[];for await(const c of req)chunks.push(Buffer.from(c));const submit=req.method==='POST'&&req.url?.endsWith('/submissions');if(submit&&mode==='before'){mode='normal';res.destroy();return;}
    const r=await app.inject({method:req.method as any,url:req.url!,headers:req.headers as any,payload:chunks.length?Buffer.concat(chunks):undefined});if(submit&&mode==='after'){mode='normal';res.destroy();return;}res.writeHead(r.statusCode,r.headers as any);res.end(r.rawPayload);
   }catch{res.destroy();}});
   await new Promise<void>(r=>proxy.listen(0,'127.0.0.1',r));const base=`http://127.0.0.1:${(proxy.address() as any).port}`;
   try{for(const phase of ['ACTIVE','ENDED']){
    const s=await setup(),a=await member(s);await start(s);const requestId=randomUUID(),q=s.plan.questions[0];const payload={requestId,answers:{[q.parts[0].id]:'committed-but-unseen'}};
    mode='after';await assert.rejects(fetch(`${base}/api/activities/${s.id}/questions/${q.id}/submissions`,{method:'POST',headers:{origin,cookie:a,'content-type':'application/json'},body:JSON.stringify(payload)}));
    assert.equal(await count(s),1);if(phase==='ENDED')await end(s);const recovered=(await snapshot(s,a)).json();assert.equal(recovered.phase,phase);const retry=await call('POST',`/api/activities/${s.id}/questions/${q.id}/submissions`,payload,a);assert.equal(retry.json().status,'already_submitted');assert.equal(await count(s),1);
   }
   const s=await setup(),a=await member(s);await start(s);mode='before';await assert.rejects(fetch(`${base}/api/activities/${s.id}/questions/${s.plan.questions[0].id}/submissions`,{method:'POST',headers:{origin,cookie:a,'content-type':'application/json'},body:JSON.stringify({requestId:randomUUID(),answers:{[s.plan.questions[0].parts[0].id]:'not-committed'}})}));assert.equal(await count(s),0);assert.deepEqual((await snapshot(s,a)).json().own,{});assert.equal((await send(s,a,0,'manual retry')).json().status,'accepted');
   }finally{proxy.closeAllConnections();await new Promise<void>(r=>proxy.close(()=>r()));}
  });
  await t.test('load observation: teacher + 20 groups x 2 API contexts, 100 changes and 300 scoped observations',async()=>{
   await app.listen({host:'127.0.0.1',port:config.apiPort});const base=`http://127.0.0.1:${config.apiPort}`;
   const s=await setup(20);const contexts:{cookie:string;group:string;teacher:boolean}[]=[{cookie:T,group:'',teacher:true}];
   for(let i=0;i<20;i++)for(let j=0;j<2;j++)contexts.push({cookie:await member(s,i),group:s.info.groups[i].id,teacher:false});await start(s);
   const seen=new Map<string,number>(),acks=new Map<string,number>();let stopping=false;
   const loops=contexts.map(async(c,index)=>{while(!stopping){const started=performance.now();const r=await fetch(`${base}/api/activities/${s.id}/snapshot${c.teacher?'':'?view=member'}`,{headers:{cookie:c.cookie}});assert.equal(r.status,200);const data:any=await r.json(),now=performance.now();const keys=c.teacher?data.results.map((v:any)=>v.group_id+':'+v.question_id):Object.keys(data.own).map(q=>c.group+':'+q);for(const key of keys)if(!seen.has(index+'|'+key))seen.set(index+'|'+key,now);await delay(Math.max(0,750-(performance.now()-started)));}});
   try{for(let q=0;q<5;q++)for(let i=0;i<20;i++){const r=await send(s,contexts[1+i*2].cookie,q,'load-'+q+'-'+i);assert.equal(r.json().status,'accepted');acks.set(s.info.groups[i].id+':'+s.plan.questions[q].id,performance.now());}
    const deadline=performance.now()+10000;while(seen.size<300&&performance.now()<deadline)await delay(20);assert.equal(seen.size,300);const samples=[...seen].map(([k,v])=>Math.max(0,v-acks.get(k.slice(k.indexOf('|')+1))!)).sort((a,b)=>a-b);assert.ok(samples.every(Number.isFinite));const p95=samples[Math.ceil(samples.length*.95)-1];t.diagnostic(`41 real HTTP polling contexts / 100 writes / 300 scoped observations: ack-to-snapshot p95=${p95.toFixed(1)}ms, max=${samples.at(-1)!.toFixed(1)}ms. API proxy measurement, not 40 browser windows or exact commit-to-render SLO.`);
   }finally{stopping=true;await Promise.all(loops);}
  });

 }finally{await app.close();await admin.end();await database.stop();}
});
