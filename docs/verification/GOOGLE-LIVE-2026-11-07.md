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

## 移位多表與真實副作用後回覆遺失

同一產品commit8d34f31，另建專用題組副本，插入3列／2欄、改tab名稱、加第二張備註表，包含公式=1+2、note及填色。動態mapping實際為J8/J9、J11/J12、I14/I16，與獨立oracle相同，兩張tab都保留。這份來源是產品從Picker已選的來源再建立的測試副本，無須廣域scope。

由GoogleService使用真實Google transport，在Google copy回應完整取得後刻意丟棄一次；初次unknown，查證appProperties找回唯一snapshot，只有一次copy。正式HTTP活動確認／開始／提交第一題／結束後，完成版Google寫入成功後再丟棄回覆一次；初次unknown，查證讀回後verified，只有一次write、共兩次copy（snapshot與completed各一）。不是模擬Google成功，只有本機回覆遺失是故障注入。

快照完成後僅修改這個專用variant的原件備註，completed仍由凍結snapshot複製，不包含新內容；snapshot fingerprint未變、第二tab原公式／note／格式保留，兩份官方範例副本未改。另用不存在／未選取ID讀Google，實際404，顯示可理解訊息。未測真實Google429、撤銷／到期、不可copy／不可寫及snapshot篡改完整矩陣，這些不冒稱PASS。

[移位與故障機器結果](google-live-variant-20261107.json)、[實跑腳本](google-live-variant-20261107.mts)。服務層故障注入與HTTP活動測試混合，非全程真人UI；外部均為真實Google API。只有專用variant原件有測試性改動，兩份官方範例副本與所有snapshot均未寫入答案。

## 驗收發現與修正

原生活動原本仍提供Excel完成版下載，但source中的ExcelJS轉換只供parser使用，未攜帶Google完整格式。改為原生活動導向Google完成版，後端Excel出口回422／GOOGLE_NATIVE_EXPORT；Excel來源原流程保留。新增測試確認原生活動不能誤下載中介Excel。這項修正另有完整回歸與build證據，不以文件靜態檢查代替產品測試。

## 下載出口修正後回歸與重啟驗證

修正固定commit：`6dfdc4d068d7dc2f1f4bf21a351e652f931f3085`。`pnpm test` 65/65 pass、0fail、0skip；包含新增原生來源Excel出口422防護，既有Excel來源輸出回歸仍通過。[完整原始輸出](google-live-regression-20261107.txt)。`pnpm build`（含tsc）與`pnpm openspec validate build-quizflow-v1 --strict`退出0，建置17modules、JS256.96kB。不是另新增65個課程案例。

本機服務重新啟動後，Google連線仍connected=true，10場活動（原7＋本輪3）保留，原生Excel路由422／GOOGLE_NATIVE_EXPORT；相同完成版重新讀回verified，operationId不變。另查原有Excel來源活動，下載200、X-QuizFlow-Verified=true，9595bytes。[重啟後實測結果](google-live-after-restart-20261107.json)、[實測腳本](google-live-after-restart-20261107.mts)。IAB重新載入題組活動，顯示「前往Google完成版」，按下可捲到來源快照與完成版已讀回驗證區塊。[完成版入口截圖](google-live-product-verified-20261107.jpg)。

文件檢查曾因STATUS敘述改寫缺少狀態格式前綴而21/22失敗；依原validator要求恢復「共同限制：PROPOSED」格式，未改共同核定狀態或放寬validator。最後結果另見文件檢查紀錄。

來源切換補測：同一WAITING活動由原生Google改載Excel後，舊google_sources日誌仍保留，但當前derived_hash不同；防護須只匹配當前source_hash。新增獨立回歸：Excel下載200／verified，舊Google出口422／GOOGLE_SOURCE_REQUIRED。最後測試與commit結果另附。

最後固定產品commit：`1fb209a2151d4cd7ecad2ba1e10ce6ca9870c88f`。包含來源切換修正，完整回歸 **66/66 pass、0fail、0skip**：[最終原始測試](google-live-regression-final-20261107.txt)。型別與build、OpenSpec strict退出0：[最終建置紀錄](google-live-build-final-20261107.txt)。服務重新啟動後再跑相同出口／保留資料檢查，結果已更新至[重啟實測](google-live-after-restart-20261107.json)。文件檢查22/22：[紀錄](google-live-documents-20261107.txt)。原65項紀錄是前一修正階段證據，不取代最後66項結果。
