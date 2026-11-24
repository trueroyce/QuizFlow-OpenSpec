export type ProjectionOptions={showQuestions:boolean;showSubmissions:boolean;showAnswers:boolean;questionId:string|null};
export function projectionOptions(value:any):ProjectionOptions{
 return {showQuestions:value?.showQuestions===true,showSubmissions:value?.showSubmissions===true,showAnswers:value?.showAnswers===true&&value?.showSubmissions===true,questionId:typeof value?.questionId==='string'?value.questionId:null};
}
