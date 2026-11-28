# QuizFlow｜OpenSpec

QuizFlow是課堂分組搶答工具。教師匯入Guided Notes、確認答案格並開賽，學生用活動碼和組別密碼加入。教師結束活動、查看結果，再把勝出答案回填到學習單完成版。

## 第一次使用

需要Node.js 24.x（至少24.22.1）、pnpm 11.25.0、網路及可寫入的本機空間。資料庫由專案啟動，不用另裝Python、uv或系統PostgreSQL。OpenSpec與Spec Kit的安裝方式和本機資料不共用。

1. 從[Node.js官方版本列表](https://nodejs.org/en/download/releases/)選24.x且至少24.22.1（不要選25.x），再開一個新的終端機。Windows x64若無法安裝，見[免安裝工具設定](docs/LOCAL-SETUP.md#免安裝工具設定)。
2. 確認工具版本。若還沒有pnpm 11.25.0，執行下方安裝命令；已有指定版本可跳過安裝。

   ```powershell
   node --version
   npm.cmd install --global pnpm@11.25.0
   pnpm.cmd --version
   ```

   macOS使用`npm`及`pnpm`。Windows若PowerShell擋住`.ps1`，使用`.cmd`，不需改全機執行原則。
3. 在本機取得專案完整資料夾（GitHub clone或下載ZIP後先解壓縮）。不要複製別人的套件、資料庫或密碼檔。

## 啟動與登入

- **Windows x64**：雙擊專案根目錄的`start-quizflow.cmd`。
- **macOS**：在專案根目錄執行`node tools/launch.mjs`，也可使用`啟動開發環境.command`。若檔案沒有執行權限，使用前述Node命令即可。
- 初次啟動會安裝鎖定套件並建置。看到`QuizFlow environment ready`後，開啟啟動視窗所示網址，預設為[http://127.0.0.1:5173](http://127.0.0.1:5173)。
- **教師**：點「我是教師」，展開「首次登入：使用本機教師密碼檔」，選取啟動視窗顯示位置的`teacher-password.txt`。這是本機密碼，不是GitHub密碼；不要分享或提交該檔。
- **學生**：在同一台電腦開啟本機網址並點「我是學生」，依教師提供的活動碼、組別與組別密碼加入。若使用手機或其他電腦，請依下節啟動。

停止時回原啟動視窗按Ctrl+C並等服務停止。重開時再執行啟動器；沿用同一資料目錄才會看到原活動。不要為了排錯刪除資料庫或更換密碼檔。

## 在同一Wi-Fi讓學生掃碼加入

1. 使用可信任的同一個Wi-Fi。若已經啟動，先在原視窗按Ctrl+C停止。
2. 用Windows的`ipconfig`查看電腦**Wi-Fi網卡的IPv4位址**，例如`192.168.1.20`。不要輸入範例、VPN或`127.0.0.1`。
3. 在專案根目錄開PowerShell，執行：

   ```powershell
   $ip = Read-Host "輸入這台電腦的Wi-Fi IPv4位址"
   $env:QF_LAN_HOST = $ip
   $env:QF_JOIN_BASE_URL = "http://$($ip):5173/"
   .\start-quizflow.cmd
   ```

4. 教師仍從本機網址登入。建立活動後、開始搶答前，讓學生掃備課頁的QR Code或開啟同一個加入連結，再選組別並輸入組別密碼。QR Code只帶活動碼，不含組別密碼。

手機若打不開，先確認兩台裝置連到同一個允許裝置互通的網路。啟動器不修改防火牆。要回到單機使用，停止後關閉這個PowerShell視窗，在檔案總管重新雙擊啟動器。macOS的區網設定見[環境設定與排錯](docs/LOCAL-SETUP.md#在同一網路啟動macos)。

## 一堂課怎麼操作

1. **備課**：建立活動和組別、匯入學習單，核對題號、小題及答案格。答案格依來源內容辨識，不寫死座標；必要時人工校正後儲存並確認映射。
2. **開賽**：選速度或正確性模式，再開始活動。學生可自由選題；題組須一次填齊，同組同題只採第一筆有效提交。
3. **結算**：速度模式按有效提交順位；正確性模式由教師逐小題判定，再正式公布。教師可另開投影頁、查看結果及下載CSV。
4. **回填或換單**：取得對應來源的完成版。準備下一輪時可沿用班級和組別，原輪結果保留。詳細步驟見[九項操作交接](docs/NINE-ITEMS-HANDOFF.md)。

## 課程交付：使用線上Google Sheets

**課程要求直接讀寫線上Google Sheets。** 請依[Google Sheets操作說明](docs/GOOGLE-SHEETS.md)完成授權，在教師頁選取線上學習單，核對映射，結算後按「前往Google完成版」，再按「建立／驗證Google答案完成版」。顯示「已讀回驗證」後，按「在Google Sheets開啟」核對。`.xlsx`只供本機練習或備援，不能替代課程要求的線上讀寫。

結算後，在「Google Sheets匯出與查證」按**寫回原Google Sheets**並確認。系統以匯入時確認的題目位置寫回同一份線上試算表，只填勝出答案，讀回通過後顯示原表連結。Google帳號須有編輯權，且原表自匯入後不得變更。若要保留原表，可改按「另存Google答案完成副本」。來源快照不會被修改。

## 排錯與延伸資料

- 啟動失敗、埠占用、中文路徑、搬移既有資料或找不到密碼檔：[環境設定與排錯](docs/LOCAL-SETUP.md)。不要強制停止不明程序或修改全機安全設定。
- 開發與驗證：[交付狀態](docs/STATUS.md)、[啟動器驗證範圍](docs/verification/LOCAL-LAUNCHER-2026-11-22.md)、[驗收案例](docs/ACCEPTANCE.md)。
- OpenSpec文件：[Proposal](openspec/changes/build-quizflow-v1/proposal.md)、[規格](openspec/changes/build-quizflow-v1/specs/guided-notes/spec.md)、[Design](openspec/changes/build-quizflow-v1/design.md)、[Tasks](openspec/changes/build-quizflow-v1/tasks.md)。
