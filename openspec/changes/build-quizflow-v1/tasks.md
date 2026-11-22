# QuizFlow｜實作待辦

**已完成可操作的本機 .xlsx 產品切片；1.4、2.4、4.2 已完成，其餘 checkbox 依原任務完整驗收門檻保守保留。** 實際證據見docs/verification/ENVIRONMENT-1.4.md；checkbox表示驗證後的實作進度，不表示文件生成進度。每個task自帶測試／文件證據；技術細節調整不得改47 FR及DEC。A/B是建議分工角色，未指派真實人名。

## 1. 共同基線與環境（11/04–11/06）

- [ ] 1.1 A/B共同審核v1.3含§15–16、47 FR、DEC及P1；驗證：兩組parity表引用同版本與完整差異紀錄，無歷史ID混用。
- [ ] 1.2 由獲授權課程聯絡人確認EXT-01/02、時區及Google表單入口；驗證：保存原始公告／答覆與具體輸出要求，不以本文件推斷關閉；未確認列BLOCKED。
- [ ] 1.3 兩組核定SHARED-LIMITS和trim字元集合，指派owner；驗證：QF-S10有相同邊界與雙方確認紀錄。
- [x] 1.4 A建立可重現工具環境、鎖定版本與秘密範例；驗證：乾淨checkout能依README啟動服務／DB，測試seed不含真憑證，記錄實際版本；不得把此草案當已啟動。

  2026-11-22 補充：Windows 新啟動器與 macOS 共用入口、中文路徑的本機套件／資料隔離、環境預檢、README 交接；證據見 [本輪環境驗證](../../../docs/verification/LOCAL-LAUNCHER-2026-11-22.md)。保留原驗收門檻；不擴大業務 FR／QF 通過範圍。

- [ ] 1.5 A/B [PREPARATION] 只做Sheets來源、最小權限、快照／映射／完成版與證據契約文件盤點；依賴：1.1；驗證：common/SHEETS-FEASIBILITY.md、官方樣本oracle及GS-F01～08待測清單完整。既有連線唯讀與產品OAuth分開，不寫產品程式、不copy/write、不建立憑證。

## 2. 身份與活動最小切片（11/06–11/09；依賴1.1、1.3、1.4）

- [ ] 2.1 A建立活動／組別schema與恰好N組的原子建立；驗證：QF-M01-01含上下限、失敗rollback，文件說明建立狀態及teacher owner。
- [ ] 2.2 A實作活動碼＋組密碼驗證、可理解錯誤及核定rate limit；驗證：QF-M01-02/08、QF-H09，記錄錯誤code但不記秘密。
- [ ] 2.3 A/B完成成員session、同組多裝置、ACTIVE晚加入及ENDED既有成員恢復；驗證：QF-M01-03/06/07、QF-M06-01、QF-S04、QF-H18包含join/end兩種barrier順序與無新session驗證，更新加入／重連說明。
- [x] 2.4 A為每個教師端點及下載做角色＋owner權限、CSRF／Origin檢查；驗證：QF-M01-04、QF-M05-05、QF-H07矩陣逐格附證據，README區分隔離browser contexts。
- [ ] 2.5 A保護組密碼hash、教師專用顯示副本與管理bootstrap；驗證：QF-M01-05、QF-H09掃描程式／日誌／回應／文件無秘密，寫出本機啟動與憑證安全說明。

## 3. 先做高風險工作簿切片（11/06–11/12；依賴1.1、1.3；B與2平行）

- [ ] 3.1 B取得官方單題來源及受控fixture，保存.xlsx hash或原生canonical結構指紋，建立來源快照／題目／子題模型；驗證：QF-M02-01/02實際6題6格，無題數常數，記錄來源與格式限制。
- [ ] 3.2 B實作動態候選辨識、穩定ID、多sheet及merge anchor；驗證：QF-M02-03/04、QF-S05/06、QF-H10/11，用未知移位變體oracle而非自身輸出核對。
- [ ] 3.3 B實作預覽、warning、人工校正及缺漏／越界／非答案／重疊檢查；驗證：QF-M02-05/06、QF-H12，附校正前後mapping與教師操作說明。
- [ ] 3.4 A/B以活動交易序列保護確認、開始及mapping凍結；驗證：QF-M02-07、QF-M05-02、QF-H13兩種交錯，未確認不可開賽。
- [ ] 3.5 B處理損毀／不支援／超限匯入與暫存清理；驗證：QF-M02-10、QF-H15邊界及無副作用，將實際支援格式寫入README。

