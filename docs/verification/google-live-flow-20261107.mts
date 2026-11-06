import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
const root=process.cwd();
const {loadConfig}=await import(root+'/src/config.ts');
const {createPool}=await import(root+'/src/server/database.ts');
const {GoogleClientStore}=await import(root+'/src/server/google-client.ts');
const {nativeFingerprint,nativeExpectedFingerprint,nativeWrites}=await import(root+'/src/server/native-google.ts');
const cfg=loadConfig(),pool=createPool(cfg),g=new GoogleClientStore(pool,cfg),id=process.argv[2],kind=process.argv[3];
const api='http://127.0.0.1:3000/api';
async function call(path,method='GET',data?,cookie?){const r=await fetch(api+path,{method,headers:{origin:'http://127.0.0.1:5173',...(cookie?{cookie}:{}),...(data?{'Content-Type':'application/json'}:{})},body:data?JSON.stringify(data):undefined});const v=await r.json();return {status:r.status,data:v,cookie:r.headers.get('set-cookie')?.split(';')[0]};}
try{
const login=await call('/teacher/session','POST',{password:(await readFile(cfg.dataDir+'/teacher-password.txt','utf8')).trim()});assert.equal(login.status,200);const T=login.cookie;
const state=async()=>{const r=await call('/activities/'+id+'/snapshot','GET',undefined,T);assert.equal(r.status,200);return r.data;};
const s=await state();assert.ok(['WAITING','ACTIVE'].includes(s.phase));assert.equal(s.googleSource,true);assert.equal(s.confirmed,true);
const source=(await pool.query('SELECT * FROM google_sources WHERE activity_id=$1',[id])).rows[0];
assert.equal(source.original_id,kind==='single'?'1z_qRSK83rmxuoYtt-IrP_j6Dju8S76y3yG1HSMKseSU':'1ySehmxoN7vUTF-B8Oj6UMAiJibrKOEQOYVNyuLeHNYA');
const originalBefore=nativeFingerprint(await g.book(cfg.teacherOwnerId,source.original_id)),snapshotBefore=nativeFingerprint(await g.book(cfg.teacherOwnerId,source.snapshot_id));
const expected=kind==='single'?['G5','G7','G9','G11','G13','G15']:['H5','H6','H8','H9','G11','G13'];
assert.deepEqual(s.plan.questions.flatMap(q=>q.parts.map(p=>p.target)),expected);
const j=(await call('/activities/'+id+'/join-info','GET',undefined,T)).data;
const members=[];for(const group of [j.groups[0],j.groups[0],j.groups[1]]){const r=await call('/member/session','POST',{code:j.code,groupName:group.name,password:group.password});assert.equal(r.status,200);members.push(r.cookie);}
if(s.phase==='WAITING')assert.equal((await call('/activities/'+id+'/start','POST',{},T)).status,200);
const values=kind==='single'?['=1+1','+1','-1','@樣貌','001\n中文😀']:['=1+1','001\n中文😀','@樣貌','長答案'.repeat(600),'+1'];let n=0;const winners={};let duplicateStatus;
for(const [i,q] of s.questions.slice(0,-1).entries()){
 const answers=Object.fromEntries(q.parts.map(p=>[p.id,values[n++]]));Object.assign(winners,answers);
 const winner=i%2===0?0:2,loser=winner===0?2:0;
 assert.equal((await call(`/activities/${id}/questions/${q.id}/submissions`,'POST',{requestId:randomUUID(),answers},members[winner])).status,200);
 const duplicate=await call(`/activities/${id}/questions/${q.id}/submissions`,'POST',{requestId:randomUUID(),answers},members[winner===0?1:2]);assert.equal(duplicate.status,200);assert.equal(duplicate.data.status,'already_submitted');duplicateStatus=duplicate.data.status;
 assert.equal((await call(`/activities/${id}/questions/${q.id}/submissions`,'POST',{requestId:randomUUID(),answers:Object.fromEntries(q.parts.map(p=>[p.id,'另一組較晚答案']))},members[loser])).status,200);
}
for(const M of members){const v=(await call(`/activities/${id}/snapshot?view=member`,'GET',undefined,M)).data;assert.equal(v.results,undefined);assert.ok(v.own);assert.equal(v.groups,undefined);}
assert.equal((await call('/activities/'+id+'/end','POST',{},T)).status,200);
const completed=await call('/activities/'+id+'/export/sheets','POST',{},T);assert.equal(completed.status,200);console.log(JSON.stringify({stage:'export',...completed.data}));
const op=(await pool.query("SELECT * FROM google_operations WHERE activity_id=$1 AND kind='completed'",[id])).rows[0];
const record={executedAt:new Date().toISOString(),activity:id,kind,sourceId:source.original_id,snapshotId:source.snapshot_id,completedId:op.copy_id,operationId:op.id,status:op.status,errorCode:op.error_code,oracle:expected,mapping:s.plan.questions.map(q=>({label:q.label,parts:q.parts.map(p=>({label:p.label,sheet:p.sheet,target:p.target}))})),mappingHash:op.mapping_hash,originalBefore,snapshotBefore,originalAfter:nativeFingerprint(await g.book(cfg.teacherOwnerId,source.original_id)),snapshotAfter:nativeFingerprint(await g.book(cfg.teacherOwnerId,source.snapshot_id)),duplicateStatus,isolatedMemberSessions:3,accepted:(await state()).results.length};
if(op.copy_id){const book=await g.book(cfg.teacherOwnerId,op.copy_id),writes=nativeWrites(s.plan,winners);record.expectedFingerprint=nativeExpectedFingerprint(source.frozen,writes);record.actualFingerprint=nativeFingerprint(book);record.writes=op.expected_writes;record.readback=writes.map(w=>{const sh=book.sheets.find(sh=>sh.properties.title===w.sheet);const d=sh.data.find(d=>w.row>=(d.startRow??0)&&w.column>=(d.startColumn??0));return {sheet:w.sheet,row:w.row,column:w.column,value:d?.rowData?.[w.row-(d.startRow??0)]?.values?.[w.column-(d.startColumn??0)]?.userEnteredValue};});}
await writeFile('/private/tmp/qf-real-'+kind+'.json',JSON.stringify(record,null,2)+'\n',{mode:0o600});assert.equal(op.status,'verified');assert.equal(record.originalBefore,record.originalAfter);assert.equal(record.snapshotBefore,record.snapshotAfter);assert.equal(record.expectedFingerprint,record.actualFingerprint);
const again=await call('/activities/'+id+'/export/sheets','POST',{},T);assert.equal(again.data.id,op.id);assert.equal(again.data.status,'verified');console.log(JSON.stringify({kind,result:'PASS',questions:s.questions.length,answerCells:expected.length,winnerCells:record.writes.length,accepted:record.accepted,originalUnchanged:true,snapshotUnchanged:true,fullReadback:true,repeatedExportSameOperation:true}));
}finally{await pool.end();}
