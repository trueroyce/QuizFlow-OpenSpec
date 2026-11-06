# 目前交付狀態｜2026-11-07 Asia/Taipei

- 可操作本機版本：教師登入、活動／組別、匯入 .xlsx／官方範例、動態預覽與校正、確認映射、開始、同組多裝置首答、兩組監看、結束、結果、原版面 Excel 與全提交 CSV；包含題組與勝出／參與摘要。
- 真實 PostgreSQL 的權限／不可覆寫約束、活動 row lock、scope DTO 與正常重啟保存已有自動測試；瀏覽器另走教師＋A1/A2＋B1、360px 與真實下載。
- 詳細證據與未測範圍見 [PRODUCT-LOCAL](verification/PRODUCT-LOCAL.md) 及 [ledger](evidence/test-results.csv)。不是 93 項全部通過，也不是人工驗收已完成。
- 原生 Google Sheets OAuth／snapshot／completed 副本寫回：已實作本機介面、持久操作日誌與整合測試；真實Google Cloud用戶端／Picker key已建立並加密保存，當次帳號OAuth授權尚待本人確認，GS-F01～08／7.4 外部驗收未完成。公開 Sheets 網址下載仍僅 .xlsx fallback。設定與限制見 [Google Sheets](GOOGLE-SHEETS.md)。
- 共同限制：PROPOSED，目前採草案值開發，待兩組核定，未單組更改 common/。
- EXT-01／02／03：OPEN；雙組 parity、原生輸出認定、人工開表、p95／完整斷線風險矩陣仍待確認／補測。
- OpenSpec 官方 CLI 1.16.0，沿用 build-quizflow-v1 Apply，strict validate 實跑；未 Sync／Archive，task checkbox 依完整門檻保留。
- [FEATURE-COMPARISON](FEATURE-COMPARISON.md) 為表頭 commit 的歷史快照，尚未共同刷新，不能當本分支即時進度。
- Demo 影片、人工驗收、最終課程表單：NOT_RUN；push 與 Draft PR 是協作交付，不是課程提交。
- 分支：work/annie-environment。實際遠端與 PR 以 GitHub 歷史為準，未建立 release/tag、未部署、未合併 main。

## 紀錄規則

文件檢查不能替代產品驗收。PASS／FAIL 附固定完整 commit、含時區時間、實際結果與去敏證據；未完整覆蓋的原案例保持 NOT_RUN，部分進度寫在 actual。BLOCKED 記真實原因。教師密碼、session、加密金鑰與真實學生資料不進 Git。

共同限制正式核定時，必須由兩組同步 common/SHARED-LIMITS.md 與 manifest，保存版本、兩組代表、ISO 8601 時間及證據連結，不能自行把 PROPOSED 改 APPROVED。日常用 tools/validate_documents.py，不用 --initial 倒改進度。

## 本次試用代測

使用者提供19項清單，由Codex實際瀏覽器操作：18項通過、1項桌面開表視覺確認待做；Excel檔案機器內容／格式核對已通過。找到並修正舊member登入覆蓋新活動邀請；21項自動回歸仍全通過。詳 [逐項結果](verification/CHECKLIST-2026-11-07.md)。這是AI執行的UI驗證，不等於使用者人工驗收。

## 進階回歸完成（2026-11-07）

固定版本40項自動測試全部通過：100輪同組競態、50輪20組、join/end雙順序、rollback、144格權限、draft邊界、斷線／回覆截斷與41個HTTP輪詢contexts。修正匯入先驗owner、未知結果恢復訊息與學生入口port。詳 [進階證據](verification/ADVANCED-2026-11-07.md)。正式瀏覽器p95、原生Sheets、共同核定與人工驗收缺口不因這次測試關閉。

## 原生Sheets實作里程碑（2026-11-07）

教師OAuth／Picker設定與snapshot→動態mapping→實際winner→completed→整本讀回驗證已實作。固定版本65項自動測試全數通過，其中25項Google模型／產品流程使用模擬Google transport；修正授權途中登出與狀態標籤版面。Cloud設定現已保存，真實帳號grant仍待本人確認，GS-F01～08為BLOCKED，不算外部驗收通過。詳[本輪證據](verification/GOOGLE-2026-11-07.md)。

## Google Cloud設定檢查點

專用專案與三項API已核對，已依當次同意完成Picker條款及Auth Platform政策確認，Web OAuth client／受限key已建立；帳號grant仍待本人確認。修正Picker iframe referrer提示，詳[設定紀錄](verification/GOOGLE-CLOUD-SETUP-2026-11-07.md)。GS真實驗收狀態不變。

## Google連線設定已保存，帳號授權待本人確認

三項API已核對啟用，Web OAuth client／受限Picker key已建立並加密保存；單一測試帳號已加入。真實Chrome流程停在Google未驗證測試提示，configured=true、connected=false，最後繼續與grant由本人決定。受控範例副本及非公開輸出資料夾已準備，尚未經產品建立snapshot／completed或寫答案；GS保持BLOCKED。詳[更新檢查點](verification/GOOGLE-CLOUD-SETUP-2026-11-07.md)。