- [ ] 3.6 A/B 在明確實作授權、工具環境與安全來源／映射設計就緒後做真實原生Sheets最小spike；依賴：1.4、1.5、3.1、3.2、3.3，與身份切片平行；驗證：GS-F01～07，以受控合成winner完成完整snapshot凍結→動態mapping→另建completed副本→RAW／stringValue寫入→讀回，測原件保護、保真、權限、unknown先查再重試。新增OAuth／持續憑證須當次授權，無權不繞過；固定fixture不算GS-F08。

## 4. 公平搶答交易切片（11/09–11/15；依賴2.1–2.4、3.4）

- [ ] 4.1 A完成全題同時開放及ACTIVE／身份／完整性／未知key驗證；驗證：QF-M03-01/02、QF-S01/02、共享trim/Unicode邊界，無效請求不占位，更新API契約。
- [x] 4.2 A實作Activity row lock、submission/rank唯一約束和不可覆寫重送；驗證：QF-M03-04/05/06、QF-H01/02真DB多連線多輪測試，保存權威序列查詢與失敗診斷。
- [ ] 4.3 A將結束事件與提交放同序列；驗證：QF-M03-07、QF-H03/04涵蓋兩種先後、rollback、重複結束與不可重開，記錄線性化語意。

## 5. P0結果與完成版（11/12–11/17；依賴3、4）

- [ ] 5.1 B以確認mapping＋最終winner寫來源副本，驗證後提供完成版；原生路徑另依賴3.6，從同一snapshot產completed副本且禁止寫original/snapshot；驗證：GS-F03～07與QF-M02-08/09、QF-M07-04、QF-H14/16/17，原件hash／canonical指紋不變、非目標語意diff及人工Sheets/Excel開啟，公開支援限制。
- [ ] 5.2 A/B實作教師完整紀錄、學生ENDED結果、無提交無winner；驗證：QF-M07-01/02/03、QF-H08，rank不由UI重算，更新結果語意及最快≠正確說明。

## 6. 同步與兩端完整體驗（11/12–11/18；依賴2、4；與5平行）

- [ ] 6.1 A/B建scoped snapshot及一致讀取、teacher/member DTO與不洩漏ETag；驗證：QF-M04-01/02、QF-M06-04、QF-H08，B提交不改A可見進度，測本機p95並記環境。
- [ ] 6.2 A/B處理離線未知、server已commit但回覆丟失、重連先查與舊ACTIVE頁面；驗證：QF-M04-03/04/05、QF-H05/18，各分支有網路與DB證據，更新使用者錯誤說明。
- [ ] 6.3 B完成教師建組分發、映射操作、全組監控、結束二次確認；驗證：QF-M05-01/03/04，取消不結束，計數只含有效提交，附人工操作紀錄。
- [ ] 6.4 B完成學生手機選題、唯讀已答、完整性及結果畫面；驗證：QF-M06-02/03/05、QF-H20的P0部分，360px／鍵盤／長文可讀，狀態不只靠顏色。

## 7. 共同P1目標（11/18–11/23；P0可靠後，仍保留全部目標）

- [ ] 7.1 A/B完成題組解析與全小題單筆提交／回填；驗證：QF-M03-03、QF-S03、QF-H06及官方4題6格，更新題組語意與展示資料，不拆成6題。
- [ ] 7.2 B完成CSV全部有效提交明細與安全文字處理；驗證：QF-M07-05、QF-H17的CSV分支，與畫面／DB雙向核對及安全表示說明。
- [ ] 7.3 B完成勝出／有效參與摘要與可略過揭曉；驗證：QF-M07-06/07、QF-H19/20，不能標答對率、不能阻擋P0結果或匯出，尊重減少動態。
- [ ] 7.4 A/B完成受支援Google Sheets URL adapter、權限錯誤與選定原生完成版整合；依賴：3.6、5.1及P0可靠；驗證：QF-P1-URL01/02/03，無任意URL抓取或擅自擴權，來源快照與限制有文件；此功能仍P1，讀取成功不足以完成，需整合GS-F01～07證據且不自行關閉EXT-01／02。

