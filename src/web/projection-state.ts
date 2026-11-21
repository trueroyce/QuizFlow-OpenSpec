type ProjectionRound={roundId:string;phase:string;published:boolean};
type ResultRound={roundId:string};
type RevealTicket={roundId:string;version:number};

export function canRevealProjectionResult(current:ProjectionRound|null,result:ResultRound|null){
 return !!(current?.phase==='ENDED'&&current.published&&result?.roundId===current.roundId);
}

export function projectionResultGate(){
 let current:ProjectionRound|null=null,version=0;
 return {
  update(next:ProjectionRound|null){
   const changed=current?.roundId!==next?.roundId||current?.phase!==next?.phase||current?.published!==next?.published;
   if(changed)version++;
   current=next;
   return changed;
  },
  begin():RevealTicket|null{
   return current&&canRevealProjectionResult(current,current)?{roundId:current.roundId,version:++version}:null;
  },
  accepts(ticket:RevealTicket,result:ResultRound){
   return ticket.version===version&&ticket.roundId===result.roundId&&canRevealProjectionResult(current,result);
  },
 };
}
