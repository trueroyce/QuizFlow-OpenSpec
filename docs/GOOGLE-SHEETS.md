# 原生 Google Sheets 本機整合

本機程式已實作，真實Google單題／題組完成版及移位多表／回覆遺失查證已執行；完整故障矩陣與使用者人工覆核尚未完成。詳[真實證據](verification/GOOGLE-LIVE-2026-11-07.md)。這份是本組操作說明，不改共同FR／DEC或替代組長核定。公開網址匯入仍是Excel fallback；只有下列選檔器流程是原生來源。

## 交付與驗收邊界（2026-11-21）

EXT-01的課程要求已釐清：原生線上Google Sheets匯入與線上回填，不能用.xlsx替代。歷史共同快照仍如實保留11/17的決議。OpenSpec目前的線上回填目標是從凍結快照建立的另一份原生Google Sheets完成副本；原件和快照不寫答案。EXT-02仍待確認：助教是否允許這個方式取代「更新同一份原始試算表」；請勿把完成副本描述成原件回填。上方11/07證據屬當時的版本，不表示最終版已完成真實Google再驗證。

## 一次性設定

在Chrome開啟 http://127.0.0.1:5173/#/teacher 。教師首頁的「Google Sheets 連結」展開設定，可選取網頁OAuth JSON並填Picker API key及同專案編號。不要把JSON、secret、token貼進聊天或提交Git。加密設定與token存本機資料庫，金鑰在Git外的QF_DATA_DIR；不沿用助理Google Drive connector。

在Google Cloud選用專用專案，啟用Google Drive API、Google Sheets API、Google Picker API。設定Google Auth Platform的應用名稱／測試使用者，OAuth client type選Web application。預設callback精確為 http://127.0.0.1:3000/api/google/callback ；JavaScript origins為 http://127.0.0.1:5173 與 http://127.0.0.1:3000 ，換埠時以畫面顯示為準。API key限制對應本機網站referrers（含路徑萬用）、https://docs.google.com/* 與Picker API；官方Picker在docs.google.com iframe中執行，漏掉該來源會出現developer key invalid。OAuth JavaScript origins仍只登記本機網站，不把docs.google.com加進OAuth origins。網頁用戶端、key、project number須同專案。

建立OAuth用戶端／持續憑證與新存取grant需要當次授權；本輪已依授權建立專用Web client與受限Picker key，帳號grant仍待本人在Google提示及權限頁確認。使用者最後完成Google登入與同意逐檔drive.file權限。設定用戶端不等於已同意檔案存取。Google未驗證應用若出現警告，先確認Cloud測試設定，不繞過瀏覽器安全警告。

## 正常操作

1. 教師首頁連結Google，回來確認顯示已連結。
2. WAITING活動選「原生Google Sheets」，透過官方Picker依序選原生學習單與可新增的未公開輸出資料夾。選取會依drive.file讓這個產品存取指定項目，副本沿用資料夾既有共享權限。
3. 建立完整工作簿snapshot，讀回核對後才啟用來源。再用既有預覽調整動態mapping、確認、開賽。Google檔案ID不供學生取得。
4. 按正常產品流程取得實際winner並結束。按「建立／驗證Google答案完成版」，從同一snapshot複製另一本completed；只寫winner的確認目標格，使用stringValue與userEnteredValue field mask。
5. 只有整本讀回驗證通過才顯示開啟連結。原件與snapshot不寫答案。snapshot若被人外部修改會拒絕輸出，所謂凍結是應用不可寫與指紋保護，不是更改Google檔案ACL。

## 故障與支援範圍

pending／unknown來源阻止換表、確認與開賽；按重新查證。copy回覆遺失按操作UUID appProperties找既存副本，不能確定唯一副本就維持unknown，不盲目重建。已知完成版回覆遺失先讀回；符合預期就直接驗證，只有已知副本完全仍等於snapshot時才可安全重試相同寫入。非目標格或格式外部變動會停止，不自動覆蓋。failed snapshot請重新選來源或資料夾建立新操作；不要在unknown時反覆建新活動／副本。移除本機連結不等於Google帳號端撤銷grant，可在Google帳號的第三方連結管理中另行撤銷。

目前保守支援最多20張一般GRID表、最多20萬個API回傳儲存格及50MiB回應；不接受圖表、slicer、Tables、developerMetadata、資料來源／pivot／smart-chip等未驗證物件。完整Drive copy保留工作簿；本機暫轉xlsx只用於既有題目解析，並非原生輸出重建。指紋比較所有tab／named ranges、合併、欄列／格式／條件格式／validation／note及全部userEnteredValue，包括未作答格與非目標公式；忽略Google產生的副本ID與計算後值。實際Google copy正規化、保真及開表仍待實測，不承諾任意複雜工作簿皆支援。

## 驗證邊界

tests/google.test.ts涵蓋真實PostgreSQL產品流程、合成官方單題／題組結構、兩組winner、changed sheetId、unknown、429／403、共享拒絕、跨角色拒絕、state重放／過期／session、取消授權競態、token加密／刷新。Google HTTP transport是模擬，未拿真實帳號授權，也未建立或修改任何真實Google學習單。

待Cloud設定與當次grant後，用兩份受控原生範例與非公開資料夾執行GS-F01～07，保存去敏ID與前後指紋、讀回差異及Google實際權限／unknown紀錄；GS-F08另從完整teacher＋A1/A2＋B1活動產生真實winner，並保留人工開表證據。未完成前不勾原生任務，不關閉EXT，不Sync／Archive。

官方設計參考：[逐檔scope](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)、[Google Picker](https://developers.google.com/workspace/drive/picker/guides/overview)、[Web OAuth](https://developers.google.com/identity/protocols/oauth2/web-server)、[整本copy](https://developers.google.com/workspace/drive/api/reference/rest/v3/files/copy)、[UpdateCells](https://developers.google.com/workspace/sheets/api/reference/rest/v4/spreadsheets/request#updatecellsrequest)。

## 本輪追加修正

新增004_google_session_cleanup migration，OAuth state隨教師session刪除而cascade失效，避免進行過授權流程的教師無法登出；callback不能在登出後完成grant。另測同requestId並發只copy一次、不同來源重用requestId拒絕、Google503可能已copy與多副本歧義保持unknown，以及跨owner／學生／Origin在Google外部呼叫前拒絕。

原生Sheets活動請使用「前往Google完成版」及下方「建立／驗證Google答案完成版」。解析用Excel中介檔未保留Google完整格式，因此不提供Excel下載，後端回422／GOOGLE_NATIVE_EXPORT；Excel來源活動維持原本Excel完成版流程。
