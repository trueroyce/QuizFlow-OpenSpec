import {requireValue} from './security.js';
import type {NativeBook} from './native-google.js';
export type OutputIdentity={name:string;code:string;round:number;roundId:string;mode:string;groups:number;questions:number;createdAt:string};
export function outputName(info:OutputIdentity,kind:string){
 const name=info.name.replace(/[\r\n\t]/g,' ').trim();
 return `QuizFlow ${name}｜${info.code}｜第${info.round}輪｜${kind==='completed'?'答案完成版':'來源快照'}｜${info.createdAt}`;
}
// Only the completed copy gets this extra tab; all original tabs retain their positions.
export function outputInfoSheet(book:NativeBook,info:OutputIdentity){
 let title='QuizFlow 活動資訊',suffix=2;
 while(book.sheets.some((s:any)=>s.properties.title===title))title=`QuizFlow 活動資訊 (${suffix++})`;
 const ids=new Set(book.sheets.map((s:any)=>s.properties.sheetId));let sheetId=0;while(ids.has(sheetId))sheetId++;
 const rows=[['QuizFlow 活動資訊','答案完成版'],['活動名稱',info.name],['活動碼',info.code],['輪次',`第 ${info.round} 輪`],['輪次識別碼',info.roundId],['作答模式',info.mode==='correctness'?'正確性模式':'搶快模式'],['組數',String(info.groups)],['題數',String(info.questions)],['產生時間（UTC）',info.createdAt],['說明','原學習單保留於其他分頁；本頁僅供辨識輸出來源。']];
 return {properties:{sheetId,title,index:book.sheets.length,gridProperties:{rowCount:rows.length,columnCount:2}},data:[{rowData:rows.map(row=>({values:row.map(value=>({userEnteredValue:{stringValue:value}}))}))}]};
}
export function withOutputInfo(book:NativeBook,info?:OutputIdentity){if(!info)return book;return {...book,sheets:[...book.sheets,outputInfoSheet(book,info)]};}
export function outputInfoRequests(book:NativeBook,info:OutputIdentity){const sheet=outputInfoSheet(book,info);return [{addSheet:{properties:sheet.properties}},{updateCells:{range:{sheetId:sheet.properties.sheetId,startRowIndex:0,endRowIndex:sheet.properties.gridProperties.rowCount,startColumnIndex:0,endColumnIndex:2},rows:sheet.data[0].rowData,fields:'userEnteredValue'}}];}

// Google supplies default sheet/row formatting on readback. For the added information
// tab verify its dimensions, location and entered contents, without comparing defaults.
// Original worksheets still pass through the complete native fingerprint unchanged.
export function normalizeOutputInfo(book:NativeBook,source:NativeBook,info?:OutputIdentity){
 if(!info)return book;
 const expected=outputInfoSheet(source,info),tab=book.sheets.at(-1);
 requireValue(book.sheets.length===source.sheets.length+1&&tab?.properties.title===expected.properties.title,'GOOGLE_COMPLETED_MISMATCH',422,'活動資訊分頁不符');
 const {sheetId,title,index,gridProperties}=tab.properties;
 const clean={properties:{sheetId,title,index,gridProperties:{rowCount:gridProperties.rowCount,columnCount:gridProperties.columnCount}},data:(tab.data??[]).map((d:any)=>({...(d.startRow?{startRow:d.startRow}:{}),...(d.startColumn?{startColumn:d.startColumn}:{}),rowData:(d.rowData??[]).map((r:any)=>({values:(r.values??[]).map((c:any)=>Object.fromEntries(['userEnteredValue','note'].filter(k=>c[k]!==undefined).map(k=>[k,c[k]])))}))}))};
 return {...book,sheets:[...book.sheets.slice(0,-1),clean]};
}
