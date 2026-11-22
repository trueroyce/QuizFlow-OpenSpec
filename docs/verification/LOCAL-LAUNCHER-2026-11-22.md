# 本機啟動器與環境文件驗證

日期：2026-11-22，Asia/Taipei。執行者：Codex。基底：`c02f4e1`；本輪對應 task 1.4。最終受測程式提交：`5853408d528d22c3c4374caf51f28ec71141c4cc`；後續證據提交僅補這份紀錄。本輪不變更47條FR、DEC、活動資料模型或圖表。

## 實際環境與結果

Windows x64、中文使用者家目錄與中文 checkout 路徑；Node 24.22.1、pnpm 11.25.0、embedded PostgreSQL 17.11、OpenSpec CLI 1.16.0。使用不含 `.git`、既有套件、資料、密碼或 `.local` 的隔離來源副本測首次安裝。測試網站／API／DB 為5273／3100／55532；原使用中的5173及Spec Kit 8000均未停止。

| 驗證 | 實際結果 |
|---|---|
| `node --test tests/launcher.test.mjs` | PASS，5項；版本／參數、保存資料路徑、中文與非法路徑、埠占用／重複、pnpm JSON／YAML metadata |
| `node tools/launch.mjs --setup-only --build --runtime-dir <隔離英文路徑>` | 修正後 PASS；379個鎖定套件、外部英文 store、TypeScript與Vite建置成功 |
| 最終提交的乾淨 `git clone --local` | PASS；Windows根目錄 `.cmd --setup-only --build --runtime-dir <含空白英文路徑>`，重新安裝379套件、建置、5項launcher測試及22/22文件檢查；clone無人工修正換行，manifest仍通過 |
| Windows `start-quizflow.cmd` | PASS；保存設定後啟動，資料庫初始化及migration完成 |
| HTTP `/`、`/projection.html` | 各200；修正後未再出現投影入口dependency scan警告。這是HTTP檢查，非人工投影驗收 |
| HTTP `/api/health` | `status=ok`、`database=ready` |
| Ctrl+C | Windows實際輸入中斷後，5273／3100／55532均釋放；批次檔顯示Y/N時以Y結束 |
| 重啟 | 使用同一保存設定再啟動，健康檢查通過；`config.json` SHA256與重啟前相同，不公開其內容或雜湊 |
| `node --import tsx --test tests/environment.test.ts` | PASS 1、SKIP 1；真實DB、migration重跑、拒絕錯誤密碼、API健康／離線、合成資料重啟保留。POSIX負PID停止測試依既有Windows skip規則略過；本輪另做上述Windows停止實測 |
| `python -m unittest discover -s tests -p test_document_scope.py` | 修正Windows分隔符後1/1通過 |
| `python tools/validate_documents.py` | 修正Git換行設定後22/22通過；共同規格與manifest內容皆未變 |
| `node node_modules/@fission-ai/openspec/bin/openspec.js validate build-quizflow-v1 --strict --no-interactive` | 官方CLI 1.16.0，valid |
| 新資料目錄 ACL | 實讀僅目前使用者及SYSTEM具存取權；不以POSIX模式取代Windows檢查，不擴大為既有所有目錄均已檢查 |

## 失敗與修正歷程

- 先寫 launcher 回歸測試，新增實作前因模組不存在失敗；實作後通過。
- 前置環境工作中，PostgreSQL在中文路徑初始化出現UTF8錯誤；只改資料路徑仍失敗，將套件與資料／暫存一併放英文路徑後成功。
- 第一版bootstrap僅使用 npm 設定環境變數，pnpm未採用指定store。改為明確CLI設定；Windows cmd引號一度成為路徑字元，改用固定命令與verbatim參數後修正。
- `--virtual-store-dir` 對pnpm run不適用，改用 `--config.virtual-store-dir=...`；沒有升級或放寬鎖定套件版本。
- 外部store導致multipart的Fastify型別增補找不到 `request.file`，以tsconfig的同一Fastify型別路徑修正，重新建置通過。
- 舊checkout的pnpm安裝設定與目前預設不一致，script前自動安裝要求重建而被拒絕；保留正在使用的依賴，改用已安裝的Node／CLI直接跑環境與OpenSpec檢查。文件要求手動測試前先停止服務並執行指定store的鎖定安裝。
- 文件範圍測試原以平台字串比較固定正斜線路徑，在Windows失敗；改用 `.as_posix()`，重新執行通過。
- Git `core.autocrlf=true` 使共同文件工作副本變為CRLF，原始位元組雜湊檢查21/22；逐檔證明轉回LF後與原manifest相符，新增 `.gitattributes` 固定共同文件LF，檢查22/22。未改雜湊標準、manifest或需求內容。

## 限制

本輪未重跑完整產品測試套件、macOS新版啟動器、Windows ARM64、WSL、真實Google／手機及全套瀏覽器操作。使用者先前表示兩套都已測過，但未提供逐項案例或證據，因此不代填正式人工驗收。PR、安裝與健康檢查不是課程提交、正式release或所有FR通過。

README與STATUS明列原生Sheets交付差異：本線仍從快照建立完成版副本，Spec Kit文件記載寫回原件；本PR未改業務決策或遠端Google權限。
