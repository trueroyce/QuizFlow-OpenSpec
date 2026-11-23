import type {ReactNode} from 'react';

export function ReviewAndStart({children,confirmed,busy,offline,settingsDirty,mappingDirty,onStart}:{children:ReactNode;confirmed:boolean;busy:boolean;offline:boolean;settingsDirty:boolean;mappingDirty:boolean;onStart:()=>unknown}){
 const reasons=[
  ...(!confirmed?['請先匯入學習單，核對並確認上方答案映射。']:[]),
  ...(settingsDirty?['模式或題文有未儲存變更，請先按「手動儲存模式與題文」。']:[]),
  ...(mappingDirty?['答案格有未儲存變更，請先按「確認這份答案映射」。']:[]),
  ...(offline?['連線尚未恢復，請等待活動同步完成。']:[]),
  ...(busy?['正在處理上一個操作，請稍候。']:[])
 ];
 return <>{children}<section className="panel start-box" aria-label="確認後開始活動"><h2>題目與答案格都看過了嗎？</h2><p role="status">{reasons.length?reasons.join(' '):'答案映射與設定已儲存，可以開始並同時開放所有題目。'}</p><button className="primary full" disabled={reasons.length>0} onClick={onStart}>開始全部題目 →</button></section></>;
}
