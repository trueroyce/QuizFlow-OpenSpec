# QuizFlow OpenSpec技術設計

**對照版本：** [08e0b9d](https://github.com/trueroyce/QuizFlow-OpenSpec/tree/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098)。

## 系統組件

| 組件 | 責任 |
|---|---|
| 教師／學生Web端 | React與TypeScript。教師備課、校正、監控、判定、公布及輸出；學生分組登入、查看當輪、送出答案與看結果。獨立投影入口使用公開顯示資料，不共用教師管理畫面。 |
| API及業務服務 | Fastify統一處理身分、活動權限、提交與結算。不同角色只取得允許的欄位；活動階段與勝出不由瀏覽器時間推斷。 |
| 持久化 | 嵌入式PostgreSQL記錄班級、活動輪次、會話、映射、提交、判定及Google操作；非破壞migration保留舊活動作第一輪。 |
| 來源與匯出 | 本機.xlsx使用ExcelJS及ZIP處理；原生線上採Google Picker／Drive／Sheets API，解析用中介資料與正式輸出分開。 |
| 本機啟動 | Node.js 24.22.1以上的24.x與pnpm 11.25.0；Windows由根目錄批次檔在本機開啟。套件、執行資料與憑證不進Git。依需要檢查連接埠、準備依賴、啟動內嵌資料庫及服務。 |

## 活動、提交與結算

等待（WAITING）→進行（ACTIVE）→結束（ENDED）。正確性模式的「結束收件」和「正式公布」分開。開賽前保存設定、確認映射；開始後凍結本輪。提交與結束都以資料庫中的活動狀態為準；利用活動交易鎖、唯一約束、請求ID及原序號限制重送，同組同題的首筆有效提交不被後來答案覆蓋。成功回覆遺失時以已保存的狀態查證，不把網路失敗當作沒有寫入。

班級保留活動碼、組別和登入，輪次保存各自的來源、題目、提交及結果。新輪備課不切換學生畫面；只有新輪開始才改為新題。舊輪匯出依輪次識別，不能被新一輪覆蓋。結果、回顧、CSV及工作簿共用結算資料，以免各出口各算一次。

## Guided Notes與Google兩條處理路徑

1. **共同映射：** 從工作表結構找題號、小題、可寫入的目標格與合併範圍。老師在預覽修正後保存並確認；遇到公式、歧義或越界欄位拒絕直接寫入。映射與來源內容須一起使用，不沿用別份學習單的座標。
2. **原生Google：** 教師選來源與輸出資料夾，Drive建立完整來源快照；Sheets讀回核對，解析產生題目映射。結算後，教師可確認寫回匯入時選取的原表，也可從來源快照另存Google答案完成副本。兩種方式都只更新勝出格的輸入值並讀回比對。若回覆逾時或不明，先從操作紀錄核對已建立的副本或已寫入內容；不盲目重複建立或寫入。
3. **Excel備援：** 以原工作簿產生完成副本，保留非目標資訊；不將原生Sheets的解析中介檔提供為原生匯出，也不把此路徑當作線上操作證明。
4. **原表保護：** 目的地由匯入紀錄決定，不能從匯出請求另傳試算表ID。寫回前比對原表和匯入時的快照；沒有編輯權或內容已變更時停止。快照及無勝出答案的格子保持不變。

## 隔離、安全與失敗處理

- 角色及活動權限由API檢查，教師不能靠介面限制取代驗證。學生賽中資料按組別裁切；投影資料不提供未公布答案或組別密碼。
- 預設只允許本機。區網入場必須指定實際私網IP與對應URL，只新增該Web代理；API及資料庫仍在本機。QR帶活動碼，組密碼由教師另給。
- Google授權採逐檔drive.file，使用教師選取的檔案與資料夾；本機保存授權相關資料，不把角色Cookie、密碼、OAuth檔或真實學生答案放入Git或驗證截圖。
- 啟動時明確檢查Node、pnpm及埠；資料已存在不重建。Windows透過本機TCP連PostgreSQL，避免不必要的Unix socket因深層資料路徑失敗。啟動完成後才開網站，以終端機列出的實際教師密碼檔路徑登入。

## OpenSpec協作方式

依本組操作手冊，先以Explore盤點需求與邊界，Propose產出proposal、spec、design、tasks，再以Apply選一個可驗證的功能切片實作。驗證通過後才考慮同步規格與歸檔，保留未完成的外部認定與人工驗證。九項增量先釐清輪次資料與草稿狀態，再實作依賴這兩項的備課、開賽及結果；後續新題文需求另列增量change，不把早期Excel-only限制當成現況。操作手冊說明做法，不作為每一個階段已執行或已Sync／Archive的證據；以提交、規格及可重現測試為準。

## 來源

[原始設計](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/openspec/changes/build-quizflow-v1/design.md) · [API契約](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/docs/API-CONTRACT.md) · [工作簿解析與回填](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/src/server/workbook.ts) · [活動與權限](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/src/server/product.ts) · [結算](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/src/server/outcomes.ts) · [輪次migration](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/db/migrations/005_classroom_rounds.sql) · [Google路由](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/src/server/google-routes.ts) · [資料庫啟動](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/tools/database.ts) · [啟動與排錯](https://github.com/trueroyce/QuizFlow-OpenSpec/blob/08e0b9d2fccb913cd6bf63ca8b21990af7c0e098/docs/LOCAL-SETUP.md)

同一份交付：[專案提案](proposal.md) · [需求規格](spec.md) · [任務與驗證](tasks.md)
