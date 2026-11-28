import ExcelJS from 'exceljs';
import {canonical,digest,requireValue,AppError} from './security.js';
import type {Plan} from './workbook.js';
export type NativeBook=Record<string,any>;
export type NativeWrite={sheet:string;row:number;column:number;value:string};
const cellFields=['userEnteredValue','userEnteredFormat','note','dataValidation','textFormatRuns'];
const sheetFields=['properties','merges','conditionalFormats','basicFilter','filterViews','rowGroups','columnGroups','bandedRanges','protectedRanges'];
function prune(value:any):any{if(Array.isArray(value))return value.map(prune);if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([,v])=>v!==undefined).map(([k,v])=>[k,prune(v)]));return value;}
const pick=(value:any,keys:string[])=>Object.fromEntries(keys.filter(k=>value?.[k]!==undefined).map(k=>[k,value[k]]));
export function checkNative(book:NativeBook){
 requireValue(Array.isArray(book.sheets)&&book.sheets.length>0&&book.sheets.length<=20,'GOOGLE_UNSUPPORTED',422,'支援最多20張一般工作表');
 let count=0;
 for(const s of book.sheets){requireValue(!s.properties?.sheetType||s.properties.sheetType==='GRID','GOOGLE_UNSUPPORTED',422,'不支援資料來源或物件工作表');
  requireValue(!['charts','slicers','tables','developerMetadata'].some(k=>s[k]?.length)&&!book.dataSources?.length&&!book.developerMetadata?.length,'GOOGLE_UNSUPPORTED',422,'此學習單含尚未驗證的圖表、資料來源、表格或metadata，請使用支援範本');
  for(const d of s.data??[])for(const row of d.rowData??[])for(const c of row.values??[]){count++;requireValue(!c.pivotTable&&!c.dataSourceTable&&!c.chipRuns&&!c.hyperlinkDisplayType,'GOOGLE_UNSUPPORTED',422,'此學習單含尚未支援的特殊儲存格');}
 }
 requireValue(count<=200000,'GOOGLE_TOO_LARGE',413,'原生學習單超過20萬個回傳儲存格，已停止處理');
}
function normalized(book:NativeBook){
 checkNative(book);const ids=new Map(book.sheets.map((s:any)=>[s.properties.sheetId,s.properties.title]));
 const rewrite=(v:any):any=>Array.isArray(v)?v.map(rewrite):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).filter(([k])=>!['namedRangeId','protectedRangeId','filterViewId','bandedRangeId'].includes(k)).map(([k,x])=>[k,k==='sheetId'?ids.get(x)??'UNKNOWN_SHEET_ID':rewrite(x)])):v;
 return {version:'qf-native-v1',properties:pick(book.properties,['locale','timeZone','autoRecalc','defaultFormat','spreadsheetTheme','iterativeCalculationSettings']),namedRanges:rewrite(book.namedRanges??[]),sheets:[...book.sheets].sort((a,b)=>a.properties.index-b.properties.index).map(s=>{
  const meta=rewrite(pick(s,sheetFields));const cells:Record<string,any>={},rows:Record<string,any>={},columns:Record<string,any>={};
  for(const d of s.data??[]){for(const [r,row]of (d.rowData??[]).entries())for(const [c,cell]of (row.values??[]).entries()){const v=pick(cell,cellFields);if(Object.keys(v).length)cells[`${(d.startRow??0)+r}:${(d.startColumn??0)+c}`]=v;}
   for(const [i,v]of (d.rowMetadata??[]).entries())if(Object.keys(v).length)rows[(d.startRow??0)+i]=v;
   for(const [i,v]of (d.columnMetadata??[]).entries())if(Object.keys(v).length)columns[(d.startColumn??0)+i]=v;
  }return {meta,cells,rows,columns};})};
}
export function nativeFingerprint(book:NativeBook){return digest(canonical(prune(normalized(book))));}
export function nativeExpectedFingerprint(book:NativeBook,writes:NativeWrite[]){const v=normalized(book);for(const w of writes){const s=v.sheets.find(s=>s.meta.properties.title===w.sheet);requireValue(s,'GOOGLE_MAPPING_STALE',422,'完成版找不到已確認的工作表');const key=w.row+':'+w.column;s.cells[key]={...s.cells[key],userEnteredValue:{stringValue:w.value}};}return digest(canonical(prune(v)));}
export function nativeRequests(book:NativeBook,writes:NativeWrite[],originalId:string,snapshotId:string,completedId:string){
 requireValue(originalId!==snapshotId&&completedId!==originalId&&completedId!==snapshotId,'GOOGLE_WRITE_GUARD',422,'另存完成副本不可使用原件或來源快照作為寫入目標');return buildNativeRequests(book,writes);
}
export function nativeOriginalRequests(book:NativeBook,writes:NativeWrite[],originalId:string,snapshotId:string){
 requireValue(originalId!==snapshotId&&book.spreadsheetId===originalId,'GOOGLE_WRITE_GUARD',422,'原表識別不符，已停止寫回');
 return buildNativeRequests(book,writes);
}
function buildNativeRequests(book:NativeBook,writes:NativeWrite[]){
 const used=new Set<string>();
 return writes.map(w=>{const s=book.sheets.find((s:any)=>s.properties.title===w.sheet);requireValue(s&&w.row>=0&&w.column>=0&&w.row<s.properties.gridProperties.rowCount&&w.column<s.properties.gridProperties.columnCount,'GOOGLE_MAPPING_STALE');const key=w.sheet+'!'+w.row+':'+w.column;requireValue(!used.has(key),'GOOGLE_MAPPING_STALE');used.add(key);
  const merged=(s.merges??[]).find((m:any)=>w.row>=(m.startRowIndex??0)&&w.row<m.endRowIndex&&w.column>=(m.startColumnIndex??0)&&w.column<m.endColumnIndex);requireValue(!merged||(w.row===(merged.startRowIndex??0)&&w.column===(merged.startColumnIndex??0)),'GOOGLE_MAPPING_STALE',422,'答案必須寫入合併格主格');
  return {updateCells:{range:{sheetId:s.properties.sheetId,startRowIndex:w.row,endRowIndex:w.row+1,startColumnIndex:w.column,endColumnIndex:w.column+1},rows:[{values:[{userEnteredValue:{stringValue:w.value}}]}],fields:'userEnteredValue'}};
 });
}
export function nativeWrites(plan:Plan,answers:Record<string,string>):NativeWrite[]{const writes:NativeWrite[]=[];for(const q of plan.questions.filter(q=>q.enabled))for(const p of q.parts)if(Object.hasOwn(answers,p.id)){const m=/^([A-Z]+)(\d+)$/.exec(p.target);requireValue(m,'GOOGLE_MAPPING_STALE');writes.push({sheet:p.sheet,row:Number(m[2])-1,column:[...m[1]].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1,value:answers[p.id]});}return writes;}
export async function nativeParserWorkbook(book:NativeBook){checkNative(book);const w=new ExcelJS.Workbook();for(const s of book.sheets){const sheet=w.addWorksheet(s.properties.title);for(const d of s.data??[])for(const [r,row]of (d.rowData??[]).entries())for(const [c,cell]of (row.values??[]).entries()){const v=cell.userEnteredValue;if(!v)continue;sheet.getCell((d.startRow??0)+r+1,(d.startColumn??0)+c+1).value=v.formulaValue!==undefined?{formula:v.formulaValue.slice(1)}:v.stringValue??v.numberValue??v.boolValue??null;}
  for(const m of s.merges??[])sheet.mergeCells((m.startRowIndex??0)+1,(m.startColumnIndex??0)+1,m.endRowIndex,m.endColumnIndex);
 }return Buffer.from(await w.xlsx.writeBuffer());}
export class GoogleRemoteError extends AppError{constructor(public uncertain:boolean,public remoteStatus=0){super(uncertain?'GOOGLE_UNKNOWN':'GOOGLE_UNAVAILABLE',uncertain?503:remoteStatus===429?429:422,uncertain?'Google回覆未完整收到，需先查證，尚未宣告成功。':remoteStatus===401?'Google授權已失效，請重新連結。':remoteStatus===403||remoteStatus===404?'Google無法存取所選檔案或資料夾，請重新選取有權限的項目。':'Google暫時無法完成操作，請稍後再查證。');}}
