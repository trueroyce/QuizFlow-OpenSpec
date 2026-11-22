# QuizFlow｜OpenSpec

老師匯入 Guided Notes，學生分組搶答。速度模式維持最快有效提交；新增正確性模式由教師逐小題判定、公布後回填勝出答案。現已提供可操作的本機版本：教師登入、建組、單題／題組匯入及映射確認、分組作答、即時監看、結束與結果、Excel／CSV 下載。資料使用真實 PostgreSQL，正常重啟保留活動與答案。

**2026-11-17九項更新：** 在既有產品新增題文開關、獨立CSV明細、選用同網路QR、獨立投影、人工正確性／公布鎖定、匯出統計、按題回顧、同班多輪與草稿續做。操作見[九項交接](docs/NINE-ITEMS-HANDOFF.md)。Royce確認本輪可交.xlsx回填副本，原件保持不變；原生Google整合保留，本輪只做模型回歸，真實帳號與手機測試分開標示。正式共同V&V仍待新同學執行，不能宣稱課程驗收全過。

## 第一次使用：先準備環境

OpenSpec 與 Spec Kit 是兩個不同程式，安裝方式不能互換。本專案使用 **Node.js 24.22.1（或較新的 24.x）＋pnpm 11.25.0**。內建 PostgreSQL 17.11，**不用另外安裝 Python、uv 或系統 PostgreSQL**。首次安裝需要網路與可寫入的本機空間。

