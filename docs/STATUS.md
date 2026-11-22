# 目前交付狀態｜2026-11-22 Asia/Taipei

## 2026-11-22 本機啟動與交接文件

新增 Windows 根目錄啟動器、共用 Node bootstrap，以及重新編排的 README／[環境排錯](LOCAL-SETUP.md)。處理中文使用者路徑、固定 pnpm 安裝、外部套件目錄的 Fastify 型別解析、Vite 投影入口及 Windows 文件測試路徑。對應既有 task 1.4，業務 FR／QF、Google 寫入行為與圖表未變。實測範圍與失敗修正見 [本輪驗證](verification/LOCAL-LAUNCHER-2026-11-22.md)。

本 PR 是本機環境與操作交接整理，尚未合併／發布 release，也不代表全部課程驗收通過。Spec Kit 現行文件記錄原生 Sheets 寫回原件要求；本線仍是 completed 副本路徑，交付差異需共同處理，不能沿用下方11/17歷史紀錄就宣稱本線滿足全部課程要求。新版 macOS 入口、本輪真實 Google、實體手機與完整人工驗收未執行。

## 2026-11-17 歷史交付紀錄

續測：固定產品b1f3536，新增代理實際HTTP／Upgrade／中斷復原測試，發現並修正截斷回應懸掛；完整88/88、build與OpenSpec strict通過。見[續測證據](verification/NINE-ITEMS-FOLLOWUP-2026-11-17.md)。實體手機與教室／獨立V&V狀態不變。

本輪九項功能已實作並完成開發驗證：題文／CSV／QR設定與投影／正確性判定公布／統計回顧／同班多輪／草稿。固定產品commit bb3c9fc9d6db71ea12716d1271c09936fa7aaf7c，81/81自動測試、build、OpenSpec strict及文件22/22通過；[本輪證據](verification/NINE-ITEMS-2026-11-17.md)、[交接](NINE-ITEMS-HANDOFF.md)、[逐項追溯](NINE-ITEMS-TRACEABILITY.csv)。

本輪UI測試使用隔離5174/3001/55433及合成資料；5173由另一checkout執行，未停止或修改其資料。QR程式與URL自動測試通過，但實體手機／目標網路BLOCKED；教室後排、Windows本輪、真實Google本輪與新同學獨立V&V未做。開發PR不是全數課程驗收，沒有代簽他人貢獻。

- 共同限制：PROPOSED。數值核定仍待兩組；Royce確認本輪.xlsx與完成副本可用，EXT-01／02移出本輪阻擋，EXT-03仍無新證據。
- 分支work/annie-nine-items，起點main00172f9。沿用build-quizflow-v1，歷史任務保留；本輪9.1～9.10開發完成，9.11手機／投影與9.12獨立V&V保留。未Sync／Archive、merge、部署或提交課程。
- 本輪去敏協作素材放在指定雲端的Codex_OpenSpec子資料夾，包含真實摘錄摘要、規格／程式／測試對照、共同測資候選hash、操作交接與已知限制；不含憑證或真學生資料。

以下為11/7歷史版本紀錄，不代表本輪新驗收：


- 本機核心流程可用：教師建立活動／組別，Excel或原生Google Sheets匯入、動態預覽／校正、確認、全題開賽、同組多裝置首答、兩組監看、結束、結果及CSV。含題組與勝出／參與摘要。
- Google帳號已由本人授權，configured=true、connected=true，僅drive.file。產品Picker選取受控副本後，真實Google單題6/6、題組4/6都完成正式兩組winner→completed→整本讀回；原件與snapshot前後不變。公式開頭、前導零、Unicode、換行及1800字保持字串。
- 另完成真實移位多表變體、copy／write成功後回覆遺失→unknown→查證verified；沒有重複copy/write。原件快照後改動不污染completed。詳[真實Google證據](verification/GOOGLE-LIVE-2026-11-07.md)。
- 修正原生活動誤提供缺格式Excel中介檔：UI導向Google完成版，後端原生來源的Excel下載明確拒絕。Excel來源保留原格式完成版下載。
- GS-F01／05有本輪真實證據；其餘GS依完整分支門檻保持NOT_RUN，部分成功寫入ledger。Google API失權／429完整矩陣、使用者人工開表覆核、正式瀏覽器p95、完整斷線風險矩陣尚未完成；不是93案全部通過。
- Google Sheets兩份完成版已實際開啟，由AI視覺核對。不是使用者人工簽核；長答案沿用原範本不換行格式，可能向右溢出。Chrome舊分頁曾空白，IAB正常操作同場，原因未確認；未更動使用者擴充功能。Cloud獨立scope宣告清單待補，實際callback精確scope驗證已通過。
- 原有7場活動保留，新增本輪3場測試活動與專用非公開副本。Google設定與refresh grant加密保存在本機，未提交Git；未更改共享。
- 真實PostgreSQL權限、唯一首答、活動row lock、scope DTO及重啟保存已有測試。原40項進階回歸含100輪同組競態、50輪20組、144格權限、41個HTTP輪詢contexts；另25項Google模擬模型／故障測試。[進階紀錄](verification/ADVANCED-2026-11-07.md)、[Google模擬紀錄](verification/GOOGLE-2026-11-07.md)。最新下載防護與來源切換完整回歸66/66通過，build／OpenSpec strict與文件22/22通過，詳真實Google紀錄。
- 共同限制：PROPOSED。EXT-01／02／03 OPEN。雙組parity、人工驗收、≤5分鐘Demo影片及課程表單尚未完成。技術成功不能代替助教對輸出形式的認定。
- OpenSpec1.16.0沿用build-quizflow-v1 Apply，strict validate實跑。3.6／5.1／7.4／8.1依完整門檻保留，未Sync／Archive。未合併、部署或課程提交。
- 分支work/annie-environment，Draft PR #1；commit及push以遠端歷史為準。[FEATURE-COMPARISON](FEATURE-COMPARISON.md)是歷史共同快照，不代表本分支即時狀態。

## 紀錄規則

詳[ledger](evidence/test-results.csv)。PASS／FAIL附固定完整commit、含時區時間與去敏證據；未完整覆蓋原案例保持NOT_RUN，部分進度寫actual。文件檢查不能代替產品／人工驗收。共同限制核定須兩組同步共同文件與manifest，不自行改PROPOSED。教師密碼、session、Google憑證與真實學生資料不進Git。
