import ExcelJS from 'exceljs';
import yauzl from 'yauzl';
import { zipSync } from 'fflate';
import { randomUUID } from 'node:crypto';
import { posix } from 'node:path';
import { AppError, requireValue, developmentLimits as limits, digest } from './security.js';
export interface Part { id:string; label:string; sheet:string; target:string; merge?:string; prompt?:string; suggestedTarget?:string; existingAnswer?:string; replaceExisting?:boolean; }
export interface Question {id:string;label:string;parts:Part[];enabled:boolean;}
export interface SheetPreview {name:string;columns:number;rows:{number:number;cells:{address:string;text:string;colSpan?:number;rowSpan?:number;covered?:boolean}[]}[];allowedTargets:string[];occupiedTargets?:string[];}
export interface Plan {questions:Question[];sheets:SheetPreview[];warnings:string[];}
const text=(value:ExcelJS.CellValue):string=>typeof value==='object'&&value!==null ? ('richText' in value?value.richText.map(x=>x.text).join(''):('text' in value?String(value.text):'')):String(value??'');
const blank=(cell:ExcelJS.Cell)=>!cell.formula && (cell.value===null||cell.value===undefined||/^\s*(?:_{2,}|\{\{[^}]*\}\}|\[answer[^\]]*\])\s*$/i.test(text(cell.value)));
const attr=(xml:string,name:string)=>new RegExp('(?:^|\\s)'+name+'=["\\\']([^"\\\']*)["\\\']').exec(xml)?.[1]??'';
const unescapeXML=(s:string)=>s.replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
export async function archive(buffer:Buffer):Promise<Map<string,Buffer>> {
 requireValue(buffer.length<=limits.maxBytes,'IMPORT_TOO_LARGE',413,'檔案超過 10 MiB');
 return new Promise((resolve,reject)=>{yauzl.fromBuffer(buffer,{lazyEntries:true,validateEntrySizes:true},(error,zip)=>{
  if(error||!zip)return reject(new AppError('IMPORT_FAILED',422,'無法讀取 .xlsx，請確認檔案未損毀或加密'));
  const entries=new Map<string,Buffer>();let total=0,done=false;
  const fail=()=>{if(!done){done=true;zip.close();reject(new AppError('IMPORT_FAILED',422,'檔案含不支援或超限的內容'));}};
  zip.on('error',fail);zip.on('end',()=>{if(!done){done=true;resolve(entries);}});
  zip.on('entry',entry=>{
   if(entries.size>3000||entry.fileName.startsWith('/')||entry.fileName.split('/').includes('..')||entry.generalPurposeBitFlag&1||entry.uncompressedSize>limits.maxExpanded)return fail();
   if(entry.fileName.endsWith('/')){zip.readEntry();return;}
   zip.openReadStream(entry,(error,stream)=>{if(error||!stream)return fail();const chunks:Buffer[]=[];
    stream.on('data',chunk=>{total+=chunk.length;if(total>limits.maxExpanded){stream.destroy();fail();}else chunks.push(chunk);});
    stream.on('error',fail);stream.on('end',()=>{if(!done){entries.set(entry.fileName,Buffer.concat(chunks));zip.readEntry();}});
   });
  });zip.readEntry();
 });});
}
async function load(buffer:Buffer) {
 const files=await archive(buffer);requireValue(files.has('xl/workbook.xml')&&!Array.from(files.keys()).some(x=>/vbaProject|externalLinks/i.test(x)),'IMPORT_FAILED',422,'僅支援無巨集、無外部連結的 .xlsx');
 const workbook=new ExcelJS.Workbook();try{await workbook.xlsx.load(buffer as any);}catch{throw new AppError('IMPORT_FAILED',422,'學習單內容無法解析');}
 return {workbook,files};
}
function mergeFor(sheet:ExcelJS.Worksheet,address:string){return sheet.model.merges.find(range=>{const [from,to]=range.split(':').map(x=>sheet.getCell(x));const cell=sheet.getCell(address);return cell.row>=from.row&&cell.row<=to.row&&Number(cell.col)>=Number(from.col)&&Number(cell.col)<=Number(to.col);});}
export async function parseWorkbook(buffer:Buffer):Promise<Plan> {
 const {workbook}=await load(buffer);const plan:Plan={questions:[],sheets:[],warnings:[]};
 for(const sheet of workbook.worksheets){
  const preview:SheetPreview={name:sheet.name,columns:Math.min(sheet.columnCount,40),rows:[],allowedTargets:[],occupiedTargets:[]};
  let numberColumn=0,questionColumn=0,answerColumn=0,answerEnd=0,current:Question|undefined,questionAnchor=0;
  sheet.eachRow((row,rowNumber)=>{
   const anchors:ExcelJS.Cell[]=[];row.eachCell(cell=>{if(!cell.isMerged||cell.address===cell.master.address)anchors.push(cell);});
   const numberHeader=anchors.find(c=>/^(題號|題目編號|question\s*(?:no\.?|number)|#)$/i.test(text(c.value).trim()));
   const answerHeader=anchors.find(c=>/^(作答|答案|填答|answer(?:s)?)$/i.test(text(c.value).trim()));
   if(numberHeader&&answerHeader){questionColumn=Number(anchors.find(c=>/^(題目|題幹|問題|題目內容|題目敘述|question(?:\s*text)?|prompt)$/i.test(text(c.value).trim()))?.col??0);numberColumn=Number(numberHeader.col);answerColumn=Number(answerHeader.col);const merge=mergeFor(sheet,answerHeader.address);answerEnd=merge?Number(sheet.getCell(merge.split(':')[1]).col):answerColumn;current=undefined;}
   if(anchors.some(c=>text(c.value)!==''))preview.rows.push({number:rowNumber,cells:Array.from({length:Math.min(sheet.columnCount,40)},(_,i)=>{const c=row.getCell(i+1);const merged=mergeFor(sheet,c.address);const [from,to]=merged?merged.split(':').map(a=>sheet.getCell(a)):[c,c];return {address:c.address,text:c.isMerged&&c.address!==c.master.address?'':text(c.value),covered:c.isMerged&&c.address!==c.master.address,colSpan:Number(to.col)-Number(from.col)+1,rowSpan:Number(to.row)-Number(from.row)+1};})});
   if(!numberColumn||numberHeader||!answerColumn)return;
   const cell=row.getCell(numberColumn);const label=text(cell.value).trim();
   if((!cell.isMerged||cell.master.address===cell.address)&&/^(?:\d+[.)、]?|第\s*\d+\s*題|Q\s*\d+)$/i.test(label)){
    current={id:randomUUID(),label:label.replace(/[.)、]$/,''),parts:[],enabled:true};plan.questions.push(current);questionAnchor=rowNumber;
   }
   const marker=row.getCell(answerColumn);const markerText=text(marker.value).trim();const partMarker=/^[（(]\s*(\d+)\s*[）)]$/.exec(markerText);
   const continuation=cell.isMerged&&Number(cell.master.row)===questionAnchor;
   if(!current || (rowNumber!==questionAnchor&&!continuation))return;
   const start=partMarker?answerColumn+1:answerColumn;
   if(start>answerEnd){plan.warnings.push(`${sheet.name} 第 ${current.label} 題沒有可辨識的答案欄`);return;}
   const candidates:string[]=[],occupied:string[]=[];
   for(let col=start;col<=answerEnd;col++){const c=row.getCell(col).master;if(Number(c.col)<start)continue;if(blank(c)){if(!candidates.includes(c.address))candidates.push(c.address);}else if(!c.formula&&['string','number','boolean'].includes(typeof c.value)&&!occupied.includes(c.address))occupied.push(c.address);}
   preview.allowedTargets.push(...candidates.filter(x=>!preview.allowedTargets.includes(x)));preview.occupiedTargets!.push(...occupied.filter(x=>!preview.occupiedTargets!.includes(x)));
   const promptCell=questionColumn>numberColumn&&questionColumn<answerColumn?row.getCell(questionColumn).master:undefined;const prompt=promptCell&&!promptCell.formula&&Number(promptCell.row)===rowNumber?text(promptCell.value).trim().slice(0,4000):'';
   const target=candidates[0]??'',suggestedTarget=!target&&occupied.length===1?occupied[0]:undefined;current.parts.push({...(suggestedTarget?{suggestedTarget,existingAnswer:text(sheet.getCell(suggestedTarget).value).slice(0,120)}:{}),prompt:prompt||undefined,id:randomUUID(),label:partMarker?partMarker[1]:String(current.parts.length+1),sheet:sheet.name,target,merge:target?mergeFor(sheet,target):undefined});
   if(!target)plan.warnings.push(`${sheet.name} 第 ${current.label} 題答案區含既有內容或公式，請用自動修復建議；公式或不明欄位需手動校正或排除此題`);
  });
  if(preview.rows.length)plan.sheets.push(preview);
 }
 requireValue(plan.questions.length>0,'IMPORT_FAILED',422,'找不到題目。請使用「題號」與「作答／答案」欄標題，題號使用數字，題組小題可標（1）（2）。');
 requireValue(plan.questions.length<=limits.questions&&plan.questions.reduce((n,q)=>n+q.parts.length,0)<=limits.parts,'IMPORT_TOO_LARGE',422,'最多 50 題、100 個答案格');
 const labels=new Set<string>();for(const q of plan.questions){if(labels.has(q.label))plan.warnings.push(`題號 ${q.label} 重複，請核對工作表並排除不使用的題目`);labels.add(q.label);}
 return plan;
}
export async function validateMapping(buffer:Buffer,original:Plan,proposed:unknown):Promise<Plan>{
 requireValue(proposed&&typeof proposed==='object'&&Array.isArray((proposed as Plan).questions),'MAPPING_INVALID');
 const {workbook}=await load(buffer);const policy=await parseWorkbook(buffer);const incoming=(proposed as Plan).questions;
 requireValue(incoming.length===original.questions.length,'MAPPING_INVALID',422,'題目結構不可任意改寫');
 const result:Plan={...original,questions:[],warnings:[]};const used=new Set<string>(),labels=new Set<string>();
 for(const old of original.questions){const q=incoming.find(x=>x.id===old.id);requireValue(q&&q.parts?.length===old.parts.length&&typeof q.enabled==='boolean','MAPPING_INVALID');
  if(q.enabled){requireValue(!labels.has(old.label),'MAPPING_INVALID',422,'跨表題號重複，請排除不使用的題目');labels.add(old.label);}
  const parts:Part[]=[];
  for(const part of old.parts){const target=q.parts.find(x=>x.id===part.id);requireValue(target&&typeof target.target==='string'&&typeof target.sheet==='string','MAPPING_INVALID');
   const sheet=workbook.getWorksheet(target.sheet);const a1=target.target.toUpperCase().trim();
   if(!q.enabled){parts.push({...part});continue;}
   requireValue(sheet&&/^[A-Z]{1,3}[1-9]\d{0,6}$/.test(a1),'MAPPING_INVALID',422,'答案格位格式不正確');
   const match=/^([A-Z]+)(\d+)$/.exec(a1)!;const col=[...match[1]].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0);
   requireValue(Number(match[2])<=sheet.rowCount&&col<=sheet.columnCount,'MAPPING_INVALID',422,'答案格超出工作表範圍');
   const cell=sheet.getCell(a1).master;const key=sheet.name+'!'+cell.address;
   const area=policy.sheets.find(x=>x.name===sheet.name),replaceExisting=area?.occupiedTargets?.includes(cell.address)&&!cell.formula&&target.replaceExisting===true;requireValue(area?.allowedTargets.includes(cell.address)&&blank(cell)||replaceExisting,'MAPPING_INVALID',422,'請使用辨識到的答案格；舊答案須勾選只在完成副本覆寫，公式／題目不可覆寫');
   requireValue(!used.has(key),'MAPPING_INVALID',422,'有多個答案指向同一個儲存格或合併範圍');used.add(key);
   const {replaceExisting:_previousConsent,existingAnswer:_previousValue,suggestedTarget:_previousSuggestion,...base}=part;parts.push({...base,sheet:sheet.name,target:cell.address,...(replaceExisting?{replaceExisting:true,existingAnswer:text(cell.value).slice(0,120)}:{}),merge:mergeFor(sheet,cell.address)});
  }result.questions.push({...old,enabled:q.enabled,parts});
 }
 requireValue(result.questions.some(x=>x.enabled),'MAPPING_INVALID',422,'至少保留一題');return result;
}
export async function repairMapping(buffer:Buffer,original:Plan){
 const fresh=await parseWorkbook(buffer);requireValue(fresh.questions.length===original.questions.length,'MAPPING_INVALID',422,'題目結構已改變，請重新匯入');
 let repaired=0,unresolved=0;const used=new Set<string>();
 const questions=fresh.questions.map((q,i)=>{const old=original.questions[i];requireValue(old.label===q.label&&old.parts.length===q.parts.length,'MAPPING_INVALID');return {...q,id:old.id,enabled:old.enabled,parts:q.parts.map((p,j)=>{let target=p.target||p.suggestedTarget||'';const key=p.sheet+'!'+target;if(!target||used.has(key)){target='';if(old.enabled)unresolved++;}else if(old.enabled){used.add(key);repaired++;}return {...p,id:old.parts[j].id,target,replaceExisting:false};})};});
 return {questions,repaired,unresolved};
}
function sheetFiles(files:Map<string,Buffer>):Map<string,string>{
 const rels=new Map<string,string>();for(const m of files.get('xl/_rels/workbook.xml.rels')!.toString().matchAll(/<Relationship\b[^>]*\/?\s*>/g)){const target=attr(m[0],'Target');rels.set(attr(m[0],'Id'),target.startsWith('/')?target.slice(1):posix.normalize('xl/'+target));}
 const out=new Map<string,string>();for(const m of files.get('xl/workbook.xml')!.toString().matchAll(/<sheet\b[^>]*\/?\s*>/g)){out.set(unescapeXML(attr(m[0],'name')),rels.get(attr(m[0],'r:id'))!);}return out;
}
function cellRegex(address:string){return new RegExp('<c\\b(?=[^>]*\\br="'+address+'")([^>]*?)(?:\\s*/>|>[\\s\\S]*?<\\/c>)');}
function xmlText(value:string){return value.replace(/_x[0-9A-Fa-f]{4}_/g,m=>'_x005F_'+m.slice(1)).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g,c=>'_x'+c.charCodeAt(0).toString(16).padStart(4,'0')+'_').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\r/g,'&#13;');}
export async function completeWorkbook(source:Buffer,plan:Plan,answers:Record<string,string>){
 const {files,workbook}=await load(source);const targets=new Map<string,{part:Part;value:string}[]>();
 for(const q of plan.questions.filter(x=>x.enabled))for(const part of q.parts)if(Object.hasOwn(answers,part.id)){const list=targets.get(part.sheet)??[];list.push({part,value:answers[part.id]});targets.set(part.sheet,list);}
 const paths=sheetFiles(files);const output=new Map(files);const changed=new Map<string,string[]>();
 for(const [name,values]of targets){const path=paths.get(name);requireValue(path&&files.has(path),'EXPORT_FAILED',422,'來源工作表對應已失效');let xml=files.get(path)!.toString();const cells:string[]=[];
  for(const {part,value}of values){const expression=cellRegex(part.target);const existing=expression.exec(xml);const attributes=existing?existing[1].replace(/\s+t="[^"]*"/g,''): ` r="${part.target}"`;
   const replacement=`<c${attributes} t="inlineStr"><is><t xml:space="preserve">${xmlText(value)}</t></is></c>`;
   if(existing)xml=xml.replace(expression,()=>replacement);
   else{const row=Number(/\d+$/.exec(part.target)![0]);const rowRe=new RegExp('(<row\\b(?=[^>]*\\br="'+row+'")[^>]*>)([\\s\\S]*?)(<\\/row>)');requireValue(rowRe.test(xml),'EXPORT_FAILED',422,'答案列不存在於來源');xml=xml.replace(rowRe,(_,a,b,c)=>a+b+replacement+c);}
   cells.push(part.target);
  }output.set(path,Buffer.from(xml));changed.set(path,cells);
 }
 // Byte-for-byte preserve every ZIP member except answer values in written worksheet cells.
 for(const [path,old]of files){const cells=changed.get(path);if(!cells)requireValue(old.equals(output.get(path)!),'EXPORT_FAILED');else{let a=old.toString(),b=output.get(path)!.toString();for(const cell of cells){a=a.replace(cellRegex(cell),'');b=b.replace(cellRegex(cell),'');}requireValue(a===b,'EXPORT_FAILED',422,'非答案內容檢查不一致，已停止匯出');}}
 const data:Record<string,Uint8Array>={};for(const [path,value]of output)data[path]=value;
 const buffer=Buffer.from(zipSync(data,{level:6}));const verified=new ExcelJS.Workbook();await verified.xlsx.load(buffer as any);
 for(const [name,values]of targets)for(const {part,value}of values){const c=verified.getWorksheet(name)!.getCell(part.target);requireValue(typeof c.value==='string'&&c.value===value&&!c.formula,'EXPORT_FAILED',422,'答案文字讀回不一致，已停止匯出');requireValue(JSON.stringify(c.style)===JSON.stringify(workbook.getWorksheet(name)!.getCell(part.target).style),'EXPORT_FAILED',422,'答案格格式檢查失敗');}
 return {buffer,written:[...targets.values()].flat().map(x=>x.part.sheet+'!'+x.part.target),hash:digest(buffer)};
}
export function csvText(value:string){return /^[\t\r\n']/.test(value)||/^[\s\uFEFF]*[=+@-]/u.test(value)?"'"+value:value;}
export function csvCell(value:unknown){return '"'+csvText(String(value??'')).replace(/"/g,'""')+'"';}
