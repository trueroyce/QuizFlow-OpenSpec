# QuizFlow｜OpenSpec

老師匯入 Guided Notes，學生分組搶答。速度模式維持最快有效提交；新增正確性模式由教師逐小題判定、公布後回填勝出答案。現已提供可操作的本機版本：教師登入、建組、單題／題組匯入及映射確認、分組作答、即時監看、結束與結果、Excel／CSV 下載。資料使用真實 PostgreSQL，正常重啟保留活動與答案。

**2026-11-17九項更新：** 在既有產品新增題文開關、獨立CSV明細、選用同網路QR、獨立投影、人工正確性／公布鎖定、匯出統計、按題回顧、同班多輪與草稿續做。操作見[九項交接](docs/NINE-ITEMS-HANDOFF.md)。Royce確認本輪可交.xlsx回填副本，原件保持不變；原生Google整合保留，本輪只做模型回歸，真實帳號與手機測試分開標示。正式共同V&V仍待新同學執行，不能宣稱課程驗收全過。

## 啟動與操作

以下是啟動既有產品，不需要重新初始化OpenSpec。先clone本repo，所有命令在repo根目錄執行。使用Node.js **24.22.1(x64 Windows)**、pnpm **11.25.0**；內建資料庫由`embedded-postgres@17.11.0-beta.19`提供PostgreSQL17.11，**不需另外安裝系統PostgreSQL**。首次安裝需網路下載套件及平台資料庫二進位檔。

### Windows x64(PowerShell)

先從[Node.js官方下載](https://nodejs.org/en/download)準備指定Node版本，並依[pnpm官方安裝說明](https://pnpm.io/installation)準備指定pnpm版本，確認兩者所在目錄在目前終端機PATH。不要為此關閉安全性或修改全機ExecutionPolicy。

```powershell
node --version
pnpm.cmd --version
# 應分別顯示v24.22.1及11.25.0
pnpm.cmd install --frozen-lockfile
pnpm.cmd build
pnpm.cmd dev
```

使用`pnpm.cmd`可避開PowerShell阻擋`pnpm.ps1`的情況。Windows ARM64原生Node不是本次驗證範圍，不能直接套用x64成功結論。

### macOS(Terminal)

準備Node24.22.1及pnpm11.25.0，先以`node --version`、`pnpm --version`確認。macOS ARM64已有repo歷史驗證；本次未重跑，Intel未驗證。

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm dev
```

`啟動開發環境.command`是既有Mac便利入口，不代表免裝前置工具；遇錯先用上述Terminal命令查看訊息。不要把Windows的node_modules搬到Mac。

### 開啟與首次登入

開啟 **http://127.0.0.1:5173**，API為3000，資料庫為55432。首次教師登入在登入頁展開「使用本機教師密碼檔」，選取該次資料目錄的`teacher-password.txt`。預設位置依程式為使用者家目錄下`.quizflow-local/<checkout識別碼>/`(Windows通常從`$HOME`尋找；Mac為`~`)；若設定`QF_DATA_DIR`則以它為準。不要分享密碼檔或提交Git。此次Windows驗證使用隔離暫存資料目錄，**未以正常預設資料位置完成持久化啟動驗證**。

.xlsx本機示範不需登入Google；[Google設定](docs/GOOGLE-SHEETS.md)是另外的選用流程，本次未測。

1. 老師建立活動及組別，選擇官方單題／題組範例，或上傳 `.xlsx`。
2. 核對題目、子題及工作表／答案格；必要時校正或排除題目，再儲存並確認映射。
3. 展開組別加入資訊，將各組專用網址與該組密碼分別交給學生。在同一部電腦測試時使用畫面提供的不同 `*.localhost` 網址，分開各組登入狀態；同組可用另一個隔離瀏覽器工作階段加入。
4. 老師開始活動；學生可自由選題，題組須一次填齊所有小題。每組每題只接受第一筆有效提交，已答唯讀；賽中看不到他組答案或順位。
5. 老師二次確認結束後，學生才看完整結果。老師可下載原版面完成版 Excel 或全部有效提交 CSV。最快代表提交順序，**不代表答案正確**。

預設為單機示範，只監聽 loopback，其他組員需 clone 並在自己的電腦啟動，不能用你的 `127.0.0.1` 遠端連入。Ctrl+C 停止本輪服務與資料庫，再啟動沿用資料。

### 常見問題、安全停止及平台邊界

- 安裝或啟動失敗：先確認Node/pnpm版本、目前目錄、套件下載與錯誤日誌。此版不依賴全域`initdb`；不要把SpecKit的PostgreSQL修法直接套用。
- 看到舊畫面：確認是本repo的5173服務，不是另一個終端機的舊服務；停止舊服務後重開、重新整理。採編譯版`pnpm start`時，每次更新程式後先`pnpm build`。
- 正常停止：在啟動的終端機按Ctrl+C，等待網站/API/資料庫結束。若埠仍占用，先核對process命令列及資料目錄，不要全域強制終止所有Node/PostgreSQL。
- 保留完整資料目錄及加密金鑰，不刪資料庫來排錯；兩個實驗版本不得共用資料庫。更換checkout位置會改變識別碼，看到空活動可能只是用了另一份資料。
- WSL是另一套Linux環境，僅提供路線說明、未驗證：使用Linux家目錄中的獨立clone及Linux版Node/pnpm，重新安裝依賴；不要共享Windows的node_modules或資料庫目錄。本次Windows成功不依賴WSL。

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

使用 `embedded-postgres@17.11.0-beta.19` 啟動真實 PostgreSQL **17.11**，既有macOS ARM64驗證及2026-11-15原生Windows x64驗證見下表；啟動器為 beta 開發依賴，不作正式部署方案。資料與憑證在同步資料夾外的 `~/.quizflow-local/<識別碼>/`，程式設定POSIX目錄0700、設定與教師密碼檔0600；這不等於已驗證Windows ACL隔離。請保留整個目錄，尤其 `config.json` 的加密金鑰與 `postgres/` 要成對保存。更換 checkout 或 `QF_DATA_DIR` 會使用另一個獨立資料庫。

教師與學生 cookie 分開，HttpOnly／SameSite，伺服器保存 token 雜湊。組密碼保存 salted scrypt hash 與供教師顯示的加密副本。API 使用受限 `quizflow_app` 角色，不能覆寫已接受答案；管理角色只用於本機初始化與 migration。HTTP 僅用於 loopback 示範，不宣稱正式 HTTPS 部署安全性。

預設 API `127.0.0.1:3000`、DB `127.0.0.1:55432`、網站 `127.0.0.1:5173`；環境變數見 `.env.example`，不自動讀 `.env`。分開啟動可依序 `pnpm db`、`pnpm db:migrate`、`pnpm build`、`pnpm start`，編譯版網站使用 API 的 3000 埠。不要刪資料庫排錯。

## 驗證與組員交接

```sh
pnpm check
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
