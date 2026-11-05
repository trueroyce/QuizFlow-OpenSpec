# 本機 .xlsx 產品切片驗證｜2026-11-06 Asia/Taipei

## 範圍

從環境確認頁完成為可操作的教室搶答。FR-M01～M07 主要 .xlsx 路徑與 P1 題組／CSV／摘要已實作；不宣稱 47 FR、93 案例或原生 Google Sheets 全數完成。固定受測 commit：`fbb59294e75e2868d58abaafb5eac8aea3f17e6e`。實際執行時間：2026-11-06T05:37:13+08:00。

程式入口：src/server/product.ts、security.ts、workbook.ts、src/web/main.tsx；SQL 約束 db/migrations/002_quizflow.sql；自動驗證 tests/product.test.ts／environment.test.ts。

## 已完成瀏覽器自動操作（非人工驗收）

執行者 Codex，macOS ARM64／內建 Chromium，時間 2026-11-06 Asia/Taipei。使用提供的官方題組範例與合成答案，不含學生個資。

1. 教師登入、建立「課堂搶答｜完整流程驗證」2 組，匯入官方題組：4 題、6 小題；確認動態 mapping。
2. 第一組在 group-a.localhost、第二組在 group-b.localhost 以不同 session 加入；教師開始活動。
3. A1 第1題填 CPU／作業系統；B1 第1題稍後提交，順位保留第二，賽中看不到 A 的 CPU。
4. B1 第2題填演算法／堆疊；A1 第3題填 0；第4題保持未答。A2 隔離 session 加入同組，看已答唯讀，不能覆寫。
5. 老師結束對話框取消後仍 ACTIVE，再確認結束。結果顯示有效提交 4 筆、A 勝出2題／B勝出1題、未答題無勝出。兩組結束後才看到全組結果。
6. 點擊真實 Excel 下載，讀回 H5=CPU、H6=作業系統、H8=演算法、H9=堆疊、G11=字串0，G13未答保持空白，G5/G6保留子題標記。
7. 360px 真實 iframe browsing context 顯示結果，量得 innerWidth=360、document scrollWidth=345，無橫向溢出；不是把寬螢幕截圖縮小冒充手機。開發專用 harness 在 tests/browser/mobile.html。

截圖均隱藏組密碼：

- [教師結果](product-teacher-results.jpg)
- [學生賽中](product-student-active.jpg)
- [學生結束結果](product-student-results.jpg)
- [360px 結果](product-mobile-results.jpg)

## 自動驗證覆蓋與實作語意

- 真實 PostgreSQL：獨立 teacher/member 身分、owner、Origin、偽造 groupId、同組 A1/A2 首答唯一、B 後續順位及 B 提交不改 A 的可見 DTO。
- 使用兩條獨立 DB connection，先持有 activity row lock，再由 pg_stat_activity 觀察兩個 API 都排隊的 barrier；驗證 submit→end 與 end→submit，僅前者計入，提交 event_seq 小於 end_seq。
- 官方單題6/6、題組4/6、移位／更名／未知7題；合併主格、重疊、越界、非答案目標、損毀／巨集／解壓超限拒絕。
- Excel 原 ZIP entries 保留，目標 XML 以 inlineStr 寫入；=1+1、+1、-1、@SUM、HTML、001、中文換行、前後空白當文字，讀回核對、非目標 byte/semantic 比對；CSV 危險文字加單引號。
- 資料庫正常重啟後 session、ENDED、來源與匯出語意不變；受限 app role 不可 UPDATE submissions。

## 尚未驗收／後續

- 原生 Sheets OAuth、source→snapshot→completed copy/write/RAW/stringValue/readback、外部權限／unknown重試 GS-F01～08 尚未完成。公開 URL 只有 .xlsx fallback。
- 共同 SHARED-LIMITS 仍 PROPOSED，所有開發限制不當成正式雙方核定。EXT-01／02／03 未關閉。
- 完整 93 案例、所有錯誤注入、join/end 雙 barrier、多輪壓測與 p95、59/60 秒邊界、全部權限矩陣、人工 Excel／Sheets 開啟、跨組 parity 未全驗收；只將完整有證據的個別案例記 PASS。
- 原任務 checkbox 需要上述完整證據及相依共同審核，故保守保留；未 Sync／Archive。Demo 影片、人工同學試用與課程表單未執行。
- FEATURE-COMPARISON 是其表頭固定 commit 的舊快照，沒有寫入另一組 Repo 刷新，避免覆蓋組員進度。

## 固定版本乾淨 checkout 結果

在 `/private/tmp/quizflow-product-review-fbb5929` 本機 clone 固定 commit `fbb59294e75e2868d58abaafb5eac8aea3f17e6e`，使用鎖檔安裝全部 350 套件，沒有沿用原 checkout 的 node_modules。macOS ARM64，Node 24.22.1、pnpm 11.25.0、PostgreSQL 17.11；完整套件版本由 lockfile 固定。

- `pnpm install --frozen-lockfile`：成功。
- `pnpm check`：成功。
- `pnpm test`：21 tests，21 pass，0 fail／skip；包含父案例計數，不是93項全通過。
- `pnpm build`：成功。
- `pnpm openspec validate build-quizflow-v1 --strict --no-interactive`：valid。
- `python3 tools/validate_documents.py`：22/22，僅文件檢查。

原始去敏輸出：[product-fixed-output.txt](product-fixed-output.txt)。Fixture SHA256 詳 tests/fixtures/README.md。重啟最新服務後，教師頁仍顯示原活動4筆提交與全部結果，另建立「我的期末專題｜開始試用」2組6題，映射已確認、尚未開賽，供使用者自行操作。

[最新重啟後結果畫面](product-final-results.jpg)。本輪未進行人工驗收、共同核定或課程提交。
