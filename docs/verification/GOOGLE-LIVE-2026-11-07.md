# 真實Google Sheets驗收｜2026-11-07

受測產品commit：`8d34f31a852c1468955e46d012da7744944f1aaf`。執行：Codex，macOS ARM64／Node24.22.1／PostgreSQL17.11，時間Asia/Taipei。使用者本人完成Google測試應用程式提示及帳號grant；實際callback精確驗證drive.file，configured=true、connected=true。本紀錄是AI執行與視覺核對，非使用者人工簽核。

## 真實產品路徑

教師UI透過正式Google Picker分別選取兩份專用官方範本副本及未公開輸出資料夾。第一次未選資料夾前Google檔案API回404，Picker選取後可用，符合逐檔存取邊界。沒有採用助理connector token、擴大OAuth scope或更改共享。來源快照由產品建立，讀回後才啟用；UI確認動態映射。作答階段以真實HTTP API登入三個獨立member sessions（A1/A2/B1）、兩組提交、正式結束；winner來自產品資料庫，非直接指定完成版答案。

- 單題：6題／6格，oracle G5/G7/G9/G11/G13/G15；兩組共10筆有效提交，5格winner，第6格未作答保持原值。
- 題組：4題／6格，oracle H5/H6、H8/H9、G11/G13；兩組共6筆有效提交，5格winner，第4題未作答。小題標記G5/G6/G8/G9未改；每題全部小題來自同一組。
- =1+1、+1、-1、@樣貌、001、中文、emoji、換行與1800字答案均以stringValue讀回；未變公式／數字。單題與題組都整本fingerprint符合expected，原件／snapshot前後指紋相同，三ID互異。
- 同組第二成員重送回already_submitted、保留舊答案；ACTIVE各member回應只有own，沒有results或groups。重複匯出回同operation及同completed，不額外建立副本。
- Google Sheets實際開啟兩完成版，AI視覺確認題目、合併欄位、框線及小題標記仍在，=1+1顯示原字串；1800字沿用原範本不換行格式，會向右溢出，未為美化擅改格式。下半部／逐格人工覆核仍待使用者。

[單題機器證據](google-live-single-20261107.json)、[題組機器證據](google-live-grouped-20261107.json)、[單題開表](google-live-single-open-20261107.jpg)、[題組開表](google-live-grouped-open-20261107.jpg)、[實際HTTP流程腳本](google-live-flow-20261107.mts)。腳本須從repo執行，以本機密碼檔登入，不印密碼／session／Google token；僅允許兩份已指定測試來源，既有ENDED活動不供重跑。執行命令：`pnpm exec tsx /private/tmp/qf-real-flow.mts <activityId> single|grouped`。

第一次單題腳本誤以為第二成員重送應回409，實際既有產品契約是200／already_submitted。修正腳本預期後接續同場ACTIVE測試，原首答保留；沒有為配合測試更動產品契約。Chrome原頁建立活動後出現空白但無console error；IAB正常載入相同活動並完成Picker。Chrome新分頁可正常開Google Sheets，空白原因尚未確認，沒有關閉使用者擴充功能。

## 門檻與限制

本輪不是所有GS已PASS：GS-F02仍需未知變體及衝突、GS-F06完整失權／撤銷／限流、GS-F07故障與篡改矩陣，GS-F04／08使用者人工開表覆核仍待補。成功分支與未覆蓋分支分開記錄；ENG-06、OpenSpec完整任務及EXT-01／02／03不因本輪通過而關閉。Cloud範圍宣告表仍未保存；實際授權scope已由callback驗證精確drive.file。沒有發布OAuth應用、合併、部署或課程提交。
