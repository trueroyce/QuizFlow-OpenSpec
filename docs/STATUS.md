# 目前交付狀態｜2026-11-06 Asia/Taipei

- 已準備：共同基線八檔、第一版 Prompt、完整框架規格／設計／任務、FR 追溯與驗收計畫。
- 應用程式：task 1.4 已完成（1/35任務），本機環境可啟動；業務功能 NOT_IMPLEMENTED。環境證據見 [ENVIRONMENT-1.4](verification/ENVIRONMENT-1.4.md)。
- 產品／工作簿／權限／競態／人工驗收：NOT_RUN。狀態表是待執行模板。
- OpenSpec 官方 CLI：1.16.0 已安裝，status與strict validate成功；已補Codex整合。尚未Sync／Archive。
- 跨組交付：Spec Kit 的三圖、PNG與Diagram First由另一Repo處理；不把Spec Kit工具步驟硬套成本組Apply門檻。
- 圖碼一致性：NOT_RUN，目前只有環境骨架，無業務產品。
- 課程規範與期限問題：EXT-01／02／03 仍 OPEN。
- 共同限制：PROPOSED，待兩組核定。
- Demo／最終表單：NOT_RUN。
- Git 遠端與 commit：以實際 GitHub 頁面與歷史為準。本交接版號不是 Git tag，本資料整理未建立正式 release/tag。

## 狀態紀錄規則

文件靜態檢查可 PASS，不能因此把產品案例改成 PASS。產品表只用 NOT_RUN／PASS／FAIL／BLOCKED；有實測才填 PASS／FAIL，並附時間、commit、實際結果與去敏證據。阻擋要寫明原因。

`python3 tools/validate_documents.py` 是可持續使用的文件檢查，允許合法進度；`--initial` 只驗manifest所記本修訂全未執行快照，開發後不用它倒改已完成任務或測試狀態。

## 共同限制核定後的更新契約

日常文件檢查接受上方「共同限制」為 PROPOSED 或 APPROVED。正式核定後同時更新兩 Repo 的共同檔案與manifest，將common/SHARED-LIMITS.md明示APPROVED；其核定紀錄五欄須含版本、兩組代表、含時區ISO 8601時間、證據Markdown連結（HTTPS或相對於common/的既存檔案）。未有真正核定不得改APPROVED。文件腳本僅確認狀態與證據欄位，人工仍須核實來源與核准真實性。初始草案字串要求只在`--initial`生效。

## 文件路徑與流程

唯一入口是README。官方OpenSpec流程是主流程，自製腳本只做文件輔助檢查；它接受完成任務、新能力、明確選定的活動或歸檔Change。臨時流程回歸不等於官方Apply／Sync／Archive已執行。驗證報告、manifest與checksum統一位於docs/verification/。

`test_document_validation.py`只在初始交接快照執行合成回歸，不是日常門檻。開發或歸檔後只跑日常validator；回歸程式顯示SKIP時沒有執行測試，也不代表PASS。

## SHEETS-FEASIBILITY-r1

歷史修訂當時僅文件與排程更新；目前task 1.4環境進度見上方證據，93項產品／工程驗收仍NOT_RUN。來源唯讀檢視另記READ_ONLY_REVIEWED；產品OAuth、copy/write、完整merge／保真、真實E2E均未執行。1.5是準備，3.6是獲准後的真實spike，7.4仍P1 URL整合，8.1負責GS-F08。不變DEC-010／47FR／順位計分，EXT-01／02未關閉。