## 8. 跨功能驗證與交付（11/23–11/29；依賴全部已選功能）

- [ ] 8.1 A/B於乾淨環境跑全套自動化及人工完整teacher＋A1/A2＋B1流程；驗證：GS-F08必須依完整產品（5.1、6.3、6.4、7.4及相關正式流程）用真實活動winner，不能以3.6固定fixture替代；93項證據表填實際PASS/FAIL/BLOCKED/NOT_RUN、commit與去敏連結，任何缺測明示。
- [ ] 8.2 兩組交換相同fixture／oracle做黑箱parity審查；驗證：QF-DEL01、docs/PARITY每列相同範圍／限制／結果，差異有共同修訂而非單組更動。
- [ ] 8.3 A/B審查文件、程式、測試與Demo一致，核對OpenSpec四類產物；驗證：QF-DEL02、完整47 FR追溯與官方CLI strict實際輸出，不能以靜態自製檢查替代CLI。
- [ ] 8.4 A/B記錄AI對話、人工驗證、分工／貢獻與branch/PR協作證據；驗證：評量表每欄可回答且有真實紀錄，不虛構使用工具或PR歷程。
- [ ] 8.5 各組錄製並人工核對≤5分鐘影片與可讀repo；驗證：QF-DEL04時間、teacher＋至少兩組、匯入校正／作答／結束／回填／P1及秘密遮罩，連結可開。
- [ ] 8.6 課程聯絡人於核實時區的截止前提交Google表單；驗證：QF-DEL05收件確認及實際提交時間，僅有repo／影片不算繳交。

## Workflow follow-up

- 完成實作、實際測試與共同審查後才同步／archive change，保留完整歷史。
- 未獲授權的GitHub建立／push、公開影片、外部寄信或表單提交不能因列在tasks就自行執行。
- 發現規格誤差先修相關artifact及共同baseline；所有受影響測試與文件重跑／重查。

## 2026-11-06 本機產品進度

使用者已明確授權繼續實作與分段 push。本輪已完成 2.x 的身分／活動主要路徑、3.1–3.5 的 xlsx 匯入／校正、4.x 交易、5.x 的 xlsx 回填與結果、6.x 兩端 UI、7.1 題組、7.2 CSV、7.3 摘要的主要程式。自動測試與瀏覽器操作見 `docs/verification/PRODUCT-LOCAL.md`。

保留 checkbox 的原因：1.1／1.3 雙組審核尚未核定，部分原任務要求完整風險矩陣、多輪／斷線／p95 與人工開表證據尚未全部覆蓋，不能因畫面可操作就勾整項。3.6、原生 5.1、7.4、GS-F01～08 尚未完成；8.x 的人工完整驗收、跨組 parity、影片與表單仍待執行。後續按 ledger 補測再逐項勾選，沿用同一 Change。

## 2026-11-07 試用回歸

2.3加入流程修正：明確新邀請優先重新驗證，不被舊member cookie帶回舊活動；一般已登入活動重整仍恢復。19項試用18通過、1項桌面視覺開表未完成，證據見 docs/verification/CHECKLIST-2026-11-07.md。既有21項自動回歸通過；不因此勾滿仍含共同審核／完整矩陣的任務。

## 進階測試證據（2026-11-07）

2.4：完成3階段×4未授權角色×12路由矩陣與Origin／跨活動偽造驗證，並修正匯入授權順序。4.2：100輪A1/A2及50輪20組權威交易／順位測試，原文、有效序號與唯一限制通過。對應證據：docs/verification/ADVANCED-2026-11-07.md。其他task仍依完整門檻保留；時間／長度草案已測，不等於SHARED-LIMITS核定。

### 原生Google流程實作進度（2026-11-07）