1. 從 [Node.js 官方網站](https://nodejs.org/en/download)安裝 24.x（至少 24.22.1）。Windows 本輪驗證 x64。
2. 開啟新的終端機，確認版本並安裝指定 pnpm：

   ```powershell
   node --version
   npm.cmd install --global pnpm@11.25.0
   pnpm.cmd --version
   ```

   macOS 將 `npm.cmd`／`pnpm.cmd` 改成 `npm`／`pnpm`。已有 pnpm 11.25.0 就不用重裝。PowerShell 若擋住 `.ps1`，使用 `.cmd`，不必修改全機執行原則。
3. 將完整專案 clone 到自己的電腦；不要複製別人的 `node_modules`、資料庫或密碼檔。詳細設定見 [環境與排錯](docs/LOCAL-SETUP.md)。

## 啟動與登入

### Windows

**雙擊根目錄的 `start-quizflow.cmd`**。第一次會檢查工具版本、安裝鎖定套件並建置網頁，請保持終端機開啟。看到 `QuizFlow environment ready` 才代表網站已啟動。

### macOS

終端機切換到專案目錄，執行：

```sh
node tools/launch.mjs
```

也可使用根目錄 `啟動開發環境.command`（若沒有執行權限，先 `chmod +x 啟動開發環境.command`）。新版啟動器本輪只實測 Windows；macOS 需依 [驗證範圍](docs/verification/LOCAL-LAUNCHER-2026-11-22.md)看待，不能把舊版的成功紀錄當作新版結果。

### 網址與教師密碼

- **老師與學生入口：[http://127.0.0.1:5173](http://127.0.0.1:5173)**，在頁面選擇角色。
- 教師首次登入：展開「使用本機教師密碼檔」，選擇啟動視窗印出的 `teacher-password.txt`；也可開啟該檔，複製密碼登入。密碼由系統自動產生，不是 GitHub 密碼，與 Spec Kit 的密碼不同。
- 學生使用老師提供的活動碼與各組密碼。
- 停止：回啟動視窗按 **Ctrl+C**，等待服務停止。正常停止、重啟會保留活動與答案。
- 重開機後：先啟動程式，再開網站。桌面網址捷徑只會開瀏覽器，不會啟動伺服器。

啟動器會將本機路徑存到 `.local/launcher.json`（Git 忽略），之後沿用同一資料。Windows 中文使用者名稱會採純英文的獨立執行目錄；資料位置以啟動視窗為準。不要刪資料庫來排錯，也不要和 Spec Kit 共用資料。

## 一堂課怎麼操作

1. **備課**：教師登入、建立活動與組別，匯入學習單或選官方範例。核對題號、子題與答案格，必要時校正，儲存並確認映射。開賽前選擇速度／正確性模式及是否顯示支援的 .xlsx 題文。
2. **入場**：將活動碼與各組密碼分別交給學生。在同一電腦測試時，使用頁面提供的不同 `*.localhost` 組別網址或不同瀏覽器設定檔，避免工作階段混用。
3. **作答**：教師開始後，所有題目同時開放。題組須一次填齊；同組同題只接受第一筆有效提交，其他組仍可繼續提交。
4. **結束**：教師確認結束。速度模式依有效提交順位；正確性模式先逐小題判定，再公布結果。教師可下載完成版學習單、CSV，查看統計與按題回顧。
5. **下一輪**：沿用班級與組別，準備新學習單；舊輪結果保留。詳細功能見 [九項操作交接](docs/NINE-ITEMS-HANDOFF.md)。

## 更新程式與常見問題

- **找不到 Node／pnpm，或版本不符**：依上方步驟安裝，關閉舊終端機再開。可先執行 `node tools/launch.mjs --check` 做預檢；它不安裝套件，也不啟動服務。
- **更新後需要重建**：Windows 執行 `.\start-quizflow.cmd --build`；macOS 執行 `node tools/launch.mjs --build`。
- **中文路徑、權限或套件目錄錯誤**：新安裝由啟動器處理；既有安裝、既有資料搬遷見 [環境與排錯](docs/LOCAL-SETUP.md)。啟動器不會自動刪除舊 `node_modules` 或活動資料。
- **連接埠已被使用**：可能已經開啟同一系統，先回原網址。不要強制關掉不明 Node／PostgreSQL 程序。
- **手機連不上**：預設只供本機使用，手機的 `127.0.0.1` 不是老師電腦。本輪不自動開放區網或更改防火牆；區網 QR 設定見 [九項交接](docs/NINE-ITEMS-HANDOFF.md)。
- **忘記教師密碼**：找啟動視窗所示的密碼檔。若檔案遺失，保留整份資料目錄並交維護者處理，不刪資料庫重設。

## Google Sheets 與驗收範圍

本機 .xlsx 練習不需 Google 登入；Google Cloud 設定與授權另見 [Google Sheets 操作](docs/GOOGLE-SHEETS.md)。兩套系統的 Google 設定與儲存資料各自獨立，不會因為 Spec Kit 能登入就自動套用到 OpenSpec。

目前 OpenSpec 原生路線是從快照產生**完成版副本**。Spec Kit 的文件已記載課程要求直接讀寫線上 Google Sheets、寫回原件；兩套交付口徑仍需團隊依正式課程公告對齊。本次只更新環境與操作文件，不能因此宣稱已符合全部課程要求或完成所有驗收。最新限制見 [STATUS](docs/STATUS.md)。

### 2026-11-15獨立驗證摘要

驗證程式版本[`9c4067f`](https://github.com/trueroyce/QuizFlow-OpenSpec/commit/9c4067fd24f17bc6da9be963dc0fff9da2e2e0f8)，未修改產品程式。

| 平台／項目 | 證據與界線 |
|---|---|
| Windows 11 25H2 x64、Chrome157 | Node24.22.1、pnpm11.25.0；frozen install、build、dev通過；隔離暫存資料 |
| 三個.xlsx瀏覽器流程 | 單題、題組、移位工作表，教師＋A1/A2＋B1隔離登入；匯入/確認映射/開始/提交/結束取消與確認/下載已操作 |
| 回填與保密 | 移位格I8/I10正確、原G5未誤寫；非目標內容與來源保留；賽中未暴露他組資料；題組缺答遭拒絕 |
| 安全停止 | Ctrl+C後5173/3000/55432無殘留服務 |
| macOS ARM64 | 既有repo證據，本次未重跑 |
| macOS Intel、WSL、Google流程 | 本次未驗證 |

上述是合成資料的獨立瀏覽器操作，不代表所有需求、實際課堂或人工驗收已通過。既有其他測試紀錄仍依其原日期與範圍閱讀。

## 匯入、回填與資料限制

動態尋找題號／作答欄、合併格主格及子題，不固定題數或答案座標。官方單題為 6 題 6 格，題組為 4 題 6 格；另有移位、改工作表名稱及未知 7 題變體自動測試。多工作表重複題號需教師處理警告。損毀檔、巨集、外部連結、加密或超限檔明確拒絕；目前不支援任意工作簿結構。

完成版只在原 ZIP／XML 工作簿內修改確認目標格，以文字寫入 winner，驗證非目標內容與讀回值後才提供下載；不改來源、未作答格或子題標記。CSV 對公式開頭等危險文字加前置單引號，Excel 保留原始文字與換行。尚需人工以 Excel／Sheets 開啟覆核，原生 Sheets 驗證另列未完成。

開發預設沿用 `common/SHARED-LIMITS.md` 的 **PROPOSED** 值：2–20 組、每小題 1–2000 Unicode code points、以 ECMAScript trim 判斷空白但保留原字串；xlsx 壓縮 10 MiB／解壓 50 MiB、最多 50 題／100 小題；登入失敗 10 次／60 秒後封鎖 60 秒；工作階段閒置 8 小時／絕對 24 小時。尚未冒稱兩組正式核定。

## 私密資料與資料庫

使用 `embedded-postgres@17.11.0-beta.19` 啟動真實 PostgreSQL **17.11**，既有macOS ARM64驗證及2026-11-15原生Windows x64驗證見下表；啟動器為 beta 開發依賴，不作正式部署方案。資料與憑證放在啟動器顯示的本機目錄；直接執行舊 `pnpm dev` 時仍預設 `~/.quizflow-local/<識別碼>/`。新版啟動器建立 Windows 目錄時限制為目前使用者與 SYSTEM；既有目錄不自動改權限。POSIX 使用0700／0600。請保留整個目錄，尤其 `config.json` 的加密金鑰與 `postgres/` 要成對保存。更換 checkout 或 `QF_DATA_DIR` 會使用另一個獨立資料庫。

教師與學生 cookie 分開，HttpOnly／SameSite，伺服器保存 token 雜湊。組密碼保存 salted scrypt hash 與供教師顯示的加密副本。API 使用受限 `quizflow_app` 角色，不能覆寫已接受答案；管理角色只用於本機初始化與 migration。HTTP 僅用於 loopback 示範，不宣稱正式 HTTPS 部署安全性。

預設 API `127.0.0.1:3000`、DB `127.0.0.1:55432`、網站 `127.0.0.1:5173`；環境變數見 `.env.example`，不自動讀 `.env`。分開啟動可依序 `pnpm db`、`pnpm db:migrate`、`pnpm build`、`pnpm start`，編譯版網站使用 API 的 3000 埠。不要刪資料庫排錯。

## 驗證與組員交接

先依 [環境與排錯](docs/LOCAL-SETUP.md) 的「開發者測試」設定與啟動器相同的套件／暫存路徑，再執行：

```sh
pnpm check
pnpm test:launcher
pnpm test
pnpm build
pnpm openspec validate build-quizflow-v1 --strict --no-interactive
python3 tools/validate_documents.py
```

`pnpm test` 現在包含進階測試，約需一分鐘；只跑進階可用 `pnpm test:advanced`。自動測試使用獨立暫存 DB／合成答案；包含動態工作簿、權限隔離、同組多裝置、同題唯一提交、提交／結束兩種鎖序列、賽中資料保密、回填、重啟保存等。瀏覽器操作另驗證教師＋A1/A2＋B1、結束取消、實際下載與 360px 畫面。**自動測試與瀏覽器自動操作不等於人工驗收或 93 個案例全部通過。**

最新功能與缺口見 [STATUS](docs/STATUS.md)、[產品驗證](docs/verification/PRODUCT-LOCAL.md)、[證據表](docs/evidence/test-results.csv)、[追溯矩陣](docs/traceability.csv)。[雙組功能對照](docs/FEATURE-COMPARISON.md) 仍是表頭固定 commit 的歷史快照；尚未與另一組共同刷新，不能當本分支即時狀態。

## OpenSpec 與課程流程

沿用活動中 `build-quizflow-v1`，依序查看 [proposal](openspec/changes/build-quizflow-v1/proposal.md)、八個 capability specs、[design](openspec/changes/build-quizflow-v1/design.md) 與 [tasks](openspec/changes/build-quizflow-v1/tasks.md)。官方 CLI **1.16.0**，本輪已實際 Apply 與 strict validate；驗收尚未完成，未 Sync／Archive。

共同規則仍是 [BASELINE](common/BASELINE.md)、[CURRENT-FRD](common/CURRENT-FRD.md) v1.3 的 47 FR、DEC-001～010 與共同 P1。唯一代理指示入口為 [STARTER-PROMPT](prompts/STARTER-PROMPT.md)，約束見 [AGENTS](AGENTS.md)。其他索引：[API](docs/API-CONTRACT.md)、[驗收](docs/ACCEPTANCE.md)、[外部問題](common/OPEN-GAPS.md)、[Sheets 可行性](common/SHEETS-FEASIBILITY.md)、[parity](docs/PARITY.md)、[Demo 與交付](docs/DELIVERY-PLAN.md)。

文件檢查是輔助，不替代產品或人工驗收；已開始實作後不用 `--initial` 倒改進度。仍有雙組審查、原生 Sheets、人工驗收、影片與課程表單待完成；不得因 push／PR 就當作提交課程。

進階套件涵蓋100輪同組競態、50輪20組競爭、join/end與mapping/start雙順序barrier、交易故障rollback、144格權限矩陣、Unicode與工作階段／限流草案邊界、回覆遺失及41個HTTP輪詢context。測量是API回覆至snapshot觀察，不冒充40個瀏覽器視窗或正式commit-to-render SLO。瀏覽器斷線代理 `tests/browser/network-harness.ts` 僅供隔離測試，不由正常啟動器載入、不提供產品故障注入端點。
