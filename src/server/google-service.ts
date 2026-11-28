import {outcomeFor,finalAnswers} from './outcomes.js';
import type pg from 'pg';
import {randomUUID} from 'node:crypto';
import {GoogleClientStore} from './google-client.js';
import {nativeFingerprint,nativeExpectedFingerprint,nativeParserWorkbook,nativeOriginalRequests,nativeRequests,nativeWrites,GoogleRemoteError,type NativeWrite} from './native-google.js';
import {parseWorkbook,type Plan} from './workbook.js';
import {AppError,canonical,digest,requireValue} from './security.js';

type ExportKind='completed'|'original';
export class GoogleService{
 constructor(readonly pool:pg.Pool,readonly google:GoogleClientStore){}
 async transaction<T>(fn:(c:pg.PoolClient)=>Promise<T>):Promise<T>{const c=await this.pool.connect();try{await c.query('BEGIN');const value=await fn(c);await c.query('COMMIT');return value;}catch(e){await c.query('ROLLBACK');throw e;}finally{c.release();}}
 async owned(c:pg.Pool|pg.PoolClient,id:string,owner:string,lock=false){requireValue(/^[a-f0-9-]{36}$/.test(id));if(lock)await c.query('SELECT id FROM activities WHERE id=(SELECT class_id FROM activities WHERE id=$1) FOR UPDATE',[id]);const a=(await c.query('SELECT * FROM activities WHERE id=$1'+(lock?' FOR UPDATE':''),[id])).rows[0];requireValue(a&&a.owner_id===owner,'FORBIDDEN',403,'沒有這個活動的教師權限');requireValue(!(await c.query('SELECT 1 FROM activities WHERE id=$1 AND deleted_at IS NOT NULL',[a.class_id])).rowCount,'ACTIVITY_DELETED',410,'活動已移至回收區');return a;}
 dto(op:any){return {id:op.id,kind:op.kind,status:op.status,errorCode:op.error_code,createdAt:op.created_at,...(op.status==='verified'?{url:`https://docs.google.com/spreadsheets/d/${op.kind==='original'?op.source_id:op.copy_id}/edit`}:{})};}
 async folder(owner:string,id:string){const f=await this.google.file(owner,id);requireValue(f.mimeType==='application/vnd.google-apps.folder'&&f.capabilities?.canAddChildren===true&&!f.trashed,'GOOGLE_FOLDER_INVALID',422,'請選擇可新增檔案的輸出資料夾');requireValue(Array.isArray(f.permissions)&&!f.permissions.some((p:any)=>p.type==='anyone'||p.type==='domain'),'GOOGLE_FOLDER_PUBLIC',422,'無法確認資料夾未公開，請選擇未公開且可檢查權限的資料夾；系統不會更改共享設定');return f;}
 async import(owner:string,activity:string,input:any){requireValue(typeof input.fileId==='string'&&typeof input.folderId==='string'&&typeof input.requestId==='string'&&/^[a-f0-9-]{36}$/.test(input.requestId),'GOOGLE_INPUT_INVALID');await this.owned(this.pool,activity,owner);await this.google.access(owner);
  const op=await this.transaction(async c=>{const a=await this.owned(c,activity,owner,true);requireValue(a.phase==='WAITING','PHASE_CONFLICT',409,'開始後不能更換學習單');const old=(await c.query("SELECT * FROM google_operations WHERE activity_id=$1 AND kind='snapshot' AND operation_key=$2",[activity,input.requestId])).rows[0];if(old){requireValue(old.source_id===input.fileId&&old.folder_id===input.folderId,'REQUEST_REUSED',409);return old;}requireValue(!a.source_pending,'GOOGLE_PENDING',409,'已有來源操作待查證，請先重新查證，不能重複建立副本');const id=randomUUID();await c.query("INSERT INTO google_operations(id,activity_id,owner_id,kind,operation_key,source_id,folder_id) VALUES($1,$2,$3,'snapshot',$4,$5,$6)",[id,activity,owner,input.requestId,input.fileId,input.folderId]);await c.query('UPDATE activities SET source_pending=$2,mapping_confirmed=false,mapping_hash=NULL WHERE id=$1',[activity,id]);return (await c.query('SELECT * FROM google_operations WHERE id=$1',[id])).rows[0];});return this.run(owner,op.id);}
 async export(owner:string,activity:string,kind:ExportKind='completed'){await this.owned(this.pool,activity,owner);await this.google.access(owner);const op=await this.transaction(async c=>{const a=await this.owned(c,activity,owner,true);requireValue(a.phase==='ENDED'&&a.mapping_confirmed,'PHASE_CONFLICT',409,'結束且映射確認後才可匯出Google答案');const source=(await c.query('SELECT * FROM google_sources WHERE activity_id=$1',[activity])).rows[0];requireValue(source&&source.derived_hash===a.source_hash&&digest(a.source)===a.source_hash&&digest(canonical(a.plan))===a.mapping_hash,'GOOGLE_SOURCE_REQUIRED',422,'此活動沒有有效的原生Google來源，請使用Excel下載');const key=source.snapshot_id+':'+a.mapping_hash+':'+a.end_seq;const existing=(await c.query("SELECT * FROM google_operations WHERE activity_id=$1 AND kind=$3 AND operation_key=$2",[activity,key,kind])).rows[0];if(existing)return existing;const {outcome}=await outcomeFor(c,a);const writes=nativeWrites(a.plan,finalAnswers(a,outcome));const id=randomUUID();await c.query("INSERT INTO google_operations(id,activity_id,owner_id,kind,operation_key,source_id,folder_id,source_fingerprint,frozen,expected_writes,mapping_hash) VALUES($1,$2,$3,$11,$4,$5,$6,$7,$8,$9,$10)",[id,activity,owner,key,kind==='original'?source.original_id:source.snapshot_id,source.folder_id,source.source_fingerprint,JSON.stringify(source.frozen),JSON.stringify(writes),a.mapping_hash,kind]);return (await c.query('SELECT * FROM google_operations WHERE id=$1',[id])).rows[0];});return this.run(owner,op.id);}
 async list(owner:string,activity:string){await this.owned(this.pool,activity,owner);return (await this.pool.query('SELECT * FROM google_operations WHERE activity_id=$1 ORDER BY created_at DESC LIMIT 10',[activity])).rows.map(r=>this.dto(r));}
 async run(owner:string,id:string){
  // Session advisory lock serializes a journal operation; external calls never hold the activity row lock.
  const lane=await this.pool.connect();let locked=false,started=false;
  try{const got=await lane.query('SELECT pg_try_advisory_lock(hashtextextended($1,7)) ok',[id]);locked=got.rows[0].ok;requireValue(locked,'GOOGLE_PENDING',409,'操作正在執行，請稍後查證');let op=(await lane.query('SELECT * FROM google_operations WHERE id=$1 AND owner_id=$2',[id,owner])).rows[0];requireValue(op,'FORBIDDEN',403);
   if(op.status==='failed'&&op.kind!=='snapshot'){
    // Reserve the retry under the same classroom row lock used by trash.
    // Commit before doing remote work; trash now sees the pending journal.
    await lane.query('BEGIN');
    try{await this.owned(lane,op.activity_id,owner,true);
     op=(await lane.query("UPDATE google_operations SET status='pending',error_code=NULL,updated_at=now() WHERE id=$1 RETURNING *",[id])).rows[0];
     await lane.query('COMMIT');
    }catch(error){await lane.query('ROLLBACK');throw error;}
   }else await this.owned(lane,op.activity_id,owner);
   if(op.status==='failed'&&op.kind==='snapshot')return this.dto(op);
   started=true;
   const sourceRow=(await lane.query('SELECT * FROM google_sources WHERE activity_id=$1',[op.activity_id])).rows[0];
   if(op.kind==='completed'){requireValue(sourceRow&&sourceRow.snapshot_id===op.source_id,'GOOGLE_MAPPING_STALE');const a=await this.owned(lane,op.activity_id,owner);requireValue(a.phase==='ENDED'&&a.mapping_hash===op.mapping_hash,'GOOGLE_MAPPING_STALE');}
   if(op.kind==='original'){
    requireValue(sourceRow&&sourceRow.original_id===op.source_id&&sourceRow.snapshot_id!==op.source_id&&sourceRow.source_fingerprint===op.source_fingerprint,'GOOGLE_MAPPING_STALE');
    const a=await this.owned(lane,op.activity_id,owner);
    requireValue(a.phase==='ENDED'&&a.mapping_confirmed&&a.source_hash===sourceRow.derived_hash&&a.mapping_hash===op.mapping_hash,'GOOGLE_MAPPING_STALE');
    if(op.status==='verified')return this.dto(op);
    const originalId:string=sourceRow.original_id;
    // Serialize QuizFlow writes from separate activities that selected this same file.
    await lane.query('SELECT pg_advisory_lock(hashtextextended($1,8))',[originalId]);
    try{
     const file=await this.google.file(owner,originalId);
     requireValue(file.mimeType==='application/vnd.google-apps.spreadsheet'&&!file.trashed&&file.capabilities?.canEdit===true&&file.capabilities?.canModifyContent!==false,'GOOGLE_ORIGINAL_NOT_EDITABLE',422,'沒有原試算表編輯權限，請用有編輯權的Google帳號，或另存完成副本');
     const before=await this.google.book(owner,originalId);
     const writes:NativeWrite[]=op.expected_writes??[];
     const expected=nativeExpectedFingerprint(op.frozen,writes), current=nativeFingerprint(before);
     // If a prior request may have committed, read back before deciding to retry.
     if(!op.write_attempted||current!==expected){
      requireValue(current===op.source_fingerprint,'GOOGLE_ORIGINAL_CHANGED',422,'原試算表自匯入後已變更，未覆蓋原表。請檢查原表，或從快照另存完成副本');
      const requests=nativeOriginalRequests(before,writes,originalId,sourceRow.snapshot_id);
      if(requests.length){
       await lane.query('UPDATE google_operations SET write_attempted=true WHERE id=$1',[id]);
       await this.google.request(owner,`https://sheets.googleapis.com/v4/spreadsheets/${originalId}:batchUpdate`,'POST',{requests});
       requireValue(nativeFingerprint(await this.google.book(owner,originalId))===expected,'GOOGLE_ORIGINAL_MISMATCH',422,'原表讀回結果不符，請開啟原表確認，系統未宣告成功');
      }
     }
     await lane.query("UPDATE google_operations SET status='verified',error_code=NULL,updated_at=now() WHERE id=$1",[id]);
     return this.dto((await lane.query('SELECT * FROM google_operations WHERE id=$1',[id])).rows[0]);
    }finally{await lane.query('SELECT pg_advisory_unlock(hashtextextended($1,8))',[originalId]);}
   }
   await this.folder(owner,op.folder_id);
   if(!op.source_fingerprint){const file=await this.google.file(owner,op.source_id);requireValue(file.mimeType==='application/vnd.google-apps.spreadsheet'&&file.capabilities?.canCopy===true&&!file.trashed,'GOOGLE_SOURCE_INVALID',422,'請選擇可以讀取及複製的原生Google試算表');const frozen=await this.google.book(owner,op.source_id);const fp=nativeFingerprint(frozen);await lane.query('UPDATE google_operations SET frozen=$2,source_fingerprint=$3 WHERE id=$1',[id,JSON.stringify(frozen),fp]);op.frozen=frozen;op.source_fingerprint=fp;}
   if(op.kind==='completed'||(!op.copy_attempted&&op.status!=='verified'))requireValue(nativeFingerprint(await this.google.book(owner,op.source_id))===op.source_fingerprint,'GOOGLE_SOURCE_CHANGED',422,'來源快照已變動，已停止，原件不會被寫入');
   if(!op.copy_id){if(op.copy_attempted){const matches=await this.google.copies(owner,id);if(matches.length!==1)throw new GoogleRemoteError(true);op.copy_id=matches[0].id;await lane.query('UPDATE google_operations SET copy_id=$2 WHERE id=$1',[id,op.copy_id]);}
    else{await lane.query('UPDATE google_operations SET copy_attempted=true WHERE id=$1',[id]);op.copy_attempted=true;let copy:any;try{copy=await this.google.request(owner,`https://www.googleapis.com/drive/v3/files/${op.source_id}/copy?fields=id&supportsAllDrives=true`,'POST',{name:`QuizFlow ${op.kind} ${id}`,parents:[op.folder_id],appProperties:{quizflowOperation:id,quizflowKind:op.kind}});}catch(error){if(error instanceof GoogleRemoteError&&!error.uncertain){await lane.query('UPDATE google_operations SET copy_attempted=false WHERE id=$1',[id]);}throw error;}requireValue(typeof copy.id==='string','GOOGLE_UNKNOWN',503,'Google未回傳副本ID，請先重新查證');op.copy_id=copy.id;await lane.query('UPDATE google_operations SET copy_id=$2 WHERE id=$1',[id,op.copy_id]);}}
   requireValue(/^[A-Za-z0-9_-]{5,200}$/.test(op.copy_id)&&op.copy_id!==op.source_id,'GOOGLE_WRITE_GUARD');const metadata=await this.google.file(owner,op.copy_id);requireValue(metadata.appProperties?.quizflowOperation===id&&!metadata.trashed,'GOOGLE_COPY_INVALID',422,'副本識別不符，已停止操作');
   const copyBook=await this.google.book(owner,op.copy_id);
   if(op.kind==='snapshot'){
    requireValue(nativeFingerprint(copyBook)===op.source_fingerprint,'GOOGLE_COPY_MISMATCH',422,'來源與快照結構不同，未啟用此學習單');const bytes=await nativeParserWorkbook(copyBook),plan=await parseWorkbook(bytes);
    if(op.status!=='verified')await this.transaction(async c=>{const a=await this.owned(c,op.activity_id,owner,true);requireValue(a.phase==='WAITING'&&a.source_pending===id,'PHASE_CONFLICT',409);await c.query('DELETE FROM questions WHERE activity_id=$1',[a.id]);for(const q of plan.questions)await c.query('INSERT INTO questions(id,activity_id) VALUES($1,$2)',[q.id,a.id]);const hash=digest(bytes);await c.query('UPDATE activities SET source=$2,source_hash=$3,source_name=$4,plan=$5,mapping_confirmed=false,mapping_hash=NULL,source_pending=NULL,show_text=false WHERE id=$1',[a.id,bytes,hash,'Google Sheets 來源快照',JSON.stringify(plan)]);await c.query('INSERT INTO google_sources(activity_id,operation_id,original_id,snapshot_id,folder_id,source_fingerprint,derived_hash,frozen) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(activity_id) DO UPDATE SET operation_id=excluded.operation_id,original_id=excluded.original_id,snapshot_id=excluded.snapshot_id,folder_id=excluded.folder_id,source_fingerprint=excluded.source_fingerprint,derived_hash=excluded.derived_hash,frozen=excluded.frozen',[a.id,id,op.source_id,op.copy_id,op.folder_id,op.source_fingerprint,hash,JSON.stringify(copyBook)]);await c.query("UPDATE google_operations SET status='verified',error_code=NULL,updated_at=now() WHERE id=$1",[id]);});
   }else{
    requireValue(op.copy_id!==sourceRow.original_id&&op.copy_id!==sourceRow.snapshot_id,'GOOGLE_WRITE_GUARD');const writes:NativeWrite[]=op.expected_writes??[],expected=nativeExpectedFingerprint(op.frozen,writes),current=nativeFingerprint(copyBook);
    if(current!==expected){requireValue(op.status!=='verified'&&current===op.source_fingerprint,'GOOGLE_COMPLETED_CHANGED',422,'完成版尚未符合預期或已被修改，不能冒稱驗證成功');const requests=nativeRequests(copyBook,writes,sourceRow.original_id,sourceRow.snapshot_id,op.copy_id);await lane.query('UPDATE google_operations SET write_attempted=true WHERE id=$1',[id]);op.write_attempted=true;if(requests.length)await this.google.request(owner,`https://sheets.googleapis.com/v4/spreadsheets/${op.copy_id}:batchUpdate`,'POST',{requests});}
    requireValue(nativeFingerprint(await this.google.book(owner,op.copy_id))===expected,'GOOGLE_COMPLETED_MISMATCH',422,'完成版答案或非目標內容讀回不符，尚未驗證成功');requireValue(nativeFingerprint(await this.google.book(owner,sourceRow.snapshot_id))===op.source_fingerprint,'GOOGLE_SOURCE_CHANGED');await lane.query("UPDATE google_operations SET status='verified',error_code=NULL,updated_at=now() WHERE id=$1",[id]);
   }
   return this.dto((await lane.query('SELECT * FROM google_operations WHERE id=$1',[id])).rows[0]);
  }catch(error){if(started){let uncertain=error instanceof GoogleRemoteError&&(error.uncertain||error.remoteStatus===429)||error instanceof AppError&&error.code==='GOOGLE_UNKNOWN';const code=error instanceof AppError?error.code:'GOOGLE_UNKNOWN';const op=(await lane.query('SELECT * FROM google_operations WHERE id=$1 AND owner_id=$2',[id,owner])).rows[0];if(op){uncertain=uncertain||op.copy_attempted&&!op.copy_id;await lane.query('UPDATE google_operations SET status=$2,error_code=$3,updated_at=now() WHERE id=$1',[id,uncertain||!(error instanceof AppError)?'unknown':'failed',code]);if(!uncertain&&error instanceof AppError&&op.kind==='snapshot')await lane.query('UPDATE activities SET source_pending=NULL WHERE id=$1 AND source_pending=$2',[op.activity_id,id]);return this.dto((await lane.query('SELECT * FROM google_operations WHERE id=$1',[id])).rows[0]);}}throw error;
  }finally{if(locked)await lane.query('SELECT pg_advisory_unlock(hashtextextended($1,7))',[id]);lane.release();}
 }
}
