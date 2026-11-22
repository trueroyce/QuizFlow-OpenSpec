# LAN HTTP 提交 UUID 修正｜2026-11-23

基準：main `fc2a9646218845b7984196380e49a2496ba465b9`。修復分支 `fix/lan-http-submission-uuid`。受測內容為本次提交中的產品與測試檔案，實際commit由Git／PR識別。對照FR-M04-03／04、QF-S02及QF-B03，不更改提交規則。

## 原因與修改

iPhone經私網HTTP使用時，crypto.randomUUID可能不可用。原StudentQuestions先設sending，再在try/finally外產生requestId；產生時拋錯，既未送POST也未解除送出狀態。

- `src/web/client-uuid.ts`：以16個crypto.getRandomValues隨機位元組產生UUID v4，設定版本4及RFC variant；不使用Math.random，也不依賴randomUUID。
- `src/web/student-questions.tsx`：從main抽出原實際作答元件，供DOM測試直接掛載。requestId產生與保存移入既有try/finally；生成失敗會進錯誤處理並解除sending。
- `src/web/main.tsx`：改為匯入同一StudentQuestions元件，原掛載位置、按輪key與資料流保留。成功訊息的banner使用同樣class與status角色。
- `tests/student-submit.test.ts`：測真實React表單及原client-api；只mock外部fetch。新增固定版本jsdom與型別作為開發測試依賴，並納入pnpm test。

UNKNOWN仍保留原requestId，查詢本組狀態後重試沿用同一識別碼與答案；已知拒絕允許修正後用新requestId。accepted／already_submitted都以伺服器快照鎖定答案，沒有改後端唯一鍵、順位或冪等處理。

## 真正執行的驗證

環境：macOS ARM64、Node v24.22.3、pnpm11.25.0。

- `pnpm exec tsx --test tests/student-submit.test.ts`：7 tests、7 pass（含父案例）。測randomUUID不存在時UUID格式、v4版本／variant、禁止Math.random、實際表單POST、pending狀態、成功鎖定、getRandomValues拋錯後復原、UNKNOWN同ID重試、已知拒絕換ID、already_submitted原答案鎖定與空白驗證。
- `pnpm test`：**112 tests、112 pass、0 fail、0 cancelled、0 skipped**（含父案例，不是112項課程驗收）。完整輸出見[原始測試輸出](lan-http-uuid-20261123-tests.txt)。涵蓋既有真實PostgreSQL競態、首答不可覆寫、權限、LAN代理、Google模擬傳輸與本次DOM測試。
- `pnpm build`：TypeScript及Vite兩個HTML入口建置成功。
- `pnpm openspec validate build-quizflow-v1 --strict --no-interactive`：通過。
- `python3 tools/validate_documents.py`：22/22。文件檢查不代替產品或實體手機驗收。
- `git diff --check`：通過。

這是隔離程式副本與合成資料測試，沒有在目前活動送測試答案，也沒有宣稱修復已在實體iPhone上驗收。

## 目前服務保留與安全更新邊界

修復只在獨立clone `/Users/huangming-yi/Documents/ChatGPT/軟體工程/QuizFlow-OpenSpec-lan-uuid-fix` 執行，避免編輯原檔觸發運行中Vite熱更新。測試使用專用臨時資料與隨機DB port；這些不是目前服務的新資料目錄。

本輪沒有重啟或修改運行中的5173／3000程式，沒有切換原QF_DATA_DIR、Google金鑰／授權、活動或區網設定；原工作樹仍在fc2a964。沒有資料庫migration或清除資料。

依使用者要求，先交付修正與測試，服務更新待另行決定。建議下一步：先由持有人保留手機尚未提交的文字，再唯讀核對提交是否已接受；確認後才在原工作目錄套用此純前端修正，安排載入新版。刷新或Vite熱更新可能清掉目前的本機草稿，不能直接替使用者重整舊分頁。API／DB與資料目錄可沿用，不需建立新活動或更換資料庫；保留當前明確LAN來源與Google回呼。
