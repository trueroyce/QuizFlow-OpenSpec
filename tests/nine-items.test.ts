import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';import {join} from 'node:path';import {createServer} from 'node:net';import {randomUUID} from 'node:crypto';
import ExcelJS from 'exceljs';
import {Readable} from 'node:stream';
import {setTimeout as delay} from 'node:timers/promises';
import {loadConfig} from '../src/config.js';import {startDatabase} from '../tools/database.js';import {migrate} from '../tools/migrate.js';import {createPool} from '../src/server/database.js';import {createApp} from '../src/server/app.js';import {digest,canonical,encrypt,hashPassword} from '../src/server/security.js';import {archive,parseWorkbook} from '../src/server/workbook.js';import {calculateOutcome} from '../src/server/outcomes.js';
async function freePort(){const s=createServer();await new Promise<void>(r=>s.listen(0,'127.0.0.1',r));const p=(s.address() as any).port;await new Promise<void>(r=>s.close(()=>r()));return p;}
const cookie=(r:any)=>String(r.headers['set-cookie']).split(';')[0];
const fixture=(kind:string)=>readFile(new URL(`./fixtures/${kind}.xlsx`,import.meta.url));
test('B01 dynamic source text is paired to subparts, shifted and missing-text fixtures',async()=>{
 const single=await parseWorkbook(await fixture('official-single')),grouped=await parseWorkbook(await fixture('official-grouped'));
 assert.equal(single.questions.length,6);assert.ok(single.questions[0].parts[0].prompt?.includes('大腦'));
 assert.equal(grouped.questions.length,4);assert.equal(grouped.questions[0].parts.length,2);assert.ok(grouped.questions[0].parts[0].prompt?.includes('大腦'));assert.ok(grouped.questions[0].parts[1].prompt?.includes('Windows'));assert.notEqual(grouped.questions[0].parts[0].prompt,grouped.questions[0].parts[1].prompt);
 const shifted=await parseWorkbook(await fixture('shifted'));assert.deepEqual(shifted.questions.map(q=>q.parts.map(p=>p.prompt)),grouped.questions.map(q=>q.parts.map(p=>p.prompt)));assert.deepEqual(shifted.questions.flatMap(q=>q.parts.map(p=>p.target)),['J8','J9','J11','J12','I14','I16']);
 const safe=new ExcelJS.Workbook(),safeSheet=safe.addWorksheet('不洩漏解答');safeSheet.getCell('B4').value='題號';safeSheet.getCell('C4').value='題目';safeSheet.getCell('D4').value='標準答案';safeSheet.getCell('E4').value='作答';safeSheet.getCell('B5').value=1;safeSheet.getCell('C5').value='可顯示的題文';safeSheet.getCell('D5').value='SECRET_STANDARD_ANSWER';safeSheet.getCell('E5').value='___';const safePlan=await parseWorkbook(Buffer.from(await safe.xlsx.writeBuffer()));assert.equal(safePlan.questions[0].parts[0].prompt,'可顯示的題文');assert.ok(!JSON.stringify(safePlan.questions).includes('SECRET_STANDARD_ANSWER'));
 const missing=await parseWorkbook(await fixture('missing-text'));assert.equal(missing.questions.length,6);assert.ok(missing.questions.every(q=>q.parts.every(p=>!p.prompt)));
});
test('B06/B07 zero submissions and partial judging never invent accuracy or winners',()=>{
 const q={id:'q',label:'1',enabled:true,parts:[{id:'p',label:'1',sheet:'S',target:'A1'}]},plan={questions:[q],sheets:[],warnings:[]};
 const rows=Array.from({length:5},(_,i)=>({id:'s'+i,question_id:'q',group_id:'g'+i,group_name:'組'+i,answers:{p:'x'},rank:i+1}));
 const x=calculateOutcome(plan,rows,[{submission_id:'s0',part_id:'p',correct:true},{submission_id:'s1',part_id:'p',correct:false}],'correctness',5);assert.equal(x.reviews[0].parts[0].correct,1);assert.equal(x.reviews[0].parts[0].incorrect,1);assert.equal(x.reviews[0].parts[0].unjudged,3);assert.equal(x.reviews[0].parts[0].accuracy,undefined);
 const zero=calculateOutcome(plan,[],[],'correctness',5);assert.equal(zero.summary.noSubmissionQuestions,1);assert.equal(zero.summary.noWinnerParts,0);assert.equal(zero.reviews[0].parts[0].accuracy,undefined);
 const pending=calculateOutcome(plan,rows,[{submission_id:'s1',part_id:'p',correct:true}],'correctness',5);assert.equal(pending.summary.pendingParts,1);assert.equal(pending.winners.length,0);assert.equal(pending.summary.noWinnerParts,0);
});
test('nine-item integration: classroom rounds, judgement publication, CSV, export and projection',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'quizflow-nine-'));const config={...loadConfig(),dataDir:dir,dbPort:await freePort()};
 let database=await startDatabase(config);await migrate(config);const admin=createPool(config,'quizflow',true);let app=await createApp(createPool(config),config);
 const password=(await readFile(join(loadConfig().dataDir,'teacher-password.txt'),'utf8')).trim();
 const call=(method:any,url:string,payload?:any,c?:string)=>app.inject({method,url,headers:{origin:`http://127.0.0.1:${config.webPort}`,...(c?{cookie:c}:{})},payload});
 const logged=await call('POST','/api/teacher/session',{password});assert.equal(logged.statusCode,200);const T=cookie(logged);
 const create=async(count=5)=>{const r=await call('POST','/api/activities',{name:'合成九項測試',groupCount:count},T);assert.equal(r.statusCode,200,r.body);const id=r.json().id;const imported=await call('POST',`/api/activities/${id}/example`,{kind:'grouped'},T);assert.equal(imported.statusCode,200,imported.body);const plan=imported.json().plan;const info=(await call('GET',`/api/activities/${id}/join-info`,undefined,T)).json();return {id,plan,info};};
 const joinMember=async(info:any,index:number)=>{const g=info.groups[index],r=await call('POST','/api/member/session',{code:info.code,groupName:g.name,password:g.password});assert.equal(r.statusCode,200,r.body);return cookie(r);};
 const snap=async(id:string,c=T,member=false)=>{const r=await call('GET',`/api/activities/${id}/snapshot${member?'?view=member':''}`,undefined,c);assert.equal(r.statusCode,200,r.body);return r.json();};
 const submit=async(root:string,round:string,q:any,c:string,values:string[])=>call('POST',`/api/activities/${root}/questions/${q.id}/submissions`,{roundId:round,requestId:randomUUID(),answers:Object.fromEntries(q.parts.map((p:any,i:number)=>[p.id,values[i]??'有效答案']))},c);
 let first:any,second:any,members:string[]=[],A2:string,firstBytes:Buffer,firstCsv:string;
 try{
 await t.test('B01 off/on DTO and B09 persisted mapping/settings, student cannot change settings',async()=>{
  first=await create();members=await Promise.all(first.info.groups.map((_:any,i:number)=>joinMember(first.info,i)));A2=await joinMember(first.info,0);
  assert.equal((await snap(first.id)).showText,true);await call('PUT',`/api/activities/${first.id}/settings`,{mode:'speed',showText:false},T);let member=await snap(first.id,members[0],true);assert.ok(!JSON.stringify(member).includes('大腦'));assert.equal(member.questions[0].parts[0].prompt,undefined);
  assert.equal((await call('PUT',`/api/activities/${first.id}/settings`,{mode:'speed',showText:true},members[0])).statusCode,401);
  assert.equal((await call('PUT',`/api/activities/${first.id}/settings`,{mode:'speed',showText:true},T)).statusCode,200);
  const changed=structuredClone(first.plan.questions);[changed[0].parts[0].target,changed[0].parts[1].target]=[changed[0].parts[1].target,changed[0].parts[0].target];const draft=await call('PUT',`/api/activities/${first.id}/mapping-draft`,{questions:changed},T);assert.equal(draft.statusCode,200,draft.body);
  const saved=await snap(first.id);assert.equal(saved.showText,true);assert.deepEqual(saved.plan.questions,changed);assert.equal((await call('PUT',`/api/activities/${first.id}/mapping-draft`,{questions:first.plan.questions},T)).statusCode,200);member=await snap(first.id,members[0],true);assert.equal(member.questions[0].parts[1].prompt,first.plan.questions[0].parts[1].prompt);assert.equal(member.plan,undefined);assert.equal(member.questions[0].parts[0].target,undefined);
  assert.equal((await call('POST',`/api/activities/${first.id}/mapping-confirm`,{},T)).statusCode,200);
 });
 await t.test('B02 speed retains atomic first answer and separate all-valid CSV',async()=>{
  assert.equal((await call('POST',`/api/activities/${first.id}/start`,{},T)).statusCode,200);
  const q=first.plan.questions[0];assert.equal((await call('PUT',`/api/activities/${first.id}/settings`,{mode:'correctness',showText:false},T)).statusCode,409);
  const bad=await call('POST',`/api/activities/${first.id}/questions/${q.id}/submissions`,{roundId:first.id,requestId:randomUUID(),answers:{[q.parts[0].id]:'不完整'}},members[0]);assert.equal(bad.statusCode,422);
  assert.equal((await submit(first.id,first.id,q,members[0],['=1+1','001\n中文'])).statusCode,200);assert.equal((await submit(first.id,first.id,q,A2!,['覆寫','禁止'])).json().status,'already_submitted');assert.equal((await submit(first.id,first.id,q,members[1],['晚到,含逗號','"引號"'])).statusCode,200);
  await call('POST',`/api/activities/${first.id}/end`,{},T);const m=await snap(first.id,members[0],true);assert.equal(m.published,true);assert.equal(m.results.length,2);assert.equal(m.outcome.scores[first.info.groups[0].id],1);
  const file=await call('GET',`/api/activities/${first.id}/export/workbook`,undefined,T);assert.equal(file.statusCode,200,file.body);firstBytes=file.rawPayload;const w=new ExcelJS.Workbook();await w.xlsx.load(file.rawPayload as any);assert.equal(w.worksheets[0].getCell('H5').value,'=1+1');assert.equal(w.worksheets[0].getCell('H6').value,'001\n中文');
  const csv=await call('GET',`/api/activities/${first.id}/export/csv`,undefined,T);assert.equal(csv.statusCode,200);firstCsv=csv.body;assert.ok(firstCsv.includes('晚到,含逗號'));assert.ok(firstCsv.includes("'=1+1"));assert.ok(firstCsv.includes('不適用'));
 });
 await t.test('B08 pending next round preserves classroom credentials, member view and historical exports',async()=>{
  const next=await call('POST',`/api/activities/${first.id}/next-round`,{},T);assert.equal(next.statusCode,200,next.body);const id=next.json().id;assert.equal((await call('POST',`/api/activities/${first.id}/next-round`,{},T)).json().id,id);
  const imported=await call('POST',`/api/activities/${id}/example`,{kind:'grouped'},T);assert.equal(imported.statusCode,200,imported.body);second={id,plan:imported.json().plan};
  assert.equal((await snap(id)).mode,'speed');const old=await snap(first.id,members[0],true);assert.equal(old.roundId,first.id);assert.equal(old.published,true);
  const info=(await call('GET',`/api/activities/${id}/join-info`,undefined,T)).json();assert.deepEqual(info,first.info);
  assert.equal((await call('PUT',`/api/activities/${id}/settings`,{mode:'correctness',showText:false},T)).statusCode,200);await call('POST',`/api/activities/${id}/mapping-confirm`,{},T);
  assert.equal((await snap(first.id)).mode,'speed');assert.equal((await call('GET',`/api/activities/${first.id}/export/csv`,undefined,T)).body,firstCsv!);
  const oldProjection=(await call('GET',`/api/activities/${first.id}/projection`)).json();assert.equal(oldProjection.roundId,first.id);
  assert.equal((await call('POST',`/api/activities/${id}/start`,{},T)).statusCode,200);const current=await snap(first.id,members[0],true);assert.equal(current.roundId,id);assert.equal(current.mode,'correctness');assert.deepEqual(current.own,{});
  const stale=await submit(first.id,first.id,second.plan.questions[0],members[0],['舊頁','舊頁']);assert.equal(stale.statusCode,409);assert.equal(stale.json().code,'ROUND_STALE');const missing=await call('POST',`/api/activities/${first.id}/questions/${second.plan.questions[0].id}/submissions`,{requestId:randomUUID(),answers:{}},members[0]);assert.equal(missing.statusCode,409);
 });
 await t.test('B05 before publication all member/results/projection/download routes stay private',async()=>{
  const [q1,q2,q3]=second.plan.questions;
  for(let i=0;i<5;i++)assert.equal((await submit(first.id,second.id,q1,members[i],[i===0?'=1+1':'後順位',i===1?'B 勝出\n001':'其他答案'])).statusCode,200);
  for(let i=0;i<2;i++){assert.equal((await submit(first.id,second.id,q2,members[i],['全錯',i===0?'A另一小題勝出':'晚到'])).statusCode,200);assert.equal((await submit(first.id,second.id,q3,members[i],['全錯單題'])).statusCode,200);}
  await call('POST',`/api/activities/${second.id}/end`,{},T);const m=await snap(first.id,members[0],true);assert.equal(m.published,false);assert.equal(m.results,undefined);assert.equal(m.outcome,undefined);assert.ok(m.own);
  assert.equal((await call('GET',`/api/activities/${first.id}/results?view=member`,undefined,members[0])).statusCode,403);
  for(const path of ['export/workbook','export/csv'])assert.equal((await call('GET',`/api/activities/${second.id}/${path}`,undefined,T)).statusCode,409);
  const projection=(await call('GET',`/api/activities/${first.id}/projection`)).json();for(const field of ['results','outcome','groups','plan','password','owner_id'])assert.equal(projection[field],undefined);assert.equal((await call('GET',`/api/activities/${first.id}/projection?results=true`)).statusCode,409);
  assert.equal((await call('POST',`/api/activities/${second.id}/publish`,{},members[0])).statusCode,401);
 });
 await t.test('B05 B06 B07 part-specific winners, blocked earlier unjudged, all-wrong and partial accuracy',async()=>{
  let state=await snap(second.id);const [q1,q2,q3]=second.plan.questions;const row=(q:any,rank:number)=>state.results.find((r:any)=>r.question_id===q.id&&r.rank===rank);
  const judge=async(q:any,rank:number,part:number,correct:boolean)=>{const r=await call('PUT',`/api/activities/${second.id}/judgement`,{submissionId:row(q,rank).id,partId:q.parts[part].id,correct},T);assert.equal(r.statusCode,200,r.body);};
  await judge(q1,2,1,true);assert.equal((await call('POST',`/api/activities/${second.id}/publish`,{},T)).statusCode,409);
  await judge(q1,1,0,true);await judge(q1,1,1,false);
  for(let i=2;i<=5;i++)await judge(q1,i,0,i===2);
  await judge(q2,1,0,false);await judge(q2,2,0,false);await judge(q2,1,1,true);await judge(q3,1,0,false);await judge(q3,2,0,false);
  state=await snap(second.id);const o=state.outcome;assert.equal(o.summary.fillCells,3);assert.equal(o.summary.noSubmissionQuestions,1);assert.equal(o.summary.noWinnerQuestions,1);assert.equal(o.summary.noWinnerParts,2);assert.equal(o.summary.pendingParts,0);assert.equal(o.summary.validSubmissions,9);
  const review=o.reviews.find((q:any)=>q.questionId===q1.id);assert.equal(review.parts[0].accuracy,0.4);assert.equal(review.parts[1].accuracy,undefined);assert.deepEqual([review.parts[1].correct,review.parts[1].incorrect,review.parts[1].unjudged],[1,1,3]);
  assert.equal((await call('POST',`/api/activities/${second.id}/publish`,{},T)).statusCode,200);assert.equal((await call('POST',`/api/activities/${second.id}/publish`,{},T)).statusCode,200);
  const m=await snap(first.id,members[0],true);assert.equal(m.published,true);assert.equal(m.outcome.scores[first.info.groups[0].id],2);assert.equal(m.outcome.scores[first.info.groups[1].id],1);assert.deepEqual(m.results.filter((r:any)=>r.question_id===q1.id).map((r:any)=>r.rank),[1,2,3,4,5]);
  const locked=await call('PUT',`/api/activities/${second.id}/judgement`,{submissionId:row(q1,1).id,partId:q1.parts[0].id,correct:false},T);assert.equal(locked.statusCode,409);
  const db=createPool(config);try{await assert.rejects(db.query('UPDATE judgements SET correct=false WHERE submission_id=$1',[row(q1,1).id]));}finally{await db.end();}
 });
 await t.test('B02 B06 actual per-part Excel values, CSV judgement/unjudged and history retention',async()=>{
  const file=await call('GET',`/api/activities/${second.id}/export/workbook`,undefined,T);assert.equal(file.statusCode,200,file.body);const w=new ExcelJS.Workbook();await w.xlsx.load(file.rawPayload as any);const sh=w.worksheets[0];assert.equal(sh.getCell('H5').value,'=1+1');assert.equal(sh.getCell('H6').value,'B 勝出\n001');assert.equal(sh.getCell('H8').value,null);assert.equal(sh.getCell('H9').value,'A另一小題勝出');assert.equal(sh.getCell('G11').value,null);assert.equal(sh.getCell('G13').value,null);assert.equal(sh.getCell('G5').value,'（1）');
  const csv=await call('GET',`/api/activities/${second.id}/export/csv`,undefined,T);assert.equal(csv.statusCode,200);assert.ok(csv.body.includes('未判定'));assert.ok(csv.body.includes('全錯'));assert.ok(csv.body.includes('判定'));assert.ok(csv.body.includes("'=1+1"));const csvBook=new ExcelJS.Workbook();const csvSheet=await csvBook.csv.read(Readable.from([Buffer.from(csv.body)]));assert.equal(csvSheet.rowCount,17);let winnerRows=0;csvSheet.eachRow((r,n)=>{if(n>1&&r.getCell(7).value==='是')winnerRows++;});assert.equal(winnerRows,3);
  const old=await call('GET',`/api/activities/${first.id}/export/workbook`,undefined,T);assert.equal(old.statusCode,200);const before=await archive(firstBytes!),after=await archive(old.rawPayload);assert.deepEqual([...before.keys()].sort(),[...after.keys()].sort());for(const [name,value]of before)assert.ok(value.equals(after.get(name)!),name);assert.equal((await call('GET',`/api/activities/${first.id}/export/csv`,undefined,T)).body,firstCsv!);
 });
 await t.test('B03 B04 safe public projection and explicit LAN-only join URL configuration',async()=>{
  const noLan=(await call('GET',`/api/activities/${second.id}/join-link`,undefined,T)).json();assert.equal(noLan.qr,null);assert.equal(noLan.joinUrl,null);
  const lan=await createApp(createPool(config),{...config,joinBaseUrl:'http://192.168.50.2:5173/',lanHost:'192.168.50.2'});try{const r=await lan.inject({url:`/api/activities/${second.id}/join-link`,headers:{cookie:T}});assert.equal(r.statusCode,200);const link=r.json(),url=new URL(link.joinUrl);assert.equal(url.hostname,'192.168.50.2');assert.deepEqual([...url.searchParams.keys()],['code']);assert.equal(url.searchParams.get('code'),first.info.code);assert.equal(url.hash,'#/join');assert.ok(link.qr.startsWith('data:image/png;base64,'));assert.ok(!JSON.stringify(link).includes(first.info.groups[0].password));}finally{await lan.close();}
  const p=await call('GET',`/api/activities/${first.id}/projection?results=true`);assert.equal(p.statusCode,200);assert.equal(p.json().roundId,second.id);assert.equal(p.json().published,true);for(const field of ['groups','plan','owner_id','token_hash'])assert.equal(p.json()[field],undefined);
  for(const path of ['settings','judgement'])assert.equal((await call('PUT',`/api/activities/${second.id}/${path}`,{},members[0])).statusCode,401);
  for(const path of ['next-round','publish'])assert.equal((await call('POST',`/api/activities/${second.id}/${path}`,{},members[0])).statusCode,401);
 });
 await t.test('B01 identical off/on submissions preserve rank and every completed workbook entry',async()=>{
  const outputs:Map<string,Buffer>[]=[],ranks:number[][]=[];
  for(const showText of [false,true]){const x=await create(2);await call('PUT',`/api/activities/${x.id}/settings`,{mode:'speed',showText},T);await call('POST',`/api/activities/${x.id}/mapping-confirm`,{},T);const a=await joinMember(x.info,0),b=await joinMember(x.info,1);await call('POST',`/api/activities/${x.id}/start`,{},T);await submit(x.id,x.id,x.plan.questions[0],a,['=1+1','001\n相同答案']);await submit(x.id,x.id,x.plan.questions[0],b,['較晚','有效']);await call('POST',`/api/activities/${x.id}/end`,{},T);ranks.push((await snap(x.id)).results.map((r:any)=>r.rank));const file=await call('GET',`/api/activities/${x.id}/export/workbook`,undefined,T);assert.equal(file.statusCode,200,file.body);outputs.push(await archive(file.rawPayload));}
  assert.deepEqual(ranks,[[1,2],[1,2]]);assert.deepEqual([...outputs[0].keys()].sort(),[...outputs[1].keys()].sort());for(const [name,value]of outputs[0])assert.ok(value.equals(outputs[1].get(name)!),name);
 });
 await t.test('B05 publish versus correction has both authoritative lock orders, no unlocked result',async()=>{
  for(const firstAction of ['publish','judge']){
   const x=await create(2);await call('PUT',`/api/activities/${x.id}/settings`,{mode:'correctness',showText:false},T);await call('POST',`/api/activities/${x.id}/mapping-confirm`,{},T);const m=await joinMember(x.info,0);await call('POST',`/api/activities/${x.id}/start`,{},T);await submit(x.id,x.id,x.plan.questions[0],m,['答案1','答案2']);await call('POST',`/api/activities/${x.id}/end`,{},T);const state=await snap(x.id),row=state.results[0],q=x.plan.questions[0];
   for(const p of q.parts)assert.equal((await call('PUT',`/api/activities/${x.id}/judgement`,{submissionId:row.id,partId:p.id,correct:true},T)).statusCode,200);
   const lock=await admin.connect();await lock.query('BEGIN');await lock.query('SELECT * FROM activities WHERE id=$1 FOR UPDATE',[x.id]);
   const wait=async(n:number)=>{for(let i=0;i<100;i++){const r=await admin.query("SELECT count(*)::int n FROM pg_stat_activity WHERE wait_event_type='Lock' AND query LIKE 'SELECT * FROM activities WHERE id=$1%' ");if(r.rows[0].n>=n)return;await delay(10);}throw new Error('publication barrier not reached');};
   const publish=()=>call('POST',`/api/activities/${x.id}/publish`,{},T),judge=()=>call('PUT',`/api/activities/${x.id}/judgement`,{submissionId:row.id,partId:q.parts[0].id,correct:false},T);
   let one:ReturnType<typeof publish>,two:ReturnType<typeof publish>;
   try{one=firstAction==='publish'?publish():judge();await wait(1);two=firstAction==='publish'?judge():publish();await wait(2);}finally{await lock.query('COMMIT');lock.release();}
   const [a,b]=await Promise.all([one!,two!]);assert.equal(a.statusCode,200);assert.equal(b.statusCode,firstAction==='publish'?409:200);const final=await snap(x.id);assert.equal(final.published,true);assert.equal(final.outcome.winners.length,firstAction==='publish'?2:1);assert.equal(final.outcome.scores[x.info.groups[0].id],firstAction==='publish'?2:1);
  }
 });
 await t.test('B08 restart retains members, publication and old-round downloads',async()=>{
  await app.close();await database.stop();database=await startDatabase(config);app=await createApp(createPool(config),config);const m=await snap(first.id,members[0],true);assert.equal(m.roundId,second.id);assert.equal(m.published,true);assert.equal((await call('GET',`/api/activities/${first.id}/export/csv`,undefined,T)).body,firstCsv!);const list=(await call('GET','/api/activities',undefined,T)).json().activities;assert.equal(list.filter((r:any)=>r.id===second.id).length,1);assert.ok(!list.some((r:any)=>r.id===first.id));
 });
 }finally{await app.close();await admin.end();await database.stop();}
});

