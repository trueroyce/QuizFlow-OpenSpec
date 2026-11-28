import {ProjectionLive,ProjectionJoin} from './projection-display';
import {useEffect,useRef,useState,type ReactNode} from 'react';
import {canRevealProjectionResult,projectionResultGate} from './projection-state';
import {api} from './client-api';
export function openRound(id:string){window.location.hash='/teacher/'+id;window.location.reload();}
export function RoundNavigation({s}:{s:any}){
 const [rounds,setRounds]=useState<any[]>([]),[error,setError]=useState('');
 useEffect(()=>{api(`/activities/${s.roundId}/rounds`).then(r=>setRounds(r.rounds)).catch(e=>setError(e.message));},[s.roundId,s.phase]);
 return <section className="panel round-navigation"><div className="section-inline"><label>學習單輪次<select aria-label="學習單輪次" value={s.roundId} onChange={e=>openRound(e.target.value)}>{rounds.map(r=><option key={r.id} value={r.id}>第{r.round_number}輪 · {r.phase==='WAITING'?'備課':r.phase==='ACTIVE'?'作答中':r.published?'已公布':'等待判定'}</option>)}</select></label><a className="secondary button" href={`/projection.html?activity=${s.classroomId}`} target="_blank" rel="noreferrer">開啟獨立投影 ↗</a>{s.phase==='ENDED'&&s.published&&<button className="primary" onClick={async()=>{try{openRound((await api(`/activities/${s.roundId}/next-round`,'POST',{})).id);}catch(e){setError((e as Error).message);}}}>準備下一輪學習單 →</button>}</div>{error&&<p role="alert">{error}</p>}<p>第{s.roundNumber}輪 · {s.mode==='correctness'?'正確性模式':'速度模式'}</p><p className="field-help">同一活動碼與組別登入沿用；備課時學生保留上一輪已公布結果，開始下一輪才切換。</p></section>;
}
export function RoundSettings({s,onDone,onDirty}:{s:any;onDone:()=>Promise<unknown>;onDirty?:(dirty:boolean)=>void}){
 const [mode,setMode]=useState(s.mode??'speed'),[show,setShow]=useState(!!s.showText),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const sourceVersion=JSON.stringify([s.sourceName,s.googleSource,(s.plan?.questions??[]).map((q:any)=>q.id)]);
 useEffect(()=>{setMode(s.mode??'speed');setShow(!!s.showText);},[s.roundId,s.mode,s.showText,sourceVersion]);
 const dirty=mode!==s.mode||show!==!!s.showText;
 useEffect(()=>onDirty?.(dirty),[dirty,onDirty]);
 return <section className="panel round-settings"><h2>這一輪的模式與題文</h2><label>作答模式<select value={mode} onChange={e=>setMode(e.target.value)} disabled={busy}><option value="speed">速度模式｜最快有效提交</option><option value="correctness">正確性模式｜收件後教師逐小題判定</option></select></label><label className="check-label"><input type="checkbox" checked={show} onChange={e=>setShow(e.target.checked)} disabled={busy}/>向學生顯示題目文字（匯入後預設顯示，支援Excel與Google Sheets）</label><p className="field-help">開賽後模式鎖定，題文可用「學生頁題文」另外調整顯示。正確性模式公布前只顯示等待；速度模式結束後照舊公開。</p><p role="status">{busy?'正在儲存…':dirty?'有未儲存變更':'設定已儲存'}</p>{error&&<p role="alert" className="banner error">{error}</p>}<button className="secondary" disabled={busy||!dirty} onClick={async()=>{setBusy(true);setError('');try{await api(`/activities/${s.roundId}/settings`,'PUT',{mode,showText:show});await onDone();}catch(e){setError((e as Error).message);}finally{setBusy(false);}}}>手動儲存模式與題文</button><details><summary>預覽學生會看到的題文</summary>{show?(s.plan?.questions??[]).filter((q:any)=>q.enabled).map((q:any)=><div key={q.id}><h3>第{q.label}題</h3>{q.parts.map((p:any)=><p key={p.id}>{q.parts.length>1?`小題 ${p.label}：`:''}{p.prompt??'沒有可辨識題文，學生只看題號。'}</p>)}</div>):<p>未開啟：學生只看題號，不取得隱藏題文。</p>}</details></section>;
}
export function JoinCard({id}:{id:string}){
 const [linkState,setLink]=useState<any>(null),[notice,setNotice]=useState('');
 const link=linkState?.activityId===id?linkState.value:null;
 const linkInput=useRef<HTMLInputElement>(null);
 async function copyLink(){
  try{if(!navigator.clipboard)throw new Error('Clipboard unavailable');await navigator.clipboard.writeText(link.joinUrl);setNotice('加入連結已複製');}
  catch{linkInput.current?.focus();linkInput.current?.select();setNotice('無法自動複製，請手動複製上方已選取的連結。');}
 }
 useEffect(()=>{let alive=true,reading=false;setNotice('');const read=async()=>{if(reading)return;reading=true;try{const value=await api(`/activities/${id}/join-link`);if(alive)setLink({activityId:id,value});}catch(e){if(alive){setLink(null);setNotice((e as Error).message);}}finally{reading=false;}};void read();const timer=setInterval(()=>void read(),3000);return()=>{alive=false;clearInterval(timer);};},[id]);
 return <section className="panel join-card"><h2>QR／連結加入</h2>{link?.qr?<><img src={link.qr} alt="掃碼開啟本活動加入頁" width="200" height="200"/><label>學生加入連結<input ref={linkInput} className="join-url" readOnly value={link.joinUrl}/></label><button className="secondary" onClick={copyLink}>複製同一加入連結</button><p>同一網路可連到教師主機後，仍須輸入組別密碼。</p></>:<p>{link?.reason??'正在讀取加入方式…'}</p>}{notice&&<p role="status">{notice}</p>}</section>;
}
export function RoundReview({s,onDone}:{s:any;onDone:()=>Promise<unknown>}){
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 async function run(fn:()=>Promise<unknown>){setBusy(true);setError('');try{await fn();await onDone();}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 const summary=s.outcome?.summary;
 return <><section className="panel export-summary"><h2>本輪匯出前統計</h2><p>來源範本：{s.sourceName??'尚未匯入'}</p>{summary&&<p>預計回填 {summary.fillCells} 格 · 無人提交 {summary.noSubmissionQuestions} 題 · 有提交但無勝出 {summary.noWinnerQuestions} 題／{summary.noWinnerParts} 個小題 · 尚待確定 {summary.pendingParts} 個小題 · 有效提交 {summary.validSubmissions} 筆</p>}{!s.published&&<p className="banner warning">結果尚未公布，這是判定進度；完成版與CSV下載會等正式公布後開放。</p>}</section>{s.mode==='correctness'&&<section className="panel judging"><h2>{s.published?'判定已鎖定':'逐小題判定與正式公布'}</h2><p>依原始提交順位找第一個答對者，不能跳過較早未判定答案。每個勝出小題計1次。</p>{(s.plan?.questions??s.questions).filter((q:any)=>q.enabled!==false).map((q:any)=><details key={q.id} open><summary>第{q.label}題</summary>{s.results.filter((r:any)=>r.question_id===q.id).map((r:any)=><div className="judgement-row" key={r.id}><h3>{r.group_name} · 原順位 {r.rank}</h3>{q.parts.map((p:any)=>{const judged=s.outcome.decisions[r.id+':'+p.id];return <div key={p.id} className="judgement-part"><p>小題{p.label}：{r.answers[p.id]}</p><span>判定：{judged===undefined?'未判定':judged?'對':'錯'}</span>{!s.published&&<div className="button-row"><button className="secondary" disabled={busy} onClick={()=>run(()=>api(`/activities/${s.roundId}/judgement`,'PUT',{submissionId:r.id,partId:p.id,correct:true}))}>判對</button><button className="secondary" disabled={busy} onClick={()=>run(()=>api(`/activities/${s.roundId}/judgement`,'PUT',{submissionId:r.id,partId:p.id,correct:false}))}>判錯</button></div>}</div>;})}</div>)}</details>)}{!s.published&&<button className="primary" disabled={busy} onClick={()=>run(()=>api(`/activities/${s.roundId}/publish`,'POST',{}))}>正式公布並鎖定判定</button>}{error&&<p role="alert" className="banner error">{error}</p>}</section>}<section className="panel round-review"><h2>按題課後回顧</h2>{(s.outcome?.reviews??[]).map((q:any)=><details key={q.questionId} open><summary>第{q.label}題 · 作答{q.submitted}組／未作答{q.notSubmitted}組</summary>{q.parts.map((p:any)=><p key={p.id}>小題{p.label}{s.mode==='correctness'?`：${p.correct}對／${p.incorrect}錯／${p.unjudged}未判定${p.accuracy!==undefined?` · 答對率${Math.round(p.accuracy*100)}%（分母：${p.denominator}組有效提交）`:' · 尚無完整答對率'}`:'：速度模式不計答對率'}</p>)}</details>)}</section></>;
}
export function Projection({id,renderResults}:{id:string;renderResults:(s:any)=>ReactNode}){
 const [snapshot,setSnapshot]=useState<{id:string;value:any}|null>(null),[result,setResult]=useState<{id:string;value:any}|null>(null),[error,setError]=useState('');
 const gate=useRef(projectionResultGate());
 const state=snapshot?.id===id?snapshot.value:null;
 useEffect(()=>{
  let alive=true,reading=false;
  const read=async()=>{
   if(reading)return;reading=true;
   try{const s=await api(`/activities/${id}/projection`);if(alive){if(gate.current.update(s))setResult(null);setSnapshot({id,value:s});setError('');}}
   catch(e){if(alive)setError((e as Error).message);}
   finally{reading=false;}
  };
  void read();
  const timer=setInterval(()=>void read(),1000);
  return()=>{alive=false;gate.current.update(null);clearInterval(timer);};
 },[id]);
 async function showPublishedResult(){
  const ticket=gate.current.begin();
  if(!ticket)return;
  try{const r=await api(`/activities/${id}/projection?results=true`);if(gate.current.accepts(ticket,r))setResult({id,value:r});}
  catch(e){if(gate.current.accepts(ticket,ticket))setError((e as Error).message);}
 }
 if(!state)return <main className="projection"><h1>課堂投影</h1><p>{error||'正在同步活動階段…'}</p></main>;
 return <main className="projection"><header className="projection-header"><div className="projection-heading"><span>QuizFlow · 第{state.roundNumber}輪</span><h1>{state.phase==='WAITING'?'準備加入':state.phase==='ACTIVE'?'一起思考，自由選題':state.published?'本輪已結束':'收件結束，等待老師公布'}</h1></div><ProjectionJoin state={state}/></header>{error&&<p role="alert">連線中斷，正在恢復；目前畫面可能不是最新狀態。</p>}{state.phase==='WAITING'?<><ol><li>開啟加入頁並輸入活動碼</li><li>選自己的組別</li><li>輸入老師提供的組別密碼</li></ol></>:state.phase==='ACTIVE'?<p>所有題目已開放。請與組員討論，填妥整題再送出。</p>:<p>{state.published?'老師可選擇切換到本輪結果。':'請稍候，勝出與判定尚未公布；原始答案依教師投影設定顯示。'}</p>}{!error&&<ProjectionLive state={state}/>} {!error&&canRevealProjectionResult(state,state)&&<button className="primary" onClick={showPublishedResult}>手動顯示已公布結果</button>}{!error&&result?.id===id&&canRevealProjectionResult(state,result.value)&&<>{!state.projectionOptions?.showAnswers&&<p>結果已公布；學生原始答案依教師設定隱藏。</p>}{renderResults(result.value)}</>}</main>;
}
