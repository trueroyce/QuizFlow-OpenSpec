# Task 1.4 開發環境驗證

時間：2026-11-06T04:55:05+08:00（Asia/Taipei）。執行者：Codex；未代填團隊人工驗收。
受測程式 commit：`5dafc7fc0338465f8b5411b6e360f7369d5bbb99`，工作分支 `work/annie-environment`。
驗證使用全新 clone `/private/tmp/quizflow-environment-clean-5dafc7f`，未攜入既有 node_modules、dist、設定或資料庫。完整真實輸出見 [environment-1.4-output.txt](environment-1.4-output.txt)。

## 本切片結果

| 檢查 | 實際結果 |
|---|---|
| `pnpm install --frozen-lockfile` | 退出碼0；由lockfile安裝344個相依套件，指定平台腳本成功 |
| `pnpm check` | 退出碼0；TypeScript檢查通過 |
| `pnpm test:environment` | 退出碼0；2/2；真實PostgreSQL17.11、錯密碼拒絕、migration重跑、健康200／離線503、重啟保留合成資料、設定0600／目錄0700，以及Ctrl+C正常中斷且不傾印連線物件 |
| `pnpm build` | 退出碼0；Vite8.3.5編譯網站成功 |
| `python3 -m unittest discover -s tests -p test_document_scope.py` | 退出碼0；1/1，排除第三方依賴而保留本專案與歸檔規格 |
| `python3 tools/validate_documents.py` | 退出碼0；22/22文件檢查 |
| `pnpm openspec validate build-quizflow-v1 --strict --no-interactive` | 退出碼0；官方OpenSpec1.16.0驗證valid |

乾淨副本另實跑 `pnpm dev`：API `127.0.0.1:3000/api/health`為200，網站`127.0.0.1:5173/`為200，前端`/api/health`代理為200。瀏覽器實際渲染「本機環境已就緒」。修正後亦從Google Drive專案透過根目錄Mac啟動入口成功啟動同一套環境，瀏覽器重新整理確認。

![本機環境頁面](environment-ready.jpg)

## 實作與修復

- React/TypeScript + Fastify + PostgreSQL/ExcelJS依賴固定於package.json及pnpm-lock.yaml；Node24.22.1、pnpm11.25.0。
- DB開發啟動器為`embedded-postgres@17.11.0-beta.19`，目前只實測macOS ARM64；beta是Node啟動器的版本標籤，此工具不作部署方案。
- 開發DB只聽loopback、使用SCRAM；隨機開發密碼與執行資料保存在同步資料夾外的本機目錄。初始化時以umask0077保護套件暫存密碼檔。無真實學生資料或教師帳號seed。
- 首輪發現CSS型別宣告缺漏，已補Vite型別並通過編譯。
- 安裝套件後原文件檢查器會掃第三方node_modules README，已改為略過相依／生成目錄並補範圍回歸；本專案及archive仍檢查。
- 首次Ctrl+C實測發現idle DB連線錯誤未處理，已修正並加入真實程序群組回歸；接受正常退出0或SIGINT標準碼130，仍驗證不傾印秘密、服務確實停止及資料保留。

## 範圍與限制

task 1.4的乾淨環境啟動驗證已完成，可勾選。這些是環境測試，**不是93項產品QF／GS或人工驗收**；產品ledger／traceability均維持NOT_RUN。沒有教師授權、建組、題目解析、提交交易、正式業務schema、GoogleOAuth或Sheets copy/write。

共同限制維持PROPOSED；EXT-01/02/03仍未決。不改47FR、10DEC、共同P1或公平delay／排序規則。不Sync／Archive、不push／部署。本輪依HackMD第4.3節只完成環境切片並停下供檢查。

## 下一步與來源

下一段依tasks與真正前置證據選取；1.1共同審核、1.3共同限制核定仍需團隊紀錄，不能由環境成功代填。1.5文件來源／權限盤點已有初步接手紀錄；3.6仍需1.4、1.5、3.1～3.3與該次Google操作授權。

重新下載核對[OpenSpec操作手冊](https://hackmd.io/@mncP-GZwSDuid7KqZJxfWg/S1t9unKpfx)：第1節明示「先推進不受影響的匯入、來源保護與環境工作」；第4.1仍寫共同數值待確認；第4.3明確以1.4為第一個Apply切片。此次fetch遠端main未發現較新提交，不將待確認誤作所有工作停點。
