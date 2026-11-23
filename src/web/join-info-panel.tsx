import {useState} from 'react';
import {api} from './client-api';
import {JoinCard} from './nine-items';
import {studentEntryUrl} from '../shared/student-entry';
export function JoinInfoPanel({activityId}:{activityId:string}){
 const [join,setJoin]=useState<any>(null),[expanded,setExpanded]=useState(false),[shown,setShown]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 async function toggle(){if(expanded){setExpanded(false);setShown(false);return;}setBusy(true);setError('');try{setJoin(await api(`/activities/${activityId}/join-info`));setExpanded(true);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 async function copy(value:string){setNotice('');try{await navigator.clipboard.writeText(value);setNotice('已複製');}catch{setNotice('無法自動複製，請顯示後手動選取文字複製。');}}
 return <div className="workspace-join"><button className="secondary" disabled={busy} onClick={toggle} aria-expanded={expanded}>{busy?'讀取加入資訊…':expanded?'收合組別加入資訊':'組別加入資訊'}</button>{error&&<p className="banner error" role="alert">{error}</p>}{expanded&&join&&<section aria-label="本活動組別加入資訊"><h3>組別加入資訊</h3><p>在此分發組別密碼與加入連結，不必進入活動管理頁。</p><div className="join-info"><div className="section-inline"><span>活動碼 <b>{join.code}</b></span><button className="text-button" onClick={()=>setShown(!shown)}>{shown?'隱藏密碼':'顯示密碼'}</button></div>{join.groups.map((g:any,i:number)=><div className="group-credential" key={g.id}><b>{g.name}</b><code>{shown?g.password:'••••••••••••'}</code><button className="text-button" onClick={()=>copy(g.password)}>複製密碼</button><a target="_blank" rel="noopener noreferrer" href={studentEntryUrl(window.location.origin,join.classroomId??activityId,join.code,g.name,i)}>學生入口 ↗</a></div>)}</div><p className="field-help">本機教師入口開出的學生分頁，依活動與組別隔離登入；教師、A組與B組可使用同一瀏覽器。手機請用下方區網QR，仍須輸入組別密碼。若從區網網址測多組，請使用不同裝置或瀏覽器設定檔。</p>{notice&&<p role="status">{notice}</p>}<JoinCard id={activityId}/></section>}</div>;
}
