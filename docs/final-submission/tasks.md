# QuizFlow OpenSpec實作任務與驗證

**交付版本：** [08e0b9d2fccb913cd6bf63ca8b21990af7c0e098](https://github.com/trueroyce/QuizFlow-OpenSpec/tree/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098)。此清單把已完成的實作、自動驗證和未完成的真人驗收分開；不取代原始OpenSpec逐項task與驗證紀錄。

## 分階段執行

原OpenSpec操作手冊採Explore→Propose→Apply→Verification，再依各change實際狀態決定是否Sync／Archive。依九項續作手冊，先確認輪次與草稿的共用規則，原順位不可因後續判定而重算，合併前檢查結束競態與未公布資訊。團隊的《期末報告素材與AI協作紀錄》與《OpenSpec進度與閱讀指南》是歷史交接素材；其中88/88是較早九項續測，不與本次128項相加，也不代表最終Windows與真實Google驗收。

## 已實作

| 任務 | 實作範圍 | 驗證入口 |
|---|---|---|
| T01本機啟動 | 設定依賴、獨立資料目錄及PostgreSQL；可從Windows批次檔首次啟動及載入教師密碼檔。可用專案內的pnpm，不依賴全域安裝；修正長路徑的Windows資料庫啟動。 | [launcher測試](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/tests/launcher.test.mjs) · [環境、重啟及長路徑測試](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/tests/environment.test.ts) |
| T02角色及活動 | 教師建立活動與組別、學生獨立登入、區分活動擁有者；進行中及待查證活動不可刪除，清單支援復原。 | [核心流程](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/tests/product.test.ts) · [權限](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/tests/permission-edges.test.ts) · [復原](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/tests/recovery.test.ts) |
| T03學習單與映射 | 單題／題組、題文選配、動態答案格、歧義校正、保存／確認與開賽門檻；舊答案提供複本覆寫確認。 | [測資](https://github.com/trueroyce/QuizFlow-OpenSpec/tree/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/tests/fixtures) · [備課介面](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/tests/preparation.test.ts) · [九項整合](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/tests/nine-items.test.ts) |
| T04提交與同步 | 所有題同時開放；原子提交、組內首筆、服務端順位、組間資訊隔離、結束與重送競態、未知傳輸結果查證。 | [產品測試](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/tests/product.test.ts) · [競態及負載](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/tests/advanced.test.ts) · [學生傳輸](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/tests/student-submit.test.ts) |
| T05結算及換輪 | 速度／正確性、公布、統計、回顧、CSV、獨立投影、區網邀請與同班多輪。 | [九項追溯](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/docs/NINE-ITEMS-TRACEABILITY.csv) · [九項整合](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/tests/nine-items.test.ts) · [本機QR代理測試](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/tests/lan-proxy.test.ts) |
| T06Google Sheets | 逐檔授權、選原生來源與輸出資料夾、建立來源快照及線上答案完成副本、只寫勝出格、讀回與不明操作查證；不改原表。 | [Google整合測試](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/tests/google.test.ts) · [操作者指南](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/docs/GOOGLE-SHEETS.md) |

## 已取得的驗證

- **本次Windows啟動修正：** 在獨立副本測試批次檔、免安裝工具、首次密碼檔登入及118字元新資料路徑。健康檢查顯示資料庫就緒，教師登入HTTP 200；停止後測試連接埠已釋放。沒有使用真實班級資料。
- **開發端自動驗證：** 啟動器5項通過；TypeScript與Vite建置通過；完整產品套件128項通過、0項失敗、1項Windows不適用的POSIX群組訊號測試略過。Google外部傳輸是模擬；QR測試涵蓋連結內容和本機代理，不是手機掃碼。測試是合併前修正副本的開發證據，不主張在正式合併點又獨立重跑或由真人驗收。
- **歷史真實Google：** [2026-11-07驗證](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/docs/verification/GOOGLE-LIVE-2026-11-07.md)有較早產品版本的真實單題、題組、移位與讀回查證紀錄；不作為這次交付版本的真實Google重驗證明。

## 人工與課程確認仍待補證

| 待辦 | 判定標準 |
|---|---|
| A01～A06：核心操作 | 對固定提交版記錄實際環境及結果。教師、同組A1/A2及另一組B1用獨立會話；確認開始、題組、組內首筆、組間保密、結果和回填。 |
| A02／A06：正式線上Sheets | 用實際帳號及私有測試表，分別跑原版型和改格位版型。「題數正確」和「寫到對的格」都必須可人工核對。開啟OpenSpec另建的線上完成副本，同時核對原試算表不變；不是只看狀態或輸出.xlsx。 |
| B01～B09：擴充與實機 | 核對題文、CSV、實體手機同網路掃碼、教室投影、逐小題判定公布、統計與回顧、同班新輪和草稿。沒有相應證據，記待測；不要以自動化或合成環境代簽。 |
| 線上完成副本認定 | 助教需確認可否以**另建Google完成副本**替代直接修改原試算表。這是課程認定，不因通過技術測試即視為關閉。 |
| 提交物一致性 | 繳交前依實際固定版核對四份OpenSpec文件、程式和Demo呈現。Demo不超過5分鐘，至少含教師與兩組學生；不在本表代填影片或其他同學紀錄。 |

## 證據與原始任務

[原始OpenSpec tasks](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/openspec/changes/build-quizflow-v1/tasks.md) · [共同驗收](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/common/ACCEPTANCE.md) · [FR與測試追溯](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/docs/TRACEABILITY.md) · [版本化測試ledger](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/docs/evidence/test-results.csv)

同一份交付：[專案提案](proposal.md) · [需求規格](spec.md) · [技術設計](design.md)
