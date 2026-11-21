import type pg from 'pg';
import type {Plan} from './workbook.js';
import {requireValue} from './security.js';
export type ResultRow={id:string;question_id:string;group_id:string;group_name:string;answers:Record<string,string>;rank:number;event_seq?:number;accepted_at?:unknown};
export type Winner={questionId:string;partId:string;groupId:string;answer:string;rank:number};
export function calculateOutcome(plan:Plan|null,rows:ResultRow[],judgements:{submission_id:string;part_id:string;correct:boolean}[],mode:string,groupCount:number){
 const decisions=new Map(judgements.map(j=>[j.submission_id+':'+j.part_id,j.correct]));
 const winners:Winner[]=[],reviews:any[]=[];let pending=0,noSubmission=0,noWinnerQuestions=0,noWinnerParts=0;
 const scores:Record<string,number>={};
 for(const q of plan?.questions.filter(q=>q.enabled)??[]){
  const submitted=rows.filter(r=>r.question_id===q.id).sort((a,b)=>a.rank-b.rank);if(!submitted.length)noSubmission++;
  const parts=q.parts.map(p=>{
   let winner:ResultRow|undefined,settled=true;
   if(mode==='speed')winner=submitted[0];
   else for(const r of submitted){const decision=decisions.get(r.id+':'+p.id);if(decision===undefined){settled=false;break;}if(decision){winner=r;break;}}
   if(!settled)pending++;else if(submitted.length&&!winner)noWinnerParts++;
   if(winner){winners.push({questionId:q.id,partId:p.id,groupId:winner.group_id,answer:winner.answers[p.id],rank:winner.rank});if(mode==='correctness')scores[winner.group_id]=(scores[winner.group_id]??0)+1;}
   const correct=submitted.filter(r=>decisions.get(r.id+':'+p.id)===true).length,incorrect=submitted.filter(r=>decisions.get(r.id+':'+p.id)===false).length,unjudged=submitted.length-correct-incorrect;
   return {id:p.id,label:p.label,settled,winnerGroupId:winner?.group_id,...(mode==='correctness'?{correct,incorrect,unjudged,...(submitted.length>0&&unjudged===0?{accuracy:correct/submitted.length,denominator:submitted.length}:{})}:{})};
  });
  if(mode==='speed'&&submitted[0])scores[submitted[0].group_id]=(scores[submitted[0].group_id]??0)+1;
  if(submitted.length&&parts.every(p=>p.settled&&!p.winnerGroupId))noWinnerQuestions++;
  reviews.push({questionId:q.id,label:q.label,submitted:submitted.length,notSubmitted:Math.max(0,groupCount-submitted.length),parts});
 }
 return {winners,scores,reviews,summary:{fillCells:winners.length,noSubmissionQuestions:noSubmission,noWinnerQuestions,noWinnerParts,pendingParts:pending,validSubmissions:rows.length},decisions:Object.fromEntries(decisions)};
}
export async function outcomeFor(db:pg.Pool|pg.PoolClient,a:any){
 const rows=(await db.query('SELECT s.*,g.name AS group_name FROM submissions s JOIN activity_groups g ON g.id=s.group_id WHERE s.activity_id=$1 ORDER BY s.question_id,s.rank',[a.id])).rows;
 const decisions=(await db.query('SELECT j.* FROM judgements j JOIN submissions s ON s.id=j.submission_id WHERE s.activity_id=$1',[a.id])).rows;
 const count=(await db.query('SELECT count(*)::int n FROM activity_groups WHERE activity_id=$1',[a.class_id??a.id])).rows[0].n;
 const outcome=calculateOutcome(a.plan,rows,decisions,a.mode??'speed',count);
 if(a.published_result){outcome.winners=a.published_result.winners;outcome.scores=a.published_result.scores;}
 return {rows,outcome};
}
export function finalAnswers(a:any,outcome:ReturnType<typeof calculateOutcome>){requireValue(a.phase==='ENDED'&&(a.mode!=='correctness'||a.published),'RESULTS_UNPUBLISHED',409,'教師正式公布後才提供完成版與明細');return Object.fromEntries(outcome.winners.map(w=>[w.partId,w.answer]));}
