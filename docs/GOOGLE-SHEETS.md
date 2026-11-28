# 原生 Google Sheets 本機整合

本指南說明如何在教師工作台連結Google帳號、從雲端硬碟選取學習單，並在課後寫回原試算表或另存線上完成副本。要使用這個流程，請使用Google選檔器，不使用公開網址匯入或上傳Excel。

## 交付與驗收邊界

EXT-01的課程要求已釐清：原生線上Google Sheets匯入與線上回填，不能用.xlsx替代。歷史共同快照仍如實保留11/17的決議。OpenSpec現提供直接寫回匯入時選取的原試算表，並保留可選的另存完成副本。快照不寫答案。只有「寫回原Google Sheets」會更新同一份試算表。上方11/07證據屬當時的版本，不表示最終版已完成真實Google再驗證。

## 一次性設定

在Chrome開啟 http://127.0.0.1:5173/#/teacher 。教師首頁的「Google Sheets 連結」展開設定，可選取網頁OAuth JSON並填Picker API key及同專案編號。不要把JSON、secret、token貼進聊天或提交Git。加密設定與token存本機資料庫，金鑰在Git外的QF_DATA_DIR；不沿用助理Google Drive connector。

在Google Cloud選用專用專案，啟用Google Drive API、Google Sheets API、Google Picker API。設定Google Auth Platform的應用名稱／測試使用者，OAuth client type選Web application。預設callback精確為 http://127.0.0.1:3000/api/google/callback ；JavaScript origins為 http://127.0.0.1:5173 與 http://127.0.0.1:3000 ，換埠時以畫面顯示為準。API key限制對應本機網站referrers（含路徑萬用）、https://docs.google.com/* 與Picker API；官方Picker在docs.google.com iframe中執行，漏掉該來源會出現developer key invalid。OAuth JavaScript origins仍只登記本機網站，不把docs.google.com加進OAuth origins。網頁用戶端、key、project number須同專案。

回到教師頁後展開「首次設定：準備Google Cloud用戶端」，選取OAuth JSON、填入兩項Google Cloud設定，按「儲存設定並準備重新連結」，再按「連結我的Google帳號」。確認登入的帳號是Google Cloud專案的測試使用者，並在Google畫面檢查同意範圍。授權僅用於在選檔器中選取的檔案與資料夾。

## 正常操作

1. 教師首頁連結Google，回來確認顯示已連結。
2. 開始搶答前，展開「原生Google Sheets：選取學習單與輸出資料夾」，按「選擇Google學習單」，再按「從雲端主資料夾選取輸出位置」。請選你能新增檔案的非公開資料夾，副本會沿用該資料夾的共用權限。
3. 按「建立來源快照並匯入」。在預覽中核對並確認答案格後，再開始搶答。
4. 結束搶答後，在結果區按「前往Google Sheets匯出」，再按「寫回原Google Sheets」並確認。正確性模式請先完成判定並公布。請使用有原表編輯權的帳號，並先確認沒有人正在編輯原表。
5. 看到「已讀回驗證」後，按「在Google Sheets開啟」核對勝出答案。連結會開啟匯入時選取的同一份試算表。若要保留原表不動，請改按「另存Google答案完成副本」，連結會指向新檔。

## 故障與支援範圍

原表若自匯入後已有變更，寫回會停止，不覆蓋現有內容。此時可從來源快照另存完成副本；若要以已變更的表格另開活動，請重新匯入。原表寫入回覆不明時先按「重新查證」，系統會先讀回，已符合預期就不重寫。

pending／unknown來源阻止換表、確認與開賽；按重新查證。copy回覆遺失按操作UUID appProperties找既存副本，不能確定唯一副本就維持unknown，不盲目重建。已知完成版回覆遺失先讀回；符合預期就直接驗證，只有已知副本完全仍等於snapshot時才可安全重試相同寫入。非目標格或格式外部變動會停止，不自動覆蓋。failed snapshot請重新選來源或資料夾建立新操作；不要在unknown時反覆建新活動／副本。移除本機連結不等於Google帳號端撤銷grant，可在Google帳號的第三方連結管理中另行撤銷。

目前保守支援最多20張一般GRID表、最多20萬個API回傳儲存格及50MiB回應；不接受圖表、slicer、Tables、developerMetadata、資料來源／pivot／smart-chip等未驗證物件。完整Drive copy保留工作簿；本機暫轉xlsx只用於既有題目解析，並非原生輸出重建。指紋比較所有tab／named ranges、合併、欄列／格式／條件格式／validation／note及全部userEnteredValue，包括未作答格與非目標公式；忽略Google產生的副本ID與計算後值。歷史驗證曾以受控樣本開表核對；最終版尚未以所有上述物件重驗，勿以自訂複雜工作簿取代已支援的學習單格式。

## 驗證邊界

tests/google.test.ts涵蓋真實PostgreSQL產品流程、合成官方單題／題組結構、兩組winner、changed sheetId、unknown、429／403、共享拒絕、跨角色拒絕、state重放／過期／session、取消授權競態、token加密／刷新。Google HTTP transport是模擬，未拿真實帳號授權，也未建立或修改任何真實Google學習單。

待Cloud設定與當次grant後，用兩份受控原生範例與非公開資料夾執行GS-F01～07，保存去敏ID與前後指紋、讀回差異及Google實際權限／unknown紀錄；GS-F08另從完整teacher＋A1/A2＋B1活動產生真實winner，並保留人工開表證據。未完成前不勾原生任務，不關閉EXT，不Sync／Archive。

官方設計參考：[逐檔scope](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)、[Google Picker](https://developers.google.com/workspace/drive/picker/guides/overview)、[Web OAuth](https://developers.google.com/identity/protocols/oauth2/web-server)、[整本copy](https://developers.google.com/workspace/drive/api/reference/rest/v3/files/copy)、[UpdateCells](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets/request#updatecellsrequest)。

## 本輪追加修正

新增004_google_session_cleanup migration，OAuth state隨教師session刪除而cascade失效，避免進行過授權流程的教師無法登出；callback不能在登出後完成grant。另測同requestId並發只copy一次、不同來源重用requestId拒絕、Google503可能已copy與多副本歧義保持unknown，以及跨owner／學生／Origin在Google外部呼叫前拒絕。

原生Sheets活動請使用「前往Google完成版」及下方「建立／驗證Google答案完成版」。解析用Excel中介檔未保留Google完整格式，因此不提供Excel下載，後端回422／GOOGLE_NATIVE_EXPORT；Excel來源活動維持原本Excel完成版流程。
