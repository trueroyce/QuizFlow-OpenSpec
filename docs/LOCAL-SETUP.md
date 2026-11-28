# 本機環境設定與排錯

這份說明供第一次接手 OpenSpec 的同學使用。正常啟動請先讀 [README](../README.md)；本頁處理進階設定與既有安裝。不是 Spec Kit 的安裝流程。

## 工具與啟動入口

| 工具 | 要求 | 用途 |
|---|---|---|
| Node.js | 24.22.1 或較新的 24.x，未接受 25.x | 執行網站與 API |
| pnpm | 11.25.0 | 依 `pnpm-lock.yaml` 安裝套件 |
| PostgreSQL | 套件自帶 17.11 | 保存活動、答案與工作階段；不用安裝系統服務 |

Windows：`start-quizflow.cmd`。macOS：`node tools/launch.mjs` 或 `啟動開發環境.command`。這些入口使用同一個啟動器，不需要 Codex、Python 或 OpenSpec CLI 的全域安裝。

Node 可從 [官方網站](https://nodejs.org/en/download)安裝。pnpm 先確認 `node --version` 正確，再執行 `npm.cmd install --global pnpm@11.25.0`（macOS 使用 `npm`）。若無全域安裝權限，依 [pnpm 官方安裝方式](https://pnpm.io/installation)選使用者可寫入的工具目錄；不要關閉電腦安全設定。

### 免安裝工具設定

1. 從 [Node.js 24.22.1 官方下載目錄](https://nodejs.org/dist/v24.22.1/)下載`node-v24.22.1-win-x64.zip`，將其中整個`node-v24.22.1-win-x64`資料夾解壓至專案的`.local/tools/`。確認其內有`node.exe`。
2. 在專案根目錄開PowerShell，用解壓縮的Node.js安裝本專案使用的pnpm，不變更全機設定：

   ```powershell
   $nodeBin = Join-Path $PWD ".local\tools\node-v24.22.1-win-x64"
   $env:Path = "$nodeBin;$env:Path"
   npm.cmd install --prefix ".\.local\tools\pnpm" pnpm@11.25.0
   .\start-quizflow.cmd --check
   ```

3. 預檢通過後，可直接從檔案總管雙擊`start-quizflow.cmd`。啟動器會先使用這份本機工具。`.local`不會提交Git，啟動器不會自行下載Node或pnpm。

## 啟動器會做什麼

1. 檢查 Node／pnpm、參數、路徑，以及網站／API／DB 三個連接埠。已有程序占用時停止，不殺程序。
2. 建立本機執行目錄，設定獨立套件與暫存路徑，將選定位置存入 `.local/launcher.json`。
3. 執行 `pnpm install --frozen-lockfile`。第一次或指定 `--build` 時建置網頁；安裝失敗不繼續啟動。
4. 啟動原有資料庫、migration、API 與 Vite。看到 `environment ready` 才開網站。

所有服務預設只監聽本機。只有依下節明確指定LAN位址，才開放同網路裝置加入。啟動器不改防火牆、不設定Google帳號，也不自動刪除資料。

## 在同一網路啟動macOS

先在「系統設定 → Wi-Fi → 詳細資訊 → TCP/IP」查電腦的私有IPv4，並讓學生連同一個可信任的Wi-Fi。停掉原本的服務後，在專案根目錄執行（請用實際位址取代下列範例）：

```sh
export QF_LAN_HOST=192.168.1.20
export QF_JOIN_BASE_URL="http://$QF_LAN_HOST:5173/"
node tools/launch.mjs
```

Windows請用[README的掃碼步驟](../README.md#在同一wi-fi讓學生掃碼加入)。要恢復單機模式，停止後關閉終端機，從新視窗正常啟動。

## 資料位置與中文路徑

Windows 的 PostgreSQL 在此機器的中文使用者路徑曾發生 `invalid byte sequence for encoding UTF8`；資料與程式套件都需要英文路徑，只改資料夾不足以解決。

- Windows 英文使用者路徑，以及 macOS：預設執行目錄為 `~/.quizflow-local/<checkout識別碼>`。
- Windows 中文使用者路徑：預設使用系統磁碟的 `QuizFlowLocal/openspec-<checkout識別碼>`，例如 `C:\QuizFlowLocal\openspec-0123456789ab`。
- 新資料預設放執行目錄的 `data`；若舊預設位置已存在 `config.json`，會優先保留舊資料選擇。舊路徑含中文時明確停止，請先備份再搬移，不能默默改成空資料庫。
- 套件放在 `packages`，暫存放在 `tmp`。已有合法的英文套件目錄時沿用，避免重新建立正在使用的依賴。Windows資料庫只用本機TCP，不另建Unix socket。
- 新建 Windows 執行／資料目錄會限制目前使用者與 SYSTEM 存取；既有目錄不自動改 ACL，請自行確保其他帳號無權讀取。不能用 POSIX 0600 宣稱 Windows 權限驗證。

**啟動視窗印出的資料位置最準確。** `config.json`、`postgres`、密碼檔與其他來源資料必須完整保存；不要只搬資料庫，否則加密金鑰可能不匹配。不要放進 Git、Google Drive／OneDrive 同步目錄或共用資料夾。

如預設磁碟沒有建立資料夾的權限，可指定自己有權限的英文目錄（以下路徑只是範例）：

```powershell
.\start-quizflow.cmd --runtime-dir D:\QuizFlow\openspec
```

第一次成功準備後，設定保存在 `.local/launcher.json`。下次雙擊即可沿用。專案搬家時也要保留這份本機設定；遺失設定會依新路徑計算識別碼，可能看到另一個空資料庫。

## 沿用既有安裝與資料

若先前已按照舊 README 手動安裝：

1. 停止這份專案的服務，確認 API、網頁、資料庫已停止。
2. 完整備份舊資料目錄。指定既有資料時，例如：

   ```powershell
   .\start-quizflow.cmd --runtime-dir C:\QuizFlowLocal\openspec-runtime --data-dir C:\QuizFlowLocal\my-existing-data
   ```

3. 若舊套件在中文路徑，啟動器會拒絕繼續。將專案根目錄 `node_modules` **改名保留**為 `.local/old-node_modules`（先建立 `.local`，確認目的地不存在），再重新啟動。不要在服務仍執行時操作，不要刪資料庫。新安裝只搬套件，不搬活動資料。
4. 舊資料本身位於中文路徑時，服務停止後把**整份資料**複製到自己的英文目錄，使用 `--data-dir` 指向副本；確認活動與匯出正常前保留原件。不要同時開兩個程序指向同一份資料庫。

`--data-dir`／`QF_DATA_DIR` 優先於已保存設定；`--runtime-dir`／`QF_RUNTIME_DIR` 優先於已保存執行目錄。切換後會保存新位置。任何指定路徑必須在專案之外，Windows 路徑必須為純 ASCII。macOS 仍可用一般使用者家目錄。

## 預檢、更新、連接埠與停止

```powershell
.\start-quizflow.cmd --check
.\start-quizflow.cmd --setup-only --build
.\start-quizflow.cmd --build
```

- `--check`：只預檢，不安裝或啟動；服務已開時會指出埠占用。
- `--setup-only`：準備環境後結束，不啟動資料庫。
- `--build`：重新建置；日常直接啟動會載入目前原始碼。
- 未知參數會報錯，不會默默忽略。無人值守執行 Windows `.cmd` 時可設 `QUIZFLOW_NO_PAUSE=1`，避免錯誤後等待按鍵。

預設網站5173、API3000、資料庫55432。要與另一份 OpenSpec 同時測試，三個埠和資料目錄都要分開，例如在同一個 PowerShell 視窗：

```powershell
$env:QF_WEB_PORT = '5273'
$env:QF_API_PORT = '3100'
$env:QF_DB_PORT = '55532'
.\start-quizflow.cmd --runtime-dir C:\QuizFlowLocal\openspec-second --data-dir C:\QuizFlowLocal\openspec-second\data
```

網址此時是 `http://127.0.0.1:5273`。埠設定只作用於這個終端機及子程序，不寫入 `.local/launcher.json`。下次一般雙擊仍用預設埠；Google callback 設定必須與實際來源一致。Spec Kit 的8000／54330與 OpenSpec 預設埠不同，但資料也仍須分開。

停止時在原視窗按 Ctrl+C，等待資料庫停止；Windows 若顯示 `Terminate batch job (Y/N)?`，輸入 `Y` 結束啟動視窗。不要結束所有 Node 程序，也不要把關掉瀏覽器當成停止伺服器。

## 開發者測試

新啟動器可用 `node --test tests/launcher.test.mjs` 做不需資料庫的預檢測試。其他既有測試仍依專案 scripts 執行。

在 Windows 手動跑 pnpm 時，請沿用啟動器印出／設定檔記錄的執行目錄。`--config.virtual-store-dir` 必須與 `node_modules/.modules.yaml` 中的實際目錄一致，否則 pnpm 可能要求重建套件。以下只適用套件位於該執行目錄 `packages` 的新安裝：

```powershell
$runtime = 'C:\QuizFlowLocal\openspec-你的識別碼'
$env:TEMP = Join-Path $runtime 'tmp'
$env:TMP = $env:TEMP
pnpm.cmd --config.virtual-store-dir="$runtime\packages" install --frozen-lockfile
pnpm.cmd --config.virtual-store-dir="$runtime\packages" check
pnpm.cmd --config.virtual-store-dir="$runtime\packages" test:launcher
pnpm.cmd --config.virtual-store-dir="$runtime\packages" test:environment
pnpm.cmd --config.virtual-store-dir="$runtime\packages" test
pnpm.cmd --config.virtual-store-dir="$runtime\packages" build
```

執行安裝／更新前先停止同一 checkout 的服務。確認 `node --version` 符合要求；若使用 portable Node，先把該資料夾加到本終端機 PATH。pnpm 11 可能在執行 script 前檢查安裝設定，故先明確執行上面的鎖定安裝；若要求重建套件，回到「既有安裝」處理，不強制清除。測試使用合成資料與獨立暫存 DB；全套測試不等於人工課堂驗收。macOS 使用 `pnpm`，並設定 `TMPDIR` 至執行目錄 `tmp`。

## 支援範圍與目前限制

本輪新版啟動器的實測結果見 [環境驗證紀錄](verification/LOCAL-LAUNCHER-2026-11-22.md)。Windows x64 與中文路徑是本輪主驗證範圍；macOS、Windows ARM64、WSL及實體手機不能援用這次結果。不要跨系統複製 `node_modules` 或資料庫。

本機可啟動不等於正式公開部署；不要把服務直接公開到網際網路。Google 功能與課程交付缺口見 [README](../README.md) 及 [STATUS](STATUS.md)。

共同規格檔由 `.gitattributes` 固定LF，以維持基線manifest雜湊；不要讓編輯器轉成CRLF。若是舊Windows checkout更新後仍有換行問題，先保留自己的修改，再取得乾淨checkout確認；不要修改manifest來掩蓋差異。
