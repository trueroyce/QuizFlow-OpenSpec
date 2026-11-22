# QuizFlow｜OpenSpec

QuizFlow是課堂分組搶答工具。教師匯入Guided Notes、確認答案格並開賽，學生用活動碼和組別密碼加入。教師結束活動、查看結果，再把勝出答案回填到學習單完成版。

## 第一次使用

需要Node.js 24.x（至少24.22.1）、pnpm 11.25.0、網路及可寫入的本機空間。資料庫由專案啟動，不用另裝Python、uv或系統PostgreSQL。OpenSpec與Spec Kit的安裝方式和本機資料不共用。

1. 從[Node.js官網](https://nodejs.org/en/download)安裝指定版本，再開一個新的終端機。
2. 確認工具版本。若還沒有pnpm 11.25.0，執行下方安裝命令；已有指定版本可跳過安裝。

   ```powershell
   node --version
   npm.cmd install --global pnpm@11.25.0
   pnpm.cmd --version
   ```

   macOS使用`npm`及`pnpm`。Windows若PowerShell擋住`.ps1`，使用`.cmd`，不需改全機執行原則。
3. 將專案完整clone到自己的電腦，不要複製別人的套件、資料庫或密碼檔。

## 啟動與登入

- **Windows x64**：雙擊專案根目錄的`start-quizflow.cmd`。
- **macOS**：在專案根目錄執行`node tools/launch.mjs`，也可使用`啟動開發環境.command`。若檔案沒有執行權限，使用前述Node命令即可。
- 初次啟動會安裝鎖定套件並建置。看到`QuizFlow environment ready`後，開啟啟動視窗所示網址，預設為[http://127.0.0.1:5173](http://127.0.0.1:5173)。
- **教師**：點「我是教師」，展開「首次登入：使用本機教師密碼檔」，選取啟動視窗顯示位置的`teacher-password.txt`。這是本機密碼，不是GitHub密碼；不要分享或提交該檔。
- **學生**：點「我是學生」，按教師提供的活動碼、組別與組別密碼加入。本機網址無法供其他裝置連入；同網路手機加入及QR設定見[九項操作交接](docs/NINE-ITEMS-HANDOFF.md)。

停止時回原啟動視窗按Ctrl+C並等服務停止。重開時再執行啟動器；沿用同一資料目錄才會看到原活動。不要為了排錯刪除資料庫或更換密碼檔。

## 一堂課怎麼操作

1. **備課**：建立活動和組別、匯入學習單，核對題號、小題及答案格。答案格依來源內容辨識，不寫死座標；必要時人工校正後儲存並確認映射。
2. **開賽**：選速度或正確性模式，再開始活動。學生可自由選題；題組須一次填齊，同組同題只採第一筆有效提交。
3. **結算**：速度模式按有效提交順位；正確性模式由教師逐小題判定，再正式公布。教師可另開投影頁、查看結果及下載CSV。
4. **回填或換單**：取得對應來源的完成版。準備下一輪時可沿用班級和組別，原輪結果保留。詳細步驟見[九項操作交接](docs/NINE-ITEMS-HANDOFF.md)。

## 課程交付：使用線上Google Sheets

**課程要求直接讀寫線上Google Sheets。** 請依[Google Sheets操作說明](docs/GOOGLE-SHEETS.md)完成授權，在教師頁選取線上學習單，核對映射，結算後建立Google答案完成版並開啟核對。`.xlsx`只供本機練習或備援，不能替代課程要求的線上讀寫。

目前OpenSpec會從凍結快照建立另一份**線上Google Sheets完成副本**，只回填確認的答案格並讀回檢查，不改原始試算表或快照。助教是否接受這個副本、而非更新同一份原始試算表，仍待確認。

## 排錯與延伸資料

- 啟動失敗、埠占用、中文路徑、搬移既有資料或找不到密碼檔：[環境設定與排錯](docs/LOCAL-SETUP.md)。不要強制停止不明程序或修改全機安全設定。
- 開發與驗證：[交付狀態](docs/STATUS.md)、[啟動器驗證範圍](docs/verification/LOCAL-LAUNCHER-2026-11-22.md)、[驗收案例](docs/ACCEPTANCE.md)。
- OpenSpec文件：[Proposal](openspec/changes/build-quizflow-v1/proposal.md)、[規格](openspec/changes/build-quizflow-v1/specs/guided-notes/spec.md)、[Design](openspec/changes/build-quizflow-v1/design.md)、[Tasks](openspec/changes/build-quizflow-v1/tasks.md)。
