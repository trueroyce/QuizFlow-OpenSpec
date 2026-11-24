# 投影持續顯示加入資訊｜2026-11-24

使用者要求ACTIVE題目投影也呈現QR、加入連結及活動碼。先pull main（Already up to date），接續PR #14。

ProjectionJoin放入header，WAITING／ACTIVE顯示、ENDED隱藏。桌面sticky、窄畫面上下排且不固定，保留題目網格原寬。沿用projection公開DTO，不讀含密碼的join-info，不改Google或LAN設定、資料庫、提交、活動階段。QR只含班級活動碼，仍需組別密碼。無LAN顯示活動碼與原因，不製造QR或連結。

驗證：相關projection/recovery-ui/nine-items共26/26通過；TypeScript與Vite build通過。API測試含進行中／換輪保留班級加入碼、QR、連結，沒有密碼；DOM直接掛載Projection確認ACTIVE題文與QR同時呈現、隱藏答案仍不顯示，並測WAITING、無LAN與ENDED。

實際瀏覽器合成活動確認六題三欄完整題文與右上QR／活動碼／連結同時可見；既有合成答案未新增或更改。證據保存在本機「投影題目與QR加入資訊_合成驗證_2026-11-24.jpg」。隔離預覽5174已停止，未操作真活動、未宣稱實體手機掃碼驗收。

部署只需同步前端並重新整理投影；本次無後端變更，不需重啟或中斷現有活動。正式同步後補記。

正式前端已同步功能commit 98a07e1，Ready PR https://github.com/trueroyce/QuizFlow-OpenSpec/pull/15 。原5173服務持續運作，未停止／重啟、未更改任何活動資料或Google／LAN設定。請重新整理投影頁套用新header。
