# 九項更新操作與V&V交接｜OpenSpec

本輪是既有QuizFlow增量。共同決議見[九項規格](../common/NINE-ITEMS-2026-11-16.md)，沿用build-quizflow-v1，沒有重新初始化、封存、部署或改成SpecKit流程。

2026-11-21補充：下面保留11/17的交接與驗證紀錄；目前課程以[線上Google Sheets要求與未決範圍](GOOGLE-SHEETS.md#交付與驗收邊界2026-11-21)為準，Excel僅作fallback。

2026-11-23補充：本次使用者明確要求OpenSpec原生Google題組可開啟題文，取代下述歷史Excel-only限制；新Change為`google-prompts-review-flow`，SpecKit同步待整合者核對。換來源會清除舊來源未存模式／題文草稿；「開始全部題目」位於答案格核對區之後，停用時說明原因。

2026-11-24補充：活動列表新增「刪除活動」與「查看已刪除活動／復原活動」。進行中或Google待查操作不能刪。雲端輸出從我的雲端硬碟主層選取，Excel下載仍依瀏覽器設定。映射空白時按「自動修復答案格」；已有舊答案須勾選只在完成副本覆寫，再確認映射。公式或不明欄位請校正或取消勾選題目。原件與快照不清空。

2026-11-24加入資訊補充：改到教師工作台每張活動卡的「組別加入資訊」，不必進入活動即可取密碼、學生入口與QR。本機學生網址依活動與組別隔離；先保存未送草稿，再從工作台新入口重開學生頁。本次已整合getRandomValues提交UUID修正並在同瀏覽器雙組合成E2E確認教師收到2筆。

## 啟動與版本

沿用README的Node24.22.1、pnpm11.25.0及平台安裝方式，先`pnpm install --frozen-lockfile`、`pnpm build`，再`pnpm dev`；預設Web127.0.0.1:5173、API3000、DB55432。正常Ctrl+C停止，資料目錄與加密金鑰保留。新的005 migration自動套用，舊活動成為第一輪，舊session／source／submissions／Google加密資料保留；不要刪庫。

本次開發者UI測試因5173已由另一checkout執行，使用獨立合成資料與Web5174/API3001/DB55433，未關閉原服務、未遷移原資料。程式預設port不變。用測試port需同時設定QF_WEB_PORT、QF_API_PORT、QF_DB_PORT與專用QF_DATA_DIR；不要把臨時測試資料位置當正式課堂資料。

## 九項從哪裡操作

|項目|入口與預期|
|---|---|
|B01題文|備課頁「這一輪的模式與題文」，預設關閉。從明確題目欄動態讀各小題提示；Excel與原生Google Sheets均可開啟（2026-11-23使用者增量）。預覽、手動儲存、開賽後鎖定。缺文字只題號，不使用標準答案欄，不提供手動改題文。|
|B02 CSV|已公布輪次結果旁「匯出結果CSV」，完成版Excel是另一個下載。每個有效提交的小題一列，題號／小題／組別／答案／提交序號／原順位／勝出／判定。保留後到、錯誤與未判，未接受者不列。原前7欄位置保留，第8欄新增判定；速度為不適用。|
|B03 QR／連結|備課頁QR區，有明確可達LAN網址才產生本機QR及相同可複製連結。只帶活動碼，仍需組密碼。未設定時明示localhost不是手機網址，不出假QR。|
|B04投影|「開啟獨立投影」開`/projection.html?activity=<根活動ID>`。這是獨立入口與安全DTO，沒有教師管理、密碼、未公布結果。公布後由老師手動顯示既有結果；新輪開始清除舊結果。|
|B05正確性|開賽前選speed／correctness並手動儲存。收件後按各提交／小題判對錯；遇較早未判不能選後者勝出，後順位可未判。正式公布原子鎖定，之後不可改判。speed保持最快有效整題與原計法，correctness每小題勝出1次，無額外題組分。|
|B06統計|收件結果區直接顯示來源、回填格數、未答題數、有提交但無勝出題數／小題數、待確定小題及有效提交筆數。待公布進度標示清楚；所有出口共用同一winner。|
|B07回顧|收件後教師「按題課後回顧」，可展開小題；正確／錯誤／未判定分開。只有該小題所有有效提交全判且分母非零才有比例；speed無答對率。|
|B08換單|已公布輪次「準備下一輪學習單」。同一活動碼、分組、密碼及登入沿用；備課時學生留上一輪，開始才換題。輪次選單可查舊輪並各自下載。模式沿用但開賽前可改，不累積跨輪總榜。|
|B09草稿|模式／題文按手動儲存；映射按儲存校正。只收到伺服器確認才顯示已存，dirty可辨；dirty時UI不能開賽。重開讀已存來源與設定，下一輪草稿不改舊輪。確認映射與儲存草稿仍是不同步驟。|

## 傳輸續測

2026-11-17補測與修正截斷回應懸掛，固定產品b1f3536完整88/88通過；見[續測證據](verification/NINE-ITEMS-FOLLOWUP-2026-11-17.md)。loopback HTTP／Upgrade測試不替代手機實機。

## QR同網路設定與恢復

預設沒有LAN listener。本次未啟用LAN、未改防火牆或權限，也沒有實體手機可交互掃碼，所以B03實機驗收BLOCKED。

只有教師主機持有人確認後，設定`QF_LAN_HOST`為本機實際私網IPv4（10.x、192.168.x或172.16–31.x），`QF_JOIN_BASE_URL`為相同IP及Web port的完整http來源，例如`http://192.168.50.2:5173/`，再啟動。這是格式例子，不能直接拿例子IP當實際可達位址。LAN需兩變數一致；程式拒絕公開／localhost／帶帳密或query等不正確設定。

啟用後僅加一個綁指定私網IP的Web port代理，127.0.0.1服務與Google本機回呼仍可用，API與DB仍僅127.0.0.1。Origin只增加明確設定的來源，沒有全域CORS。不使用tunnel或公開部署。風險：同網路可連到加入頁，輸入組密碼應只在可信同網路；仍保留既有認證及失敗限制。恢復：Ctrl+C停止，移除兩變數後重新啟動，不改系統網路或防火牆。

## 共用測資與人工V0～V3

本輪候選共用檔案在tests/fixtures（跨Repo位元組配對仍待整合者確認）：official-single.xlsx、official-grouped.xlsx、shifted.xlsx、missing-text.xlsx；完整hash在[追溯表](NINE-ITEMS-TRACEABILITY.csv)及驗證紀錄。shifted為題組移3列2欄改tab，預期J8/J9/J11/J12/I14/I16；這些是測試oracle，產品沒有硬編。重產工具tools/build-nine-fixtures.ts供追溯，測試應沿用已提交位元組，不各自重產同名檔。

1. V0：教師、同組A1/A2、另一組B1隔離session。speed，題文off/on使用相同資料／提交順序；A1先、A2重送、B後交，A2不能覆蓋、B仍有效。結束後回填只A，CSV含A/B。
2. V1：correctness題組A先對／錯、B後對／對；先判B第2小題對但A未判時不能公布。A第1對、第2錯後，A/B各勝出1格，後順位可未判。另試全錯、部分小題有winner、零提交、公布後改判拒絕。
3. V2：公布後準備下一輪，改映射／存檔／關頁重開，學生仍見舊結果。開始下一輪同登入切題；舊roundId或缺失roundId（第二輪起）409。歷史回填、CSV及Google操作不被新輪覆蓋。
4. V3：實體手機關行動數據，在教師同網路掃QR，錯／正密碼試加入。投影與管理分開視窗，教室後排檢查字級／亮度；公布前不漏資料，公布後手動顯示。實機與後排驗收不能用AI截圖替代。

正式共同V&V由新同學於兩版第一輪PR後，以相同fixture hash及各自commit執行。這份是開發者交接，不代簽獨立V&V或組長收尾。

## 本輪API差異

教師使用實際round id操作；member session仍綁根活動，snapshot從根活動取得最後已開始輪次，備課不切換。提交body新增roundId，首輪省略僅為舊API相容，第二輪起必須匹配；qid仍須屬該輪。新增settings、rounds、next-round、judgement、publish、join-link及public安全projection路由，見API-CONTRACT。correctness正式公布前Excel／CSV／Google完成版均409，公布後使用同一快照結果；歷史輪次用明確id下載。原生Google不支援題文開關，既有OAuth／copy／unknown查證保留；本輪Google只跑mock，不把11/7真實Google證據當成新輪次實測。

## 問題回報

回報需求QF-B、repo/commit、fixture SHA256、角色與網路、重現步驟、預期／實際、去敏截圖或下載、是否穩定重現及影響輪次。不要附密碼、token、Google用戶端JSON、加密金鑰或真實學生答案。
