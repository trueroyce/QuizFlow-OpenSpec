type ProjectionRound={roundId:string;phase:string;published:boolean;displayKey?:string};
type ResultRound={roundId:string;displayKey?:string};
type RevealTicket={roundId:string;version:number;displayKey?:string};

export function canRevealProjectionResult(current:ProjectionRound|null,result:ResultRound|null){
 return !!(current?.phase==='ENDED'&&current.published&&result?.roundId===current.roundId&&result?.displayKey===current.displayKey);
}

export function projectionResultGate(){
 let current:ProjectionRound|null=null,version=0;
 return {
  update(next:ProjectionRound|null){
   const changed=current?.roundId!==next?.roundId||current?.phase!==next?.phase||current?.published!==next?.published||current?.displayKey!==next?.displayKey;
   if(changed)version++;
   current=next;
   return changed;
  },
  begin():RevealTicket|null{
   return current&&canRevealProjectionResult(current,current)?{roundId:current.roundId,version:++version,displayKey:current.displayKey}:null;
  },
  accepts(ticket:RevealTicket,result:ResultRound){
   return ticket.version===version&&ticket.roundId===result.roundId&&canRevealProjectionResult(current,result);
  },
 };
}
