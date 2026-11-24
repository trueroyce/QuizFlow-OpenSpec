import {useEffect,useState} from 'react';
import {api} from './client-api';
export function StudentTextControl({s,onDone}:{s:any;onDone:()=>Promise<unknown>}){
 const [show,setShow]=useState(!!s.showText),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>setShow(!!s.showText),[s.roundId,s.showText]);
 return <section className="panel student-text-control"><h2>學生頁題文</h2><p>控制學生作答與結果頁的題目文字，與投影設定分開。調整顯示不會改變模式、答案或順位。</p><label className="check-label"><input type="checkbox" checked={show} disabled={busy} onChange={e=>setShow(e.target.checked)}/>向學生顯示題目文字</label><p className="field-help">有題文時顯示各小題原文；來源無法辨識題文時，顯示題號與參考學習單提示。</p>{error&&<p role="alert" className="banner error">{error}</p>}<button className="secondary" disabled={busy||show===!!s.showText} onClick={async()=>{setBusy(true);setError('');try{await api(`/activities/${s.roundId}/student-display`,'PUT',{showText:show});await onDone();}catch(e){setError((e as Error).message);}finally{setBusy(false);}}}>{busy?'正在儲存…':'儲存學生題文顯示'}</button></section>;
}
