const isolatedHost=/^qf-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}-g(?:[1-9]|1[0-9]|20)\.localhost$/;
export function isLocalStudentHost(host:string){return isolatedHost.test(host);}
export function studentEntryUrl(origin:string,classroomId:string,code:string,groupName:string,index:number){
 const url=new URL(origin);
 if(url.hostname==='127.0.0.1'||url.hostname==='localhost'||url.hostname.endsWith('.localhost')){
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(classroomId)||!Number.isInteger(index)||index<0||index>=20)throw new Error('活動或組別入口資料不正確，請重新載入加入資訊。');
  url.hostname=`qf-${classroomId}-g${index+1}.localhost`;
 }
 url.pathname='/';url.search='';url.searchParams.set('code',code);url.searchParams.set('group',groupName);url.hash='/join';return url.href;
}