test('B08 non-destructive 004 to 005 migration preserves legacy source, submissions, sessions and encrypted Google grant',async()=>{
 const config={...loadConfig(),dataDir:await mkdtemp(join(tmpdir(),'quizflow-upgrade-')),dbPort:await freePort()},db=await startDatabase(config),admin=createPool(config,'quizflow',true);let app:Awaited<ReturnType<typeof createApp>>|undefined;
 try{
  for(const name of ['001_environment','002_quizflow','003_google','004_google_session_cleanup']){await admin.query(await readFile(new URL(`../db/migrations/${name}.sql`,import.meta.url),'utf8'));await admin.query('INSERT INTO schema_migrations(version) VALUES($1)',[name]);}
  const id=randomUUID(),group=randomUUID(),source=await fixture('official-single'),plan=await parseWorkbook(source),q=plan.questions[0],submission=randomUUID(),teacherToken='e'.repeat(64),memberToken='b'.repeat(64),cipher=encrypt(JSON.stringify({synthetic:'only migration preservation, never used with Google'}),config.encryptionKey);
  await admin.query('INSERT INTO activities(id,owner_id,name,join_code,source,source_hash,source_name,plan,mapping_confirmed,mapping_hash) VALUES($1,$2,$3,$4,$5,$6,$7,$8,true,$9)',[id,config.teacherOwnerId,'既有合成活動','UPGRADE',source,digest(source),'legacy.xlsx',JSON.stringify(plan),digest(canonical(plan))]);
  await admin.query('INSERT INTO activity_groups VALUES($1,$2,$3,$4,$5)',[group,id,'第1組',hashPassword('synthetic-password'),encrypt('synthetic-password',config.encryptionKey)]);for(const q of plan.questions)await admin.query('INSERT INTO questions VALUES($1,$2)',[q.id,id]);
  await admin.query("UPDATE activities SET phase='ACTIVE',event_seq=1 WHERE id=$1",[id]);await admin.query('INSERT INTO submissions(id,activity_id,question_id,group_id,request_id,answers,event_seq,rank) VALUES($1,$2,$3,$4,$5,$6,2,1)',[submission,id,q.id,group,randomUUID(),JSON.stringify({[q.parts[0].id]:'舊答案001'})]);await admin.query("UPDATE activities SET phase='ENDED',event_seq=3,end_seq=3 WHERE id=$1",[id]);
  await admin.query("INSERT INTO sessions(token_hash,role,owner_id) VALUES($1,'teacher',$2)",[digest(teacherToken),config.teacherOwnerId]);await admin.query("INSERT INTO sessions(token_hash,role,activity_id,group_id) VALUES($1,'member',$2,$3)",[digest(memberToken),id,group]);await admin.query('INSERT INTO google_clients(owner_id,configuration_cipher) VALUES($1,$2)',[config.teacherOwnerId,cipher]);await admin.query('INSERT INTO google_connections(owner_id,credentials_cipher) VALUES($1,$2)',[config.teacherOwnerId,cipher]);
  await migrate(config);await migrate(config);const a=(await admin.query('SELECT * FROM activities WHERE id=$1',[id])).rows[0];assert.equal(a.class_id,id);assert.equal(a.round_number,1);assert.equal(a.mode,'speed');assert.equal(a.published,true);assert.equal(a.released,true);assert.ok(a.source.equals(source));assert.deepEqual(a.plan,plan);assert.equal((await admin.query('SELECT credentials_cipher FROM google_connections')).rows[0].credentials_cipher,cipher);assert.equal((await admin.query('SELECT answers FROM submissions WHERE id=$1',[submission])).rows[0].answers[q.parts[0].id],'舊答案001');
  app=await createApp(createPool(config),config);const member=await app.inject({url:`/api/activities/${id}/snapshot?view=member`,headers:{cookie:'qf_member='+memberToken}});assert.equal(member.statusCode,200);assert.equal(member.json().published,true);assert.equal(member.json().results.length,1);const output=await app.inject({url:`/api/activities/${id}/export/workbook`,headers:{cookie:'qf_teacher='+teacherToken}});assert.equal(output.statusCode,200,output.body);const w=new ExcelJS.Workbook();await w.xlsx.load(output.rawPayload as any);assert.equal(w.worksheets[0].getCell('G5').value,'舊答案001');
 }finally{await app?.close();await admin.end();await db.stop();}
});
