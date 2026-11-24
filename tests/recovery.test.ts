import test from 'node:test';
import assert from 'node:assert/strict';
import ExcelJS from 'exceljs';
import {mkdtemp,readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:net';
import {randomUUID} from 'node:crypto';
import {parseWorkbook,validateMapping,repairMapping,completeWorkbook} from '../src/server/workbook.js';
import {loadConfig} from '../src/config.js';
import {startDatabase} from '../tools/database.js';
import {migrate} from '../tools/migrate.js';
import {createPool} from '../src/server/database.js';
import {createApp} from '../src/server/app.js';
import {digest} from '../src/server/security.js';

test('occupied answer recovery protects original, formulas and question text',async()=>{
 const w=new ExcelJS.Workbook(),s=w.addWorksheet('動態題目');
 s.getCell('B3').value='題號';s.getCell('C3').value='題目';s.getCell('F3').value='作答';
 s.getCell('B4').value=1;s.getCell('C4').value='第一題';s.getCell('F4').value='111';
 s.getCell('B6').value=2;s.getCell('C6').value='第二題';s.getCell('F6').value={formula:'1+1'};
 const source=Buffer.from(await w.xlsx.writeBuffer()),hash=digest(source),plan=await parseWorkbook(source);
 assert.equal(plan.questions[0].parts[0].target,'');assert.equal(plan.questions[0].parts[0].suggestedTarget,'F4');
 const repair=await repairMapping(source,plan);assert.equal(repair.questions[0].parts[0].target,'F4');assert.equal(repair.questions[0].parts[0].replaceExisting,false);assert.equal(repair.questions[1].parts[0].target,'');assert.equal(repair.unresolved,1);
 repair.questions[1].enabled=false;
 await assert.rejects(validateMapping(source,plan,repair),/舊答案須勾選/);
 repair.questions[0].parts[0].replaceExisting=true;
 const fixed=await validateMapping(source,plan,repair);assert.equal(fixed.warnings.length,0);
 for(const target of ['C4','F6']){const forged=structuredClone(repair);forged.questions[0].parts[0].target=target;await assert.rejects(validateMapping(source,plan,forged));}
 const output=await completeWorkbook(source,fixed,{[fixed.questions[0].parts[0].id]:'新答案'}),out=new ExcelJS.Workbook();await out.xlsx.load(output.buffer as any);
 assert.equal(out.getWorksheet('動態題目')!.getCell('F4').value,'新答案');assert.deepEqual(out.getWorksheet('動態題目')!.getCell('F6').value,{formula:'1+1'});assert.equal(digest(source),hash);
});

test('reversible activity trash and mapping repair with real PostgreSQL',async t=>{
 const socket=createServer();await new Promise<void>(r=>socket.listen(0,'127.0.0.1',r));const port=(socket.address() as any).port;await new Promise<void>(r=>socket.close(()=>r()));
 process.env.QF_DATA_DIR=await mkdtemp(join(tmpdir(),'qf-recovery-'));process.env.QF_DB_PORT=String(port);
 const config=loadConfig(),db=await startDatabase(config);await migrate(config);const admin=createPool(config,'quizflow',true),app=await createApp(createPool(config),config),origin='http://127.0.0.1:5173';
 const call=(method:any,url:string,payload?:any,cookie?:string)=>app.inject({method,url,headers:{origin,...(cookie?{cookie}:{})},...(payload!==undefined?{payload}:{})});
 const cookie=(r:any)=>String(r.headers['set-cookie']).split(';')[0],password=(await readFile(join(config.dataDir,'teacher-password.txt'),'utf8')).trim();
 const T=cookie(await call('POST','/api/teacher/session',{password}));
 const id=(await call('POST','/api/activities',{name:'可復原合成活動',groupCount:2},T)).json().id;
 const info=(await call('GET',`/api/activities/${id}/join-info`,undefined,T)).json();
 const M=cookie(await call('POST','/api/member/session',{code:info.code,groupName:info.groups[0].name,password:info.groups[0].password}));
 try{
  await t.test('teacher-only, owner and Origin gates reject deletion',async()=>{
   assert.equal((await call('POST',`/api/activities/${id}/trash`,{})).statusCode,401);assert.equal((await call('POST',`/api/activities/${id}/trash`,{},M)).statusCode,401);
   const other=await createApp(createPool(config),{...config,teacherOwnerId:randomUUID()});let foreign='';try{foreign=cookie(await other.inject({method:'POST',url:'/api/teacher/session',headers:{origin},payload:{password}}));}finally{await other.close();}
   assert.equal((await call('POST',`/api/activities/${id}/trash`,{},foreign)).statusCode,403);
   assert.equal((await app.inject({method:'POST',url:`/api/activities/${id}/trash`,headers:{origin:'https://evil.example',cookie:T},payload:{}})).statusCode,403);
  });
  await t.test('trash hides all entry points and restore retains original groups and session',async()=>{
   assert.equal((await call('POST',`/api/activities/${id}/trash`,{},T)).statusCode,200);
   assert.equal((await call('GET','/api/activities',undefined,T)).json().activities.length,0);assert.equal((await call('GET','/api/activities?trash=true',undefined,T)).json().activities[0].id,id);
   assert.equal((await call('GET',`/api/activities/${id}/snapshot`,undefined,T)).statusCode,410);assert.equal((await call('GET',`/api/activities/${id}/snapshot?view=member`,undefined,M)).statusCode,410);
   const session=await call('GET','/api/session',undefined,`${T}; ${M}`);assert.equal(session.statusCode,200);assert.deepEqual(session.json(),{teacher:true,member:null});
   assert.deepEqual((await call('GET','/api/session',undefined,M)).json(),{teacher:false,member:null});
   assert.equal((await call('GET',`/api/activities/${id}/projection`)).statusCode,404);assert.deepEqual((await call('GET',`/api/join-groups?code=${info.code}`)).json().groups,[]);
   assert.equal((await call('POST','/api/member/session',{code:info.code,groupName:info.groups[0].name,password:info.groups[0].password})).statusCode,401);
   assert.equal((await call('POST',`/api/activities/${id}/restore`,{},M)).statusCode,401);assert.equal((await call('POST',`/api/activities/${id}/restore`,{},T)).statusCode,200);
   assert.deepEqual((await call('GET',`/api/activities/${id}/join-info`,undefined,T)).json(),info);assert.equal((await call('GET',`/api/activities/${id}/snapshot?view=member`,undefined,M)).statusCode,200);
  });
  await t.test('repair is a proposal, explicit confirmation enables start; active deletion blocked',async()=>{
   await call('POST',`/api/activities/${id}/example`,{kind:'single'},T);
   assert.equal((await call('POST',`/api/activities/${id}/mapping-repair`,{},M)).statusCode,401);
   const before=(await admin.query('SELECT mapping_confirmed,plan,source_hash FROM activities WHERE id=$1',[id])).rows[0];const repair=await call('POST',`/api/activities/${id}/mapping-repair`,{},T);assert.equal(repair.statusCode,200);assert.equal(repair.json().unresolved,0);
   assert.deepEqual((await admin.query('SELECT mapping_confirmed,plan,source_hash FROM activities WHERE id=$1',[id])).rows[0],before);
   await call('PUT',`/api/activities/${id}/mapping-draft`,{questions:repair.json().questions},T);await call('POST',`/api/activities/${id}/mapping-confirm`,{},T);assert.equal((await call('POST',`/api/activities/${id}/start`,{},T)).statusCode,200);
   assert.equal((await call('POST',`/api/activities/${id}/trash`,{},T)).statusCode,409);assert.equal((await call('POST',`/api/activities/${id}/mapping-repair`,{},T)).statusCode,409);
   await call('POST',`/api/activities/${id}/end`,{},T);const next=(await call('POST',`/api/activities/${id}/next-round`,{},T)).json().id;
   assert.equal((await call('POST',`/api/activities/${next}/trash`,{},T)).statusCode,200);assert.equal((await call('GET',`/api/activities/${id}/snapshot`,undefined,T)).statusCode,410);assert.equal((await call('POST',`/api/activities/${next}/restore`,{},T)).statusCode,200);
   assert.equal((await admin.query('SELECT count(*)::int n FROM activities WHERE class_id=$1',[id])).rows[0].n,2);
  });
 }finally{await app.close();await admin.end();await db.stop();}
});