已新增教師逐檔OAuth／Picker設定、整本來源snapshot、既有動態mapping、從snapshot複製completed並用實際rank1 winner寫最小stringValue、全工作簿語意指紋讀回、持久unknown先查再重試。tests/google.test.ts使用真實隔離PostgreSQL與模擬Google transport，不能充作GS-F01～08真實外部驗收。Google Cloud專案／Web用戶端／受限Picker key與單一測試帳號已設定，帳號grant停在Google未驗證測試提示待本人確認；3.6、5.1、7.4、8.1 checkbox仍保留，EXT與共同核定不自行關閉。操作與限制見docs/GOOGLE-SHEETS.md。

### 真實Google驗收更新（2026-11-07）

本人grant完成。產品Picker、單題／題組兩組實際winner及completed、移位多表、真實copy/write後回覆遺失查證已執行；原件／snapshot保護與全本fingerprint讀回通過。修正原生活動不可下載僅供parser的Excel中介檔，改導向Google完成版。詳docs/verification/GOOGLE-LIVE-2026-11-07.md。完整失權／429／篡改矩陣、人工開表簽核仍待補，3.6／5.1／7.4／8.1不勾滿，EXT與共同核定不自行關閉。

## 9. 九項更新｜使用者2026-11-17授權

- [x] 9.1 QF-B01 xlsx題文開關與預覽；驗證：上述capability scenario、tests/nine-items.test.ts及操作證據；獨立V&V另列，不冒填。
- [x] 9.2 QF-B02 獨立CSV；驗證：上述capability scenario、tests/nine-items.test.ts及操作證據；獨立V&V另列，不冒填。
- [x] 9.3 QF-B03 手機QR及加入連結；驗證：上述capability scenario、tests/nine-items.test.ts及操作證據；獨立V&V另列，不冒填。
- [x] 9.4 QF-B04 獨立安全投影；驗證：上述capability scenario、tests/nine-items.test.ts及操作證據；獨立V&V另列，不冒填。
- [x] 9.5 QF-B05 人工正確性與公布；驗證：上述capability scenario、tests/nine-items.test.ts及操作證據；獨立V&V另列，不冒填。
- [x] 9.6 QF-B06 匯出統計；驗證：上述capability scenario、tests/nine-items.test.ts及操作證據；獨立V&V另列，不冒填。
- [x] 9.7 QF-B07 按題回顧；驗證：上述capability scenario、tests/nine-items.test.ts及操作證據；獨立V&V另列，不冒填。
- [x] 9.8 QF-B08 同班多輪次；驗證：上述capability scenario、tests/nine-items.test.ts及操作證據；獨立V&V另列，不冒填。
- [x] 9.9 QF-B09 手動草稿續做；驗證：上述capability scenario、tests/nine-items.test.ts及操作證據；獨立V&V另列，不冒填。
- [x] 9.10 全九項固定commit開發回歸、手冊與去敏報告；驗證：check/test/build/OpenSpec strict/document checks及V0～V3實際證據，手機／獨立V&V未跑如實列出。

本輪9.1～9.10只表示功能實作與開發驗證完成，固定bb3c9fc測81/81；B03實體手機與B04實際教室後排不是已PASS。依手冊分開保留：
- [ ] 9.11 QF-B03／B04 由持有人確認LAN後實體手機與教室投影驗收；驗證：V3真正掃碼、錯／正密碼及後排辨識度，未執行不得PASS。
- [ ] 9.12 新同學依兩版相同fixture hash與實際commit執行共同Verification／Validation；驗證：獨立V0～V3紀錄及差異處理，不由Codex代簽。

## 10. 2026-11-21 收尾驗證

- [x] 10.5 2026-11-22 新增教師增量端點之三階段／五身分權限回歸，逐請求驗證資料不變；測試及執行證據見 `docs/permission-edge-tests.md`。不代替 10.4 獨立 V&V。

- [x] 10.1 投影不得用延遲回覆重顯上一輪；手動切換及目前已公布結果雙重驗證。
- [x] 10.2 QR加入連結在剪貼簿未提供或寫入失敗時仍可手動複製。
- [x] 10.3 更正原生Google Sheets要求、Excel fallback與完成副本限制；獨立覆驗和助教認定分開。
- [ ] 10.4 獨立V&V：實體手機、教室投影、最終版真實Google操作及助教是否允許原生完成副本，不用合成回歸或過去版本記錄代簽。
